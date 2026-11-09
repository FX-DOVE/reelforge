/**
 * Public-facing names for the parts of ReelForge's studio engine.
 *
 * The admin panel still shows the real provider/model settings (they are needed to configure the app),
 * but anything a regular user sees — the pipeline view, live status, progress messages — goes through
 * these neutral, product-level names instead of vendor or model names.
 */
export const ENGINE_NAME = "ReelForge AI";
export const VOICE_ENGINE = "ReelForge voice engine";
export const SPEECH_ENGINE = "ReelForge speech recognition";

/** Map a logged/planned provider + model pair to the studio department that did the work. */
export function engineRole(provider: string, model: string): string {
  const s = `${provider} ${model}`;
  if (/^demo\b/i.test(provider)) return "Demo mode";
  if (/ffmpeg|local render|system \(no model\)/i.test(s)) return "Edit suite";
  if (/^voice$/i.test(provider) || /tts|espeak|voice/i.test(s)) return "Voice engine";
  if (/wav2vec|speech|stt|transcri/i.test(s)) return "Speech check";
  if (/^video$/i.test(provider) || /video|motion/i.test(model)) return "Motion engine";
  if (/sam-|segment/i.test(s)) return "Continuity vision";
  if (/image/i.test(model)) return "Art department";
  return "Story engine";
}
