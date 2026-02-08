import { loadSpeechSdk } from "./speechSdkLoader";

export type SttResult = { text: string } | { error: string };

export async function recognizeWithToken(
  token: string,
  region: string
): Promise<SttResult> {
  const SpeechSDK = await loadSpeechSdk();
  if (!SpeechSDK) return { error: "Speech SDK not available" };

  const speechConfig = SpeechSDK.SpeechConfig.fromAuthorizationToken(
    token,
    region
  );
  speechConfig.speechRecognitionLanguage = "en-US";

  const audioConfig = SpeechSDK.AudioConfig.fromDefaultMicrophoneInput();
  const recognizer = new SpeechSDK.SpeechRecognizer(speechConfig, audioConfig);

  try {
    const result = await recognizer.recognizeOnceAsync();
    recognizer.close();
    if (result.reason === SpeechSDK.ResultReason.RecognizedSpeech) {
      return { text: result.text || "" };
    }
    return { error: "No speech recognized" };
  } catch (e) {
    recognizer.close();
    const msg = e instanceof Error ? e.message : String(e);
    if (
      msg.includes("Permission") ||
      msg.includes("NotAllowedError") ||
      msg.includes("microphone")
    ) {
      return { error: "Microphone permission denied" };
    }
    if (msg.includes("token") || msg.includes("401") || msg.includes("expired")) {
      return { error: "Token expired. Try again." };
    }
    if (msg.includes("network") || msg.includes("fetch")) {
      return { error: "Network error" };
    }
    return { error: msg || "Recognition failed" };
  }
}
