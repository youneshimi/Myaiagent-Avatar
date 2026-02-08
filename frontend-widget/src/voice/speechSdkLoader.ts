const AZURE_SPEECH_SDK_SCRIPT =
  "https://aka.ms/csspeech/jsbrowserpackageraw";

declare global {
  interface Window {
    SpeechSDK?: {
      SpeechConfig: {
        fromAuthorizationToken(token: string, region: string): unknown;
      };
      AudioConfig: {
        fromDefaultMicrophoneInput(): unknown;
      };
      SpeechRecognizer: new (config: unknown, audioConfig: unknown) => {
        recognizeOnceAsync(): Promise<{ text: string; reason: number }>;
        close(): void;
      };
      SpeechSynthesizer: new (config: unknown, audioConfig?: unknown) => {
        speakTextAsync(text: string): Promise<unknown>;
        close(): void;
      };
      ResultReason: { RecognizedSpeech: number };
    };
  }
}

export function loadSpeechSdk(): Promise<typeof window.SpeechSDK> {
  if (window.SpeechSDK) return Promise.resolve(window.SpeechSDK);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = AZURE_SPEECH_SDK_SCRIPT;
    script.crossOrigin = "anonymous";
    script.onload = () => {
      if (window.SpeechSDK) resolve(window.SpeechSDK);
      else reject(new Error("Speech SDK failed to load"));
    };
    script.onerror = () =>
      reject(new Error("Network error loading Speech SDK"));
    document.head.appendChild(script);
  });
}
