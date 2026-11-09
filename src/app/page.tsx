import Link from "next/link";
import { Mascot } from "@/components/Mascot";
import { ArrowUpRight } from "lucide-react";
import { PublicNav, PublicFooter, CtaBand } from "@/components/PublicSite";
import { Showcase } from "@/components/landing/Showcase";
import { FilmCarousel, FilmStrip, FloatCard, Hero, Reveal, StepSequence } from "@/components/landing/Motion";

// Landing films are served from Cloudflare R2 (LANDING_CDN_BASE, e.g. https://media.example.com/landing) with /brand as fallback.
export const dynamic = "force-dynamic";
const V = "4";
const cdn = (f: string) => (process.env.LANDING_CDN_BASE ? `${process.env.LANDING_CDN_BASE.replace(/\/$/, "")}/${f}?v=${V}` : undefined);
const vid = (f: string) => ({ src: `/brand/${f}?v=${V}`, cdn: cdn(f) });
const img = (f: string) => cdn(f) || `/brand/${f}?v=${V}`;

export const metadata = { title: "ReelForge Studio — from an idea to a finished film" };

const STEPS: [string, string, string][] = [
  ["01", "Idea", "One sentence, or a full screenplay. The writers’ room pitches loglines and beats."],
  ["02", "Script", "Screenplay format, written to your film style — blockbuster, K-drama, Nollywood and more."],
  ["03", "Cast", "Characters, locations and props get locked reference sheets."],
  ["04", "Board", "Every shot gets start and end frames, chained for continuity and checked against the bible."],
  ["05", "Voice", "Each character gets a voice; every line is checked for clarity."],
  ["06", "Cut", "Camera moves, music, subtitles and loudness — exported as MP4."],
];
const FEATURES = [
  ["Consistent cast", "Reference sheets travel with every shot, so faces and wardrobe never drift."],
  ["Eight film styles", "American blockbuster, martial-arts action, K-drama romcom, war epic, Nollywood and more — each with its own grammar."],
  ["Continuity, automatically", "Each frame is reviewed against the production bible and fixed before you see it."],
  ["Clear voices", "Every line is played back and checked by speech recognition, then re-voiced if it’s unclear."],
  ["Any screen", "9:16 Shorts and Reels, 16:9 episodes, 1:1 and 4:5 feeds."],
  ["A producer on call", "Reel plans the work, runs each department and hands you the wheel anytime."],
];
const ENGINE = [
  ["Story engine", "Writes, directs and reviews every frame for continuity."],
  ["Director’s desk", "Takes the hardest calls — long scripts, tricky fixes and the final cut."],
  ["Art department", "Paints reference sheets and every storyboard frame in your film’s style."],
  ["Voice engine", "Voices each line in character, then listens back to make sure it’s clear."],
];
const STILLS = [
  { src: img("card-do-plea.jpg"), video: vid("card-do-plea.mp4"), t: "Daniel & Olivia · The Plea" },
  { src: img("card-akara-tray.jpg"), video: vid("card-akara-tray.mp4"), t: "The Akara Girl · Sc 1" },
  { src: img("card-do-arrival.jpg"), video: vid("card-do-arrival.mp4"), t: "Daniel & Olivia · Jacinta" },
  { src: img("card-akara-confront.jpg"), video: vid("card-akara-confront.mp4"), t: "The Akara Girl · The Will" },
  { src: img("card-do-mother.jpg"), video: vid("card-do-mother.mp4"), t: "Daniel & Olivia · Mother" },
  { src: img("card-do-leave.jpg"), video: vid("card-do-leave.mp4"), t: "Daniel & Olivia · I’m Done" },
  { src: img("card-do-daniel.jpg"), video: vid("card-do-daniel.mp4"), t: "Daniel & Olivia · Daniel" },
  { src: img("card-akara-will.jpg"), video: vid("card-akara-will.mp4"), t: "The Akara Girl · Reading" },
  { src: img("card-do-jacinta.jpg"), video: vid("card-do-jacinta.mp4"), t: "Daniel & Olivia · Jacinta Leaves" },
  { src: img("card-akara-lawyer.jpg"), video: vid("card-akara-lawyer.mp4"), t: "The Akara Girl · Counsel" },
  { src: img("card-do-promise.jpg"), video: vid("card-do-promise.mp4"), t: "Daniel & Olivia · The Promise" },
  { src: img("card-do-son.jpg"), video: vid("card-do-son.mp4"), t: "Daniel & Olivia · Mother & Son" },
];

export default function Landing() {
  return (
    <main className="relative overflow-x-hidden bg-[#fff]">
      <PublicNav overlay />
      <Hero video={vid("hero-loop.mp4")} poster={img("hero-poster.jpg")} />

      <section className="py-6">
        <FilmStrip stills={STILLS} />
      </section>

      <Showcase />

      <section id="film" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-20 sm:px-8 sm:pt-28">
        <Reveal>
          <h2 className="text-center text-4xl font-semibold tracking-[-0.03em] sm:text-6xl">The kind of film this studio is for.</h2>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="mx-auto mt-4 max-w-xl text-center text-lg text-ink-400">
            These clips were produced outside ReelForge and are here as a style reference, not as films the studio rendered.
          </p>
        </Reveal>
        <FilmCarousel
          reels={[
            { title: "Daniel & Olivia", video: vid("reel-daniel-olivia.mp4"), poster: img("reel-daniel-olivia.jpg") },
            { title: "The Akara Girl", video: vid("reel-akara-girl.mp4"), poster: img("reel-akara-girl.jpg") },
            { title: "The Chief", video: vid("reel-the-chief.mp4"), poster: img("reel-the-chief.jpg") },
            { title: "The Inheritance", video: vid("reel-the-inheritance.mp4"), poster: img("reel-the-inheritance.jpg") },
          ]}
        />
      </section>

      <section id="features" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32">
        <Reveal>
          <h2 className="max-w-2xl text-4xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-6xl">
            A whole film crew.
            <br />
            <span className="text-ink-400">In one window.</span>
          </h2>
        </Reveal>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([t, d], i) => (
            <FloatCard key={t} from={i % 2 ? "right" : "left"} i={i}>
              <h3 className="text-lg font-semibold tracking-tight">{t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-400">{d}</p>
            </FloatCard>
          ))}
        </div>
      </section>

      <section id="how" className="scroll-mt-16 bg-ink-900">
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-32">
          <Reveal>
            <h2 className="text-4xl font-semibold tracking-[-0.03em] sm:text-6xl">Idea to film, in six moves.</h2>
          </Reveal>
          <StepSequence steps={STEPS} />
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-2">
        <Reveal>
          <h2 className="text-4xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-5xl">Meet Reel, your producer.</h2>
          <p className="mt-5 max-w-lg text-lg text-ink-400">
            Ask in plain words. Reel creates projects, runs each department, researches references on its own computer and hands you the wheel whenever you want
            it.
          </p>
          <Link href="/signup" className="mt-8 inline-flex items-center gap-1.5 text-base font-medium text-brand-500 hover:underline">
            Start creating with Reel <ArrowUpRight className="h-4 w-4" />
          </Link>
        </Reveal>
        <FloatCard from="right" className="mx-auto w-full max-w-md">
          <div className="flex items-center gap-3">
            <Mascot size={44} still /> {/* same 3D bot the app uses */}
            <div>
              <p className="text-sm font-semibold">Reel</p>
              <p className="text-xs text-emerald-400">online</p>
            </div>
          </div>
          <div className="mt-6 space-y-3 text-[15px]">
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand-500 px-3.5 py-2 text-ink-950">
              Make a 60-second K-drama about a barista and a grumpy regular.
            </p>
            <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-md bg-ink-800 px-3.5 py-2 text-ink-300">
              On it. I’ve written “Misspelled”, cast Ji-woo and Min-jun and started the storyboard. Want to see the first frames?
            </p>
          </div>
        </FloatCard>
      </section>

      <section id="engine" className="scroll-mt-16 bg-ink-900">
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-32">
          <Reveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h2 className="max-w-xl text-4xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-6xl">One studio engine, start to finish.</h2>
            <p className="max-w-sm text-[15px] leading-relaxed text-ink-400">
              Writing, art, voice and the edit all run through ReelForge’s own studio engine — tuned together, so every department speaks the same language.
            </p>
          </Reveal>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {ENGINE.map(([t, d], i) => (
              <FloatCard key={t} from={i % 2 ? "right" : "left"} i={i}>
                <span className="text-sm tabular-nums text-ink-500">0{i + 1}</span>
                <h3 className="mt-2 text-lg font-semibold tracking-tight">{t}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-400">{d}</p>
              </FloatCard>
            ))}
          </div>
        </div>
      </section>

      <div className="pt-24 sm:pt-32">
        <CtaBand />
      </div>
      <PublicFooter />
    </main>
  );
}
