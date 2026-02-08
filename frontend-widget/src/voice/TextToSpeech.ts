import { loadSpeechSdk } from "./speechSdkLoader";

export type TtsResult = { ok: true } | { error: string };

/**
 * Synthesize text to speech and play it using Azure Speech SDK (token-based).
 * Reuses the same CDN-loaded SDK as STT.
 */
export async function speakWithToken(
  token: string,
  region: string,
  text: string
): Promise<TtsResult> {
  if (!text || !text.trim()) return { ok: true };

  const SpeechSDK = await loadSpeechSdk();
  if (!SpeechSDK) return { error: "Speech SDK not available" };

  const speechConfig = SpeechSDK.SpeechConfig.fromAuthorizationToken(
    token,
    region
  );
  const synthesizer = new SpeechSDK.SpeechSynthesizer(speechConfig, undefined);

  try {
    await synthesizer.speakTextAsync(text);
    synthesizer.close();
    return { ok: true };
  } catch (e) {
    synthesizer.close();
    const msg = e instanceof Error ? e.message : String(e);
    if (
      msg.includes("token") ||
      msg.includes("401") ||
      msg.includes("expired")
    ) {
      return { error: "Token expired" };
    }
    if (msg.includes("network") || msg.includes("fetch")) {
      return { error: "Network error" };
    }
    if (msg.includes("audio") || msg.includes("play") || msg.includes("blocked")) {
      return { error: "Audio playback blocked" };
    }
    return { error: msg || "TTS failed" };
  }
}
