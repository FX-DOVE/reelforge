/**
 * Character voices are pitch/tempo shapes on the self-hosted voice engine, not third-party neural voices.
 * Ids are neutral ("voice-…"); older "mms-…" ids and legacy Edge-style ids still map here so existing projects keep a stable shape.
 */
export interface VoiceShape {
  id: string;
  label: string;
  pitch: number;
  tempo: number;
}

export const VOICES: VoiceShape[] = [
  { id: "voice-narrator", label: "Narrator · warm", pitch: 0.93, tempo: 1 },
  { id: "voice-bright", label: "Bright · clear", pitch: 1.16, tempo: 1.02 },
  { id: "voice-doc", label: "Documentary · steady", pitch: 0.9, tempo: 0.98 },
  { id: "voice-calm", label: "Calm · measured", pitch: 1.08, tempo: 0.98 },
  { id: "voice-ng-m", label: "Nigeria · male", pitch: 0.88, tempo: 1 },
  { id: "voice-ng-f", label: "Nigeria · female", pitch: 1.14, tempo: 1 },
  { id: "voice-ad", label: "Ad read · direct", pitch: 0.95, tempo: 1.03 },
  { id: "voice-friendly", label: "Friendly · light", pitch: 1.18, tempo: 1.02 },
  { id: "voice-ke-m", label: "Kenya · male", pitch: 0.86, tempo: 0.99 },
  { id: "voice-za-f", label: "South Africa · female", pitch: 1.12, tempo: 1 },
  { id: "voice-child", label: "Child · high", pitch: 1.32, tempo: 1.04 },
];

const LEGACY: Record<string, string> = {
  "en-US-AndrewNeural": "voice-narrator",
  "en-US-AriaNeural": "voice-bright",
  "en-GB-RyanNeural": "voice-doc",
  "en-GB-SoniaNeural": "voice-calm",
  "en-NG-AbeoNeural": "voice-ng-m",
  "en-NG-EzinneNeural": "voice-ng-f",
  "en-US-GuyNeural": "voice-ad",
  "en-US-JennyNeural": "voice-friendly",
  "en-KE-ChilembaNeural": "voice-ke-m",
  "en-ZA-LeahNeural": "voice-za-f",
  "en-US-AnaNeural": "voice-child",
};

export function canonicalVoice(id?: string): string {
  if (!id) return "voice-narrator";
  if (id.startsWith("mms-")) return "voice-" + id.slice(4); // pre-rebrand ids
  return LEGACY[id] || id;
}

export function voiceShape(id?: string): { pitch: number; tempo: number } {
  const canon = canonicalVoice(id);
  const row = VOICES.find((v) => v.id === canon);
  if (row) return { pitch: row.pitch, tempo: row.tempo };
  let h = 0;
  for (const c of canon) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const j = ((h % 7) - 3) * 0.012;
  return { pitch: +(0.96 + j).toFixed(3), tempo: +(1 + j / 2).toFixed(3) };
}

export const voiceLabel = (id?: string) => VOICES.find((v) => v.id === canonicalVoice(id))?.label || "Studio voice";

/** espeak-ng (offline, not an AI model) uses this only to pick a formant. */
export const shapeIsFemale = (id?: string) =>
  /(voice|mms)-(bright|calm|ng-f|friendly|za-f|child)|Aria|Sonia|Ezinne|Jenny|Leah|Ana|female/i.test(id || "");
