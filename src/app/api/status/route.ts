import { NextResponse } from "next/server";
import { liveStatus } from "@/lib/config";
import { VOICES } from "@/lib/voiceCatalog";
import { ENGINE_NAME, SPEECH_ENGINE, VOICE_ENGINE } from "@/lib/brand";
export const dynamic = "force-dynamic";

/**
 * Public: which parts of the studio are live. Never key material, and never a vendor or model name —
 * the admin panel (/api/admin/settings) is the only place that sees the real provider setup.
 */
export async function GET() {
  const live = liveStatus();
  const ai = live.llm !== "demo";
  return NextResponse.json(
    {
      // `llm` stays "demo" when no AI key is set — the header pill and editor rely on that value.
      llm: ai ? ENGINE_NAME : "demo",
      ai,
      video: live.video,
      tts: "voice-engine",
      ttsLabel: VOICE_ENGINE,
      stt: "speech-engine",
      sttLabel: SPEECH_ENGINE,
      youtube: live.youtube,
      contributor: live.contributor,
      voices: VOICES.map(({ id, label }) => ({ id, label })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
