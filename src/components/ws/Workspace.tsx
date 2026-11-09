"use client";
import { motion } from "motion/react";
import { friendly, jobPost, waitJob, H } from "@/lib/net";
import { FilmStylePicker } from "../FilmStylePicker";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Clapperboard, Film, ScrollText, Scissors, Menu, Settings2, Users, Workflow } from "lucide-react";
import type { Project } from "@/lib/types";
import { FORMAT_ASPECTS, coerceAspect } from "@/lib/platform";
import { Spinner, useToast, Modal, Segmented } from "../ui";
import { StatusPill } from "../AppShell";
import { DeleteProjectDialog } from "../DeleteProject";
import { Trash2 } from "lucide-react";
import type { Act } from "./common";
import { ScriptTab } from "./ScriptTab";
import { AssetsTab } from "./AssetsTab";
import { StoryboardTab } from "./StoryboardTab";
import { VideoTab } from "./VideoTab";
import { EditTab } from "./EditTab";
import { PipelineView } from "./PipelineView";
import { ProjectRail } from "./ProjectRail";

const TABS = [
  { id: "script", label: "Script", icon: ScrollText },
  { id: "assets", label: "Assets", icon: Users },
  { id: "storyboard", label: "Storyboard", icon: Clapperboard },
  { id: "video", label: "Video", icon: Film },
  { id: "edit", label: "Edit & Export", icon: Scissors },
] as const;
type TabId = (typeof TABS)[number]["id"] | "pipeline";
const TAB_IDS = new Set<string>([...TABS.map((t) => t.id), "pipeline"]);

export function Workspace({ id }: { id: string }) {
  const [p, setP] = useState<Project | null>(null);
  const [missing, setMissing] = useState(false);
  const params = useSearchParams();
  const initialTab = params.get("tab") || "";
  const [tab, setTab] = useState<TabId>(TAB_IDS.has(initialTab) ? (initialTab as TabId) : "script");
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [voices, setVoices] = useState<{ id: string; label: string }[]>([]);
  const [settings, setSettings] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [railOpen, setRailOpen] = useState(false); // mobile drawer for the project rail
  const [contrib, setContrib] = useState(false);
  const { toast, node } = useToast();
  const pRef = useRef(p);
  pRef.current = p;

  const load = useCallback(async () => {
    const r = await fetch(`/api/projects/${id}`);
    if (!r.ok) return setMissing(true);
    setP(await r.json());
  }, [id]);
  useEffect(() => {
    load();
    fetch("/api/status")
      .then((r) => r.json())
      .then((s) => {
        setVoices(s.voices || []);
        setContrib(!!s.contributor);
      });
  }, [load]);

  // poll while rendering, writing, or while automatic continuity / reference reviews run
  useEffect(() => {
    const reviewing =
      !!p &&
      (p.scenes.some((sc) =>
        sc.shots.some(
          (s) => s.continuity?.state === "checking" || s.continuity?.state === "fixing" || s.clipJob?.state === "queued" || s.clipJob?.state === "running",
        ),
      ) ||
        p.assets.some((a) => a.refState === "checking" || a.refState === "fixing"));
    if (!p || (!reviewing && !["queued", "running"].includes(p.render.status) && !(p.writing && Date.now() - p.writing < 20 * 60_000))) return;
    const t = setInterval(load, 1500);
    return () => clearInterval(t);
  }, [p, load]);

  const act: Act = useCallback(
    async (action, payload = {}, opts = {}) => {
      const key = opts.busyKey || action;
      setBusy((b) => new Set(b).add(key));
      try {
        const r = await jobPost<Record<string, unknown> & { project?: Project; error?: string }>(`/api/projects/${id}/action`, {
          action,
          ...payload,
          _busy: key,
        });
        const j = r.data;
        if (j.project) setP(j.project);
        if (!r.ok) toast(j.error || "Something went wrong — please retry.", true);
        else if (!j.project) load();
        return j;
      } catch (e) {
        toast(friendly(e), true);
        return null;
      } finally {
        setBusy((b) => {
          const n = new Set(b);
          n.delete(key);
          return n;
        });
      }
    },
    [id, toast],
  );

  // Reconnect to background jobs that are still running on the server (after a refresh, or reopening the page later):
  // restore their busy spinners and pick up the result when they finish.
  const attached = useRef(new Set<string>());
  const [bg, setBg] = useState<{ id: string; action?: string }[]>([]);
  const reattach = useCallback(async () => {
    const r = await fetch(`/api/projects/${id}/jobs`, { headers: H, cache: "no-store" })
      .then((x) => (x.ok ? x.json() : null))
      .catch(() => null);
    const act0: { id: string; action?: string; busyKey?: string; kind: string }[] = (r?.active || []).filter((j: { kind: string }) => j.kind === "action");
    setBg(act0);
    for (const j of act0) {
      if (attached.current.has(j.id)) continue;
      attached.current.add(j.id);
      const key = j.busyKey || j.action || j.id;
      setBusy((b) => new Set(b).add(key));
      waitJob<{ project?: Project; error?: string }>(j.id)
        .then((res) => {
          if (res.data?.project) setP(res.data.project);
          else load();
          if (!res.ok) toast(res.data?.error || "A background task failed — please retry.", true);
        })
        .catch(() => load())
        .finally(() => {
          attached.current.delete(j.id);
          setBusy((b) => {
            const n = new Set(b);
            n.delete(key);
            return n;
          });
          setBg((x) => x.filter((y) => y.id !== j.id));
        });
    }
  }, [id, load, toast]);
  useEffect(() => {
    reattach();
    const onVis = () => {
      if (document.visibilityState === "visible") {
        reattach();
        load();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [reattach, load]);
  useEffect(() => {
    if (!bg.length) return;
    const t = setInterval(load, 2500);
    return () => clearInterval(t);
  }, [bg.length, load]);

  const patch = async (body: Partial<Project>) => {
    const r = await fetch(`/api/projects/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (r.ok) setP(await r.json());
  };

  if (missing)
    return (
      <div className="grid min-h-dvh place-items-center text-ink-400">
        Project not found.{" "}
        <Link href="/dashboard" className="btn-outline mt-4">
          Back to projects
        </Link>
      </div>
    );
  if (!p)
    return (
      <div className="grid min-h-dvh place-items-center">
        <Spinner className="h-6 w-6" />
      </div>
    );

  const props = { p, act, busy, setP, toast, voices };
  const shotCount = p.scenes.reduce((n, s) => n + s.shots.length, 0);
  const counts: Record<(typeof TABS)[number]["id"], string | number> = {
    script: p.script ? "" : "",
    assets: p.assets.length || "",
    storyboard: shotCount || "",
    video: "",
    edit: p.render.status === "done" ? "✓" : "",
  };

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      {/* Left rail: fixed, collapsible, resizable project nav */}
      <ProjectRail
        title={p.title}
        tabs={TABS}
        tab={tab}
        setTab={(t) => setTab(t as TabId)}
        counts={counts}
        badges={[p.mode, p.aspect, p.style, `${p.outputType} mode`]}
        pipelineOn={tab === "pipeline"}
        onPipeline={() => setTab("pipeline")}
        onSettings={() => setSettings(true)}
        mobileOpen={railOpen}
        setMobileOpen={setRailOpen}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar for < lg */}
        <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-ink-950/90 backdrop-blur lg:hidden">
          <div className="flex h-14 items-center gap-2 pl-3 pr-14 sm:pl-5 sm:pr-16">
            <button className="btn-ghost h-9 w-9 px-0" onClick={() => setRailOpen(true)} aria-label="Open menu">
              <Menu className="h-4 w-4" />
            </button>
            <Link href="/dashboard" className="btn-ghost h-9 w-9 px-0" aria-label="Back">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <span className="min-w-0 flex-1 truncate font-semibold">{p.title}</span>
            <StatusPill />
            <button className="btn-ghost h-9 w-9 px-0" onClick={() => setTab("pipeline")} aria-label="Pipeline">
              <Workflow className="h-4 w-4 text-sky-300" />
            </button>
            <button className="btn-ghost h-9 w-9 px-0" onClick={() => setSettings(true)} aria-label="Settings">
              <Settings2 className="h-4 w-4" />
            </button>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2 sm:px-5 [&::-webkit-scrollbar]:hidden">
            {TABS.map((t, i) => (
              <button key={t.id} onClick={() => setTab(t.id)} className={`chip shrink-0 ${tab === t.id ? "chip-on" : ""}`}>
                <span className="text-ink-400">{i + 1}</span>
                {t.label}
              </button>
            ))}
          </nav>
        </header>
        {contrib && (
          <div role="note" className="border-b border-amber-400/20 bg-amber-500/10 px-4 py-1.5 text-center text-[11px] text-amber-200">
            Contributor mode is on (Admin): text inputs in this project may be used by our AI infrastructure provider to improve its models.
          </div>
        )}
        {bg.length > 0 && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 border-b border-white/[0.06] bg-brand-500/10 px-4 py-1.5 text-[11px] text-brand-200"
          >
            <Spinner className="h-3 w-3" />
            Working in the background on the server: {[...new Set(bg.map((j) => j.action))].join(", ")} — safe to close this page.
          </div>
        )}
        <main className="flex min-h-0 flex-1 flex-col">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="flex min-h-0 flex-1 flex-col"
          >
            {tab === "script" && <ScriptTab {...props} openBrainstorm={params.get("brainstorm") === "1"} next={() => setTab("assets")} />}
            {tab === "assets" && <AssetsTab {...props} next={() => setTab("storyboard")} />}
            {tab === "storyboard" && <StoryboardTab {...props} next={() => setTab("video")} />}
            {tab === "video" && <VideoTab {...props} patch={patch} next={() => setTab("edit")} />}
            {tab === "edit" && <EditTab {...props} patch={patch} />}
            {tab === "pipeline" && (
              <div className="flex-1 overflow-y-auto px-3 py-5 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-3xl">
                  <h2 className="text-xl font-semibold tracking-tight">Pipeline</h2>
                  <p className="mt-0.5 text-sm text-ink-400">Every step of this film, and which part of the studio handled it.</p>
                  <div className="mt-4">
                    <PipelineView
                      id={id}
                      go={(t) => {
                        setTab((TAB_IDS.has(t) ? t : "script") as TabId);
                        load();
                      }}
                    />
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </main>
      </div>
      {node}
      <Modal open={settings} onClose={() => setSettings(false)} title="Project settings">
        <div className="space-y-5">
          <div>
            <span className="label">Title</span>
            <input className="input" defaultValue={p.title} onBlur={(e) => patch({ title: e.target.value })} />
          </div>
          <div>
            <span className="label">Mode</span>
            <Segmented
              value={p.mode}
              onChange={(v) => patch({ mode: v })}
              options={[
                { value: "drama", label: "Drama" },
                { value: "documentary", label: "Documentary" },
                { value: "ad", label: "Product Ad" },
              ]}
            />
          </div>
          <div>
            <span className="label">Format</span>
            <Segmented
              value={p.format}
              onChange={(v) => patch({ format: v, aspect: coerceAspect(v, v === "yt_long" ? "16:9" : "9:16") })}
              options={[
                { value: "yt_shorts", label: "YouTube Shorts" },
                { value: "tiktok", label: "TikTok" },
                { value: "fb_reels", label: "FB Reels" },
                { value: "yt_long", label: "YouTube video" },
              ]}
            />
          </div>
          <div>
            <span className="label">Aspect</span>
            <Segmented
              value={p.aspect}
              onChange={(v) => patch({ aspect: v })}
              options={FORMAT_ASPECTS[p.format].map((a) => ({ value: a, label: a }))}
            />
          </div>
          <div>
            <span className="label">Style</span>
            <Segmented
              value={p.style}
              onChange={(v) => patch({ style: v })}
              options={[
                { value: "realistic", label: "Realistic" },
                { value: "pixar", label: "3D animated" },
                { value: "cartoon", label: "Cartoon" },
                { value: "anime", label: "Anime" },
                { value: "custom", label: "Custom" },
              ]}
            />
            {p.style === "custom" && (
              <input
                className="input mt-2"
                defaultValue={p.customStyle}
                placeholder="Describe your style"
                onBlur={(e) => patch({ customStyle: e.target.value })}
              />
            )}
          </div>
          {(p.mode === "drama" || p.filmStyleManual) && (
            <div>
              <span className="label">Film style</span>
              <FilmStylePicker value={p.filmStyle} auto={!p.filmStyleManual} onChange={(v) => patch({ filmStyle: v })} />
            </div>
          )}
          <div>
            <span className="label">Output</span>
            <Segmented
              value={p.outputType}
              onChange={(v) => patch({ outputType: v })}
              options={[
                { value: "image", label: "Image mode" },
                { value: "video", label: "Video mode" },
              ]}
            />
          </div>
          <div className="border-t border-white/[0.07] pt-5">
            <span className="label">Danger zone</span>
            <button
              className="btn-outline h-10 border-red-500/30 text-red-300 hover:bg-red-500/10"
              onClick={() => {
                setSettings(false);
                setDelOpen(true);
              }}
            >
              <Trash2 className="h-4 w-4" />
              Delete project…
            </button>
          </div>
        </div>
      </Modal>
      <DeleteProjectDialog
        project={{ id: p.id, title: p.title, rendering: p.render.status === "running" || p.render.status === "queued" || bg.length > 0 }}
        open={delOpen}
        onClose={() => setDelOpen(false)}
        onDeleted={() => {
          window.location.href = "/studio";
        }}
      />
    </div>
  );
}
