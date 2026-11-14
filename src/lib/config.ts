import { db } from "./db";
import { decrypt, encrypt, mask } from "./crypto";
import { canonicalVoice } from "./voiceCatalog";

export interface FieldDef {
  key: string;
  label: string;
  secret: boolean;
  group: string;
  help?: string;
  options?: string[];
  default?: string;
  env?: string;
}

// Everything an admin can configure. Secrets are AES-256-GCM encrypted at rest and never sent to the browser.
export const FIELDS: FieldDef[] = [
  {
    key: "AI_PROVIDER_LOCK",
    label: "Primary-provider models only",
    secret: false,
    group: "Model policy",
    default: "on",
    options: ["on", "off"],
    env: "AI_PROVIDER_LOCK",
    help: "ON: only the primary AI provider (and its open weights on the Director provider) is called at runtime. LLM fallbacks and external video models are disabled; video is made with local FFmpeg motion (Ken Burns, parallax, crossfades) over the storyboard stills. The code is kept behind this flag.",
  },
  {
    key: "VIDEO_MOTION_BETA",
    label: "Video motion (beta)",
    secret: false,
    group: "Model policy",
    default: "off",
    options: ["off", "on"],
    help: 'OFF by default. ON: image-to-video shots animate the storyboard stills on your self-hosted GPU video worker, with native synchronized audio. Needs the "Video motion" provider (Admin → Video providers) with its worker key. Any failure falls back to the static stills.',
  },
  {
    key: "AI_API_KEY",
    label: "Primary AI provider key",
    secret: true,
    group: "Primary AI provider",
    env: "AI_API_KEY",
    help: "API key for the primary AI provider. Can also be set in the environment. Enables live text, vision, image and computer-use.",
  },
  { key: "AI_BASE_URL", label: "Base URL", secret: false, group: "Primary AI provider", default: "https://api.meta.ai/v1", env: "AI_BASE_URL" },
  {
    key: "AI_TEXT_MODEL",
    label: "General model (chat, extraction)",
    secret: false,
    group: "Primary AI provider",
    default: "muse-spark-1.3",
    options: ["muse-spark-1.3", "muse-wonder-1.0"],
  },
  {
    key: "AI_DIRECTOR_MODEL",
    label: "Director model on the primary provider (when the Director provider is unavailable)",
    secret: false,
    group: "Primary AI provider",
    default: "muse-spark-1.3",
    options: ["muse-spark-1.3", "muse-wonder-1.0"],
    help: "The general model is the reliable default. Contributor mode (below) replaces it only when you opt in.",
  },
  {
    key: "AI_CONTRIBUTOR_MODE",
    label: "Contributor mode (opt-in)",
    secret: false,
    group: "Primary AI provider",
    default: "off",
    options: ["off", "on"],
    help: "OFF by default and never auto-selected. When ON (and the access test passes) Director and general text use the provider’s contributor model. The provider may use those inputs for training; only available in select countries. Every project shows a notice while it is on.",
  },
  {
    key: "AI_CONTRIBUTOR_OK",
    label: "Contributor access (set by “Check contributor access”)",
    secret: false,
    group: "Primary AI provider",
    default: "unknown",
    options: ["unknown", "yes", "no"],
  },
  {
    key: "AI_REVIEW_MODEL",
    label: "Continuity / vision review model",
    secret: false,
    group: "Primary AI provider",
    default: "muse-spark-1.3",
    options: ["muse-spark-1.3", "muse-wonder-1.0"],
  },
  {
    key: "AI_AGENT_MODEL",
    label: "Computer-use & Reel agent model",
    secret: false,
    group: "Primary AI provider",
    default: "muse-spark-1.3",
    options: ["muse-spark-1.3", "muse-wonder-1.0"],
    help: "Drives Reel’s computer with the provider’s native computer-use tool.",
  },
  {
    key: "AI_ESCALATE_MODEL",
    label: "Escalate hard tasks to",
    secret: false,
    group: "Primary AI provider",
    default: "muse-wonder-1.0",
    options: ["muse-wonder-1.0", "none"],
    help: "ON by default: the agent model runs first; if it errors, gets stuck repeatedly, or the task is flagged complex, the task is handed to the escalation model. Every escalation is logged below with its reason, tokens and cost.",
  },
  { key: "CU_ESCALATE_AFTER", label: "Escalate after N stuck/failed steps", secret: false, group: "Primary AI provider", default: "3" },
  {
    key: "CU_COMPLEX_AUTO",
    label: "Auto-flag complex tasks (start on the escalation model)",
    secret: false,
    group: "Primary AI provider",
    default: "on",
    options: ["on", "off"],
    help: "A task is flagged complex when the caller marks it so, or its brief is long (>700 chars) / has 3+ chained steps (then / after that / next).",
  },
  {
    key: "CU_SAFETY_ACK",
    label: "Provider safety checks during computer use",
    secret: false,
    group: "Primary AI provider",
    default: "allowlist",
    options: ["allowlist", "never"],
    help: "allowlist = acknowledge only generic checks while on the research sites below (never when typing personal data or on sign-in/payment checks); never = always stop and hand control to you.",
  },
  {
    key: "CU_SAFE_DOMAINS",
    label: "Research sites where generic safety checks may be acknowledged",
    secret: false,
    group: "Primary AI provider",
    default: "youtube.com,google.com,wikipedia.org,bing.com,duckduckgo.com",
    help: "Comma-separated hosts. example.com is never treated as a research site.",
  },
  { key: "CU_MAX_STEPS", label: "Computer-use step cap per task", secret: false, group: "Primary AI provider", default: "12" },
  {
    key: "CU_SHOT_WIDTH",
    label: "Screenshot width sent to the model (px)",
    secret: false,
    group: "Primary AI provider",
    default: "1024",
    options: ["768", "1024", "1280"],
  },
  { key: "CU_HISTORY", label: "Screenshots kept in context", secret: false, group: "Primary AI provider", default: "4" },
  {
    key: "SAM_ENABLED",
    label: "Person segmentation in continuity checks",
    secret: false,
    group: "Primary AI provider",
    default: "off",
    options: ["off", "on"],
    help: "Segments/tracks each person within a frame or clip so the reviewer can isolate that character (crop) for the vision review. It does not by itself guarantee the same identity across separately generated scenes — that comes from the character bible + approved reference images + the vision review.",
  },
  { key: "AI_IMAGE_MODEL", label: "Image model", secret: false, group: "Primary AI provider", default: "muse-image-1.0" },
  {
    key: "PRICE_SPARK",
    label: "General model — USD per 1M tokens (input / cached input / output)",
    secret: false,
    group: "Pricing (cost estimates)",
    default: "1.25/0.15/4.25",
    help: "Used only to estimate costs in the usage log. Check your provider’s billing page and edit if they differ.",
  },
  {
    key: "PRICE_WONDER",
    label: "Escalation model — USD per 1M tokens (in / cached / out)",
    secret: false,
    group: "Pricing (cost estimates)",
    default: "4/0.2/20",
  },
  {
    key: "PRICE_CONTRIBUTOR",
    label: "Contributor model — USD per 1M tokens (in / cached / out)",
    secret: false,
    group: "Pricing (cost estimates)",
    default: "0.1/0.002/0.2",
  },
  { key: "PRICE_IMAGE", label: "Image model — USD per image", secret: false, group: "Pricing (cost estimates)", default: "0.01" },
  { key: "PRICE_SAM", label: "sam-3.1 — USD per image", secret: false, group: "Pricing (cost estimates)", default: "0.0025" },
  {
    key: "PRICE_DIRECTOR",
    label: "Director provider — USD per 1M tokens (in / cached / out), blank = not priced",
    secret: false,
    group: "Pricing (cost estimates)",
  },
  {
    key: "DIRECTOR_API_KEY",
    label: "Director provider API key",
    secret: true,
    group: "Director AI provider",
    env: "DIRECTOR_API_KEY",
    help: "API key for the optional Director provider (OpenAI-compatible). Used for brainstorm, script and shot-list tasks when routing is set to Director first.",
  },
  {
    key: "DIRECTOR_BASE_URL",
    label: "Base URL",
    secret: false,
    group: "Director AI provider",
    default: "https://inference.baseten.co/v1",
    env: "DIRECTOR_BASE_URL",
  },
  {
    key: "DIRECTOR_MODEL",
    label: "Director model",
    secret: false,
    group: "Director AI provider",
    default: "meta-models/muse-spark-open-1026",
    env: "DIRECTOR_MODEL",
  },
  {
    key: "ROUTE_DIRECTOR",
    label: "Director — brainstorm, script, character bible, shot list, video prompts",
    secret: false,
    group: "Task routing",
    default: "director",
    options: ["director", "primary", "fallback", "auto"],
    help: "director = Director provider first, then the primary provider (contributor only if you opted in), then the fallback.",
  },
  {
    key: "ROUTE_REVIEW",
    label: "Reviewer — script review & continuity checks (vision)",
    secret: false,
    group: "Task routing",
    default: "primary",
    options: ["primary", "director", "fallback", "auto"],
  },
  {
    key: "ROUTE_AGENT",
    label: "Agent — Reel chat & computer use",
    secret: false,
    group: "Task routing",
    default: "primary",
    options: ["primary", "director", "fallback", "auto"],
    help: "With a primary-provider key the desktop agent uses its native computer-use tool, starting on the agent model and escalating when needed.",
  },
  {
    key: "AUTO_CONTINUITY",
    label: "Automatic continuity review & fix",
    secret: false,
    group: "Continuity",
    default: "on",
    options: ["on", "off"],
    help: "After shots are generated (or one is regenerated), every shot is reviewed against the character/prop/location bibles; failures are auto-fixed with an image edit and re-checked.",
  },
  {
    key: "CONTINUITY_RETRIES",
    label: "Auto-fix attempts per shot",
    secret: false,
    group: "Continuity",
    default: "2",
    options: ["0", "1", "2", "3"],
    help: "After this many failed fixes the shot is marked “Needs attention” with the reason.",
  },
  {
    key: "LLM_PRIMARY",
    label: "Which AI answers",
    secret: false,
    group: "AI brain (provider chain)",
    default: "auto",
    options: ["auto", "primary", "fallback"],
    help: "auto = the primary provider when its key is set, otherwise the fallback. If it errors, the fallback answers.",
  },
  {
    key: "FALLBACK_BASE_URL",
    label: "Fallback base URL (OpenAI-compatible)",
    secret: false,
    group: "AI brain (provider chain)",
    default: "https://api.x.ai/v1",
    help: "Disabled by the model policy (primary-provider models only) while it is on. Any OpenAI-compatible /chat/completions endpoint (hosted or local).",
  },
  {
    key: "FALLBACK_API_KEY",
    label: "Fallback API key",
    secret: true,
    group: "AI brain (provider chain)",
    env: "FALLBACK_API_KEY",
    help: "Disabled by the model policy (primary-provider models only) while it is on. Leave empty to reuse the fallback / optional LLM key below.",
  },
  {
    key: "FALLBACK_MODEL",
    label: "Fallback text model",
    secret: false,
    group: "AI brain (provider chain)",
    default: "grok-4-fast-non-reasoning",
    help: "Disabled by the model policy (primary-provider models only) while it is on.",
  },
  {
    key: "FALLBACK_VISION_MODEL",
    label: "Fallback vision model (screenshots)",
    secret: false,
    group: "AI brain (provider chain)",
    default: "grok-4-fast-non-reasoning",
    help: "Disabled by the model policy (primary-provider models only) while it is on.",
  },
  {
    key: "VIDEO_RETRIES",
    label: "Retries per video provider before falling back to the next",
    secret: false,
    group: "Video (first → last frame)",
    default: "1",
    options: ["0", "1", "2", "3"],
    help: "Providers, keys, models and fallback order are managed in Admin → Video providers.",
  },
  {
    key: "VIDEO_PROVIDER",
    label: "Legacy video provider (pre-multi-provider)",
    secret: false,
    group: "Video (first → last frame)",
    default: "mock",
    options: ["mock", "veo"],
  },
  { key: "VIDEO_ENGINE_API_KEY", label: "External video engine API key", secret: true, group: "Video (first → last frame)", env: "VIDEO_ENGINE_API_KEY" },
  { key: "VIDEO_ENGINE_MODEL", label: "External video model", secret: false, group: "Video (first → last frame)", default: "veo-3.1-generate-preview" },
  {
    key: "TTS_PROVIDER",
    label: "Voice provider",
    secret: false,
    group: "Voiceover (TTS)",
    default: "voice",
    options: ["voice"],
    help: "Self-hosted voice engine. Offline fallback: espeak-ng (system voice, not an AI model).",
  },

  { key: "LLM_FALLBACK_API_KEY", label: "Optional LLM / external TTS key", secret: true, group: "Voiceover (TTS)", env: "LLM_FALLBACK_API_KEY", help: "Used as the fallback LLM key when FALLBACK_API_KEY is empty, and as an optional external voice key when third-party TTS is enabled." },
  { key: "TTS_COMPAT_URL", label: "OpenAI-compatible TTS base URL", secret: false, group: "Voiceover (TTS)" },
  { key: "TTS_COMPAT_KEY", label: "OpenAI-compatible TTS key", secret: true, group: "Voiceover (TTS)" },
  {
    key: "DEFAULT_NARRATOR",
    label: "Default narrator voice",
    secret: false,
    group: "Voiceover (TTS)",
    default: "voice-narrator",
    help: "A pitch/tempo shape on the self-hosted voice engine. Not a third-party neural voice.",
  },
  {
    key: "VOICE_FEMALE",
    label: "Default voice for women",
    secret: false,
    group: "Voiceover (TTS)",
    default: "voice-ng-f",
    help: "Characters the bible describes as female get this voice shape (others in the cast rotate through similar shapes so everyone sounds distinct).",
  },
  { key: "VOICE_MALE", label: "Default voice for men", secret: false, group: "Voiceover (TTS)", default: "voice-ng-m" },
  { key: "VOICE_CHILD", label: "Default voice for children", secret: false, group: "Voiceover (TTS)", default: "voice-child" },
  { key: "YOUTUBE_API_KEY", label: "YouTube Data API key", secret: true, group: "Research agent", env: "YOUTUBE_API_KEY" },
  { key: "YOUTUBE_REGION", label: "Trending region", secret: false, group: "Research agent", default: "NG" },
  { key: "E2B_API_KEY", label: "E2B API key (optional cloud desktop)", secret: true, group: "Research agent", env: "E2B_API_KEY" },
  {
    key: "AUTO_RESEARCH",
    label: "Auto-research topics while brainstorming",
    secret: false,
    group: "Research agent",
    default: "on",
    options: ["on", "off"],
    help: "When you brainstorm a concrete topic, Reel searches YouTube + Google on its computer and feeds a summary back.",
  },
  { key: "RESEARCH_MAX_STEPS", label: "Max agent steps", secret: false, group: "Research agent", default: "12" },
  {
    key: "EMAIL_PROVIDER",
    label: "Email provider",
    secret: false,
    group: "Email (accounts)",
    default: "auto",
    options: ["auto", "resend", "smtp", "off"],
    help: "Sign-up confirmation, password reset, welcome and security emails. auto = Resend if its key is set, else SMTP. Not an AI service.",
  },
  {
    key: "RESEND_API_KEY",
    label: "Resend API key",
    secret: true,
    group: "Email (accounts)",
    env: "RESEND_API_KEY",
    help: "resend.com → API keys. The sender domain must be verified in Resend.",
  },
  {
    key: "SMTP_URL",
    label: "SMTP URL",
    secret: true,
    group: "Email (accounts)",
    env: "SMTP_URL",
    help: "e.g. smtps://user:password@smtp.example.com:465 (Brevo, Zoho, Gmail app password…).",
  },
  {
    key: "EMAIL_FROM",
    label: "From address",
    secret: false,
    group: "Email (accounts)",
    env: "EMAIL_FROM",
    help: "e.g. ReelForge <no-reply@voiceforgeai.site>",
  },
  {
    key: "APP_URL",
    label: "Site URL used in email links",
    secret: false,
    group: "Email (accounts)",
    default: "https://reelforge.voiceforgeai.site",
    env: "APP_URL",
  },
  {
    key: "R2_ENABLED",
    label: "Enable R2",
    secret: false,
    group: "Storage (Cloudflare R2)",
    default: "off",
    options: ["off", "on"],
    env: "R2_ENABLED",
    help: "on = media is stored in R2 and streamed through the app (disk cache). off (or missing keys) = local disk only.",
  },
  {
    key: "R2_ACCOUNT_ID",
    label: "Account ID",
    secret: false,
    group: "Storage (Cloudflare R2)",
    default: "5e3ffff9e6e200b628fd7e28fad77a07",
    env: "R2_ACCOUNT_ID",
  },
  { key: "R2_ACCESS_KEY_ID", label: "Access Key ID", secret: true, group: "Storage (Cloudflare R2)", env: "R2_ACCESS_KEY_ID" },
  {
    key: "R2_SECRET_ACCESS_KEY",
    label: "Secret Access Key",
    secret: true,
    group: "Storage (Cloudflare R2)",
    env: "R2_SECRET_ACCESS_KEY",
    help: "Stored encrypted on the server; never shown again.",
  },
  { key: "R2_BUCKET", label: "Bucket", secret: false, group: "Storage (Cloudflare R2)", default: "reelden", env: "R2_BUCKET" },
  {
    key: "R2_ENDPOINT",
    label: "Endpoint",
    secret: false,
    group: "Storage (Cloudflare R2)",
    default: "https://5e3ffff9e6e200b628fd7e28fad77a07.r2.cloudflarestorage.com",
    env: "R2_ENDPOINT",
    help: "Auto-filled from the Account ID.",
  },
  {
    key: "R2_PUBLIC_URL",
    label: "Public URL base (optional)",
    secret: false,
    group: "Storage (Cloudflare R2)",
    env: "R2_PUBLIC_URL",
    help: "Optional CDN origin for objects. Leave empty to stream files through the app (cached on disk). A public base is used only as a stable link, never as the only way to load media.",
  },
  {
    key: "QUOTA_HOURLY",
    label: "AI calls per user per hour",
    secret: false,
    group: "Usage limits",
    default: "40",
    help: "Caps text, vision, image and segmentation calls for each signed-in account. Sign-ups spend the owner's AI credits. 0 disables the hourly cap. The admin account is not capped.",
  },
  {
    key: "QUOTA_DAILY",
    label: "AI calls per user per day",
    secret: false,
    group: "Usage limits",
    default: "160",
    help: "Daily cap for the same AI calls. 0 disables the daily cap.",
  },
];

/** Legacy env/db keys still honoured so an existing deployment keeps working after the rename. Not listed in the README. */
const CONFIG_ALIASES: Record<string, string[]> = {
  AI_PROVIDER_LOCK: ["META_ONLY"],
  AI_API_KEY: ["META_API_KEY"],
  AI_BASE_URL: ["META_BASE_URL"],
  AI_TEXT_MODEL: ["META_TEXT_MODEL"],
  AI_DIRECTOR_MODEL: ["META_DIRECTOR_MODEL"],
  AI_CONTRIBUTOR_MODE: ["META_CONTRIBUTOR_MODE"],
  AI_CONTRIBUTOR_OK: ["META_CONTRIBUTOR_OK"],
  AI_REVIEW_MODEL: ["META_REVIEW_MODEL"],
  AI_AGENT_MODEL: ["META_AGENT_MODEL"],
  AI_ESCALATE_MODEL: ["META_ESCALATE_MODEL"],
  AI_IMAGE_MODEL: ["META_IMAGE_MODEL"],
  DIRECTOR_API_KEY: ["BASETEN_API_KEY"],
  DIRECTOR_BASE_URL: ["BASETEN_BASE_URL"],
  DIRECTOR_MODEL: ["BASETEN_MODEL"],
  PRICE_DIRECTOR: ["PRICE_BASETEN"],
  VIDEO_ENGINE_API_KEY: ["GEMINI_API_KEY"],
  VIDEO_ENGINE_MODEL: ["VEO_MODEL"],
  LLM_FALLBACK_API_KEY: ["XAI_API_KEY"],
  EXTERNAL_TTS_API_KEY: ["ELEVENLABS_API_KEY"],
  TTS_URL: ["MMS_TTS_URL"],
  TTS_LANG: ["MMS_LANG"],
};
const CANONICAL: Record<string, string> = Object.fromEntries(
  Object.entries(CONFIG_ALIASES).flatMap(([neu, olds]) => olds.map((o) => [o, neu])),
);
function keysToRead(key: string): string[] {
  const canonical = CANONICAL[key] || key;
  return [...new Set([canonical, ...(CONFIG_ALIASES[canonical] || [])])];
}

export function getConfig(key: string): string | undefined {
  const canonical = CANONICAL[key] || key;
  const f = FIELDS.find((x) => x.key === canonical);
  for (const k of keysToRead(key)) {
    const raw = db.getSetting(k);
    if (raw) {
      try {
        return f?.secret ? decrypt(raw) : raw;
      } catch {
        /* rotated secret */
      }
    }
  }
  for (const k of keysToRead(key)) {
    if (process.env[k]) return process.env[k];
  }
  return f?.default;
}

export async function setConfig(key: string, value: string | null) {
  const canonical = CANONICAL[key] || key;
  const f = FIELDS.find((x) => x.key === canonical);
  if (!f) throw new Error("unknown key");
  if (value === null || value === "") {
    db.setSetting(canonical, undefined);
    for (const old of CONFIG_ALIASES[canonical] || []) db.setSetting(old, undefined);
    return;
  }
  db.setSetting(canonical, f.secret ? encrypt(value) : value);
  // Avoid two sources of truth: once saved under the new key, drop the old db entry.
  for (const old of CONFIG_ALIASES[canonical] || []) db.setSetting(old, undefined);
}

const VOICE_FIELDS = new Set(["DEFAULT_NARRATOR", "VOICE_FEMALE", "VOICE_MALE", "VOICE_CHILD"]);
function canonicalTtsProvider(v?: string) {
  return !v || v === "meta-mms" ? "voice" : v;
}
/** Admin-safe view: secrets masked, never the plaintext. Voice fields show current voice-shape ids, not legacy ids. */
export function configView() {
  return FIELDS.map((f) => {
    let v = getConfig(f.key);
    if (VOICE_FIELDS.has(f.key)) v = canonicalVoice(v || f.default);
    if (f.key === "TTS_PROVIDER" && (providerLock() || getConfig("THIRD_PARTY_TTS") !== "on")) v = "voice";
    if (f.key === "TTS_PROVIDER") v = canonicalTtsProvider(v);
    if (f.key === "CU_SAFE_DOMAINS" && v) v = v.split(",").map((d) => d.trim()).filter((d) => d && d !== "example.com" && !d.endsWith(".example.com")).join(",");
    const stored = keysToRead(f.key).some((k) => !!db.getSetting(k));
    return {
      ...f,
      set: !!v && v !== f.default ? true : !!v,
      source: stored ? "admin" : v ? (v === f.default ? "default" : "env") : "unset",
      value: f.secret ? (v ? mask(v) : "") : v || "",
    };
  });
}

export function liveStatus() {
  const ttsId = canonicalTtsProvider(providerLock() || getConfig("THIRD_PARTY_TTS") !== "on" ? "voice" : getConfig("TTS_PROVIDER") || "voice");
  return {
    primary: !!getConfig("AI_API_KEY"),
    providerLock: providerLock(),
    llm: llmLabel(),
    video: hasVideoProvider(),
    tts: ttsId,
    ttsLabel: ttsId === "voice" ? "Self-hosted voice engine" : ttsId,
    stt: "speech-engine",
    sttLabel: "Self-hosted speech recognition",
    youtube: !!getConfig("YOUTUBE_API_KEY"),
    contributor: contributorOn(),
  };
}

export function fallbackKey() {
  return getConfig("FALLBACK_API_KEY") || (/x\.ai/.test(getConfig("FALLBACK_BASE_URL") || "") ? getConfig("LLM_FALLBACK_API_KEY") : undefined);
}
export function fallbackName() {
  const u = getConfig("FALLBACK_BASE_URL") || "";
  return /localhost|127\.0/.test(u) ? "Local LLM" : "Fallback LLM";
}
export type Provider = "primary" | "director" | "fallback";
export type LlmTask = "director" | "review" | "agent" | "general";
/** Accept stored routing values from before the rename. */
export function normalizeProviderPref(v?: string): Provider | "auto" {
  const m: Record<string, Provider | "auto"> = {
    meta: "primary",
    baseten: "director",
    primary: "primary",
    director: "director",
    fallback: "fallback",
    auto: "auto",
  };
  return m[v || ""] || "auto";
}
/** Model policy: only the primary provider's models at runtime (on by default). */
export const providerLock = () => (getConfig("AI_PROVIDER_LOCK") || "on") !== "off";
export const motionBeta = () => getConfig("VIDEO_MOTION_BETA") === "on";
export const PROVIDER_LOCK_NOTE = "Disabled by the model policy (primary-provider models only).";
// When the lock is on, the Director provider may only run if its model is from the same family as the primary provider.
const isPrimaryFamilyModel = (m?: string) => /muse|^meta-models\/|llama/i.test(m || "");
export const providerLive = (x: Provider) =>
  x === "primary"
    ? !!getConfig("AI_API_KEY")
    : x === "director"
      ? !!getConfig("DIRECTOR_API_KEY") && (!providerLock() || isPrimaryFamilyModel(getConfig("DIRECTOR_MODEL") || "meta-models/muse-spark-open-1026"))
      : !providerLock() && !!fallbackKey();
/** Ordered provider chain actually usable right now, per task (Admin → Task routing). Missing keys drop out; the fallback is last unless chosen. */
export function llmChain(task: LlmTask = "general"): Provider[] {
  const pref = normalizeProviderPref(task === "general" ? getConfig("LLM_PRIMARY") || "auto" : getConfig("ROUTE_" + task.toUpperCase()) || "auto");
  const order: Provider[] =
    pref === "fallback"
      ? ["fallback", "primary", "director"]
      : pref === "director"
        ? ["director", "primary", "fallback"]
        : pref === "primary"
          ? ["primary", "director", "fallback"]
          : ["primary", "director", "fallback"];
  return order.filter(providerLive);
}
export const providerName = (x?: Provider) => (x === "primary" ? "Primary AI" : x === "director" ? "Director" : x === "fallback" ? fallbackName() : "demo");
export function llmLabel(task: LlmTask = "general") {
  return providerName(llmChain(task)[0]);
}

/** Contributor mode is strictly opt-in: Admin toggle ON *and* the access check passed. Never auto-selected. */
export const contributorOn = () => !!getConfig("AI_API_KEY") && getConfig("AI_CONTRIBUTOR_MODE") === "on" && getConfig("AI_CONTRIBUTOR_OK") === "yes";

/** true when a real (non-demo) video provider is configured — read lazily to avoid an import cycle */
function hasVideoProvider() {
  try {
    const raw = db.getSetting("VIDEO_PROVIDERS");
    const list = raw ? (JSON.parse(raw) as { id: string; type: string; enabled: boolean }[]) : [];
    if (getConfig("VIDEO_MOTION_BETA") === "on" && list.some((p) => p.enabled && p.type === "runpod" && !!db.getSetting("VIDEO_KEY_" + p.id))) return true;
    if (providerLock()) return false;
    return (
      list.some((p) => p.enabled && p.type !== "mock" && p.type !== "runpod" && (p.type === "ltx-comfy" || !!db.getSetting("VIDEO_KEY_" + p.id))) ||
      (getConfig("VIDEO_PROVIDER") === "veo" && !!getConfig("VIDEO_ENGINE_API_KEY"))
    );
  } catch {
    return false;
  }
}
