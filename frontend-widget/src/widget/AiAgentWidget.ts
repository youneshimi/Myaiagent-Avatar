import { ApiClient } from "./api";
import { recognizeWithToken } from "../voice/SpeechToText";
import { speakWithToken } from "../voice/TextToSpeech";

interface Message {
  role: "user" | "assistant";
  text: string;
  toolName?: string | null;
  toolResult?: string | null;
}

export class AiAgentWidget extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["api-base"];
  }

  private _apiBase = "";
  private _shadow: ShadowRoot;
  private _sessionId: string | null = null;
  private _messages: Message[] = [];
  private _apiClient: ApiClient | null = null;
  private _isLoading = false;
  private _isListening = false;
  private _voiceOn = true;
  private _isSpeaking = false;

  constructor() {
    super();
    this._shadow = this.attachShadow({ mode: "open" });
  }

  get apiBase(): string {
    return this._apiBase || this.getAttribute("api-base") || "";
  }

  set apiBase(value: string) {
    this._apiBase = value;
    if (this._apiBase) {
      this._apiClient = new ApiClient(this._apiBase);
    }
  }

  attributeChangedCallback(
    name: string,
    _oldValue: string | null,
    newValue: string | null
  ): void {
    if (name === "api-base" && newValue !== null) {
      this.apiBase = newValue;
    }
  }

  async connectedCallback(): Promise<void> {
    this.render();
    await this.initializeSession();
  }

  private async initializeSession(): Promise<void> {
    if (!this._apiClient) {
      console.warn("ai-agent-widget: api-base not set");
      return;
    }

    try {
      const response = await this._apiClient.createSession();
      this._sessionId = response.session_id;
      this.updateStatus("Ready to chat");
    } catch (error) {
      console.error("Failed to create session:", error);
      this.updateStatus("Failed to initialize. Check api-base.");
    }
  }

  private updateStatus(message: string): void {
    const statusEl = this._shadow.querySelector(".ai-agent-status");
    if (statusEl) {
      statusEl.textContent = message;
    }
  }

  private setMicListening(listening: boolean): void {
    const micBtn = this._shadow.querySelector(".ai-agent-mic");
    if (micBtn) {
      micBtn.classList.toggle("listening", listening);
    }
  }

  private async speakReply(text: string): Promise<void> {
    if (!this._apiClient || !text.trim() || this._isSpeaking) return;
    this._isSpeaking = true;
    this.updateStatus("Speaking...");
    this.updateVoiceToggle();
    try {
      const { token, region } = await this._apiClient.getSpeechToken();
      const result = await speakWithToken(token, region, text);
      if ("error" in result) {
        this.updateStatus(result.error);
        setTimeout(() => this.updateStatus("Ready to chat"), 3000);
      } else {
        this.updateStatus("Ready to chat");
      }
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "Failed to speak";
      this.updateStatus(msg.includes("503") ? "Speech not configured" : msg);
      setTimeout(() => this.updateStatus("Ready to chat"), 3000);
    } finally {
      this._isSpeaking = false;
      this.updateVoiceToggle();
    }
  }

  private toggleVoice(): void {
    this._voiceOn = !this._voiceOn;
    this.updateVoiceToggle();
    this.updateStatus(this._voiceOn ? "Voice on" : "Voice off");
    setTimeout(() => this.updateStatus("Ready to chat"), 1500);
  }

  private updateVoiceToggle(): void {
    const btn = this._shadow.querySelector(".ai-agent-voice-toggle");
    if (btn) {
      btn.textContent = this._voiceOn ? "🔊 Voice on" : "🔇 Voice off";
      btn.classList.toggle("voice-on", this._voiceOn);
      (btn as HTMLButtonElement).disabled = this._isSpeaking;
    }
  }

  private async handleSend(): Promise<void> {
    const input = this._shadow.querySelector(
      ".ai-agent-input"
    ) as HTMLInputElement;
    if (!input || !input.value.trim() || this._isLoading || !this._sessionId) {
      return;
    }

    const userText = input.value.trim();
    input.value = "";
    this.addMessage("user", userText);
    this._isLoading = true;
    this.updateSendButton();

    try {
      if (!this._apiClient) {
        throw new Error("API client not initialized");
      }
      const response = await this._apiClient.sendMessage(
        this._sessionId,
        userText
      );
      this.addMessage(
        "assistant",
        response.reply_text,
        response.tool_name || null,
        response.tool_result || null
      );
      if (this._voiceOn && response.reply_text.trim()) {
        this.speakReply(response.reply_text);
      }
    } catch (error) {
      console.error("Failed to send message:", error);
      this.addMessage(
        "assistant",
        "Sorry, I encountered an error. Please try again."
      );
    } finally {
      this._isLoading = false;
      this.updateSendButton();
    }
  }

  private addMessage(
    role: "user" | "assistant",
    text: string,
    toolName: string | null = null,
    toolResult: string | null = null
  ): void {
    this._messages.push({ role, text, toolName, toolResult });
    this.renderMessages();
  }

  private renderMessages(): void {
    const container = this._shadow.querySelector(".ai-agent-messages");
    if (!container) return;

    container.innerHTML = this._messages
      .map((msg) => {
        const toolBadge = msg.toolName
          ? `<span class="ai-agent-tool-badge">Tool: ${this.escapeHtml(msg.toolName)}</span>`
          : "";
        const toolResult = msg.toolResult
          ? `<div class="ai-agent-tool-result">${this.escapeHtml(msg.toolResult)}</div>`
          : "";
        return `
      <div class="ai-agent-message ai-agent-message-${msg.role}">
        ${toolBadge}
        <div class="ai-agent-message-content">${this.escapeHtml(msg.text)}</div>
        ${toolResult}
      </div>
    `;
      })
      .join("");
    container.scrollTop = container.scrollHeight;
  }

  private updateSendButton(): void {
    const button = this._shadow.querySelector(
      ".ai-agent-send"
    ) as HTMLButtonElement;
    if (button) {
      button.disabled = this._isLoading;
      button.textContent = this._isLoading ? "Sending..." : "Send";
    }
    const micBtn = this._shadow.querySelector(
      ".ai-agent-mic"
    ) as HTMLButtonElement;
    if (micBtn) {
      micBtn.disabled = this._isLoading || this._isListening;
      micBtn.title = this._isListening
        ? "Listening..."
        : "Speak to type (microphone)";
    }
    this.updateVoiceToggle();
  }

  private async handleMic(): Promise<void> {
    if (!this._apiClient || this._isLoading || this._isListening) return;
    this._isListening = true;
    this.updateSendButton();
    this.setMicListening(true);
    this.updateStatus("Getting token...");
    const input = this._shadow.querySelector(
      ".ai-agent-input"
    ) as HTMLInputElement;
    try {
      const { token, region } = await this._apiClient.getSpeechToken();
      this.updateStatus("Listening...");
      const result = await recognizeWithToken(token, region);
      if ("text" in result) {
        const text = result.text.trim();
        if (input) input.value = text;
        this.updateStatus(text ? "Ready to chat" : "Ready to chat");
      } else {
        this.updateStatus(result.error);
        setTimeout(() => this.updateStatus("Ready to chat"), 3000);
      }
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "Failed to get token or recognize";
      this.updateStatus(msg.includes("503") ? "Speech not configured" : msg);
      setTimeout(() => this.updateStatus("Ready to chat"), 4000);
    } finally {
      this._isListening = false;
      this.setMicListening(false);
      this.updateSendButton();
    }
  }

  private escapeHtml(text: string): string {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  private render(): void {
    const host = document.createElement("div");
    host.className = "ai-agent-widget-host";

    const panel = document.createElement("div");
    panel.className = "ai-agent-panel";
    panel.innerHTML = `
      <header class="ai-agent-panel-header">
        <span class="ai-agent-panel-title">AI Agent</span>
        <div class="ai-agent-header-right">
          <button type="button" class="ai-agent-voice-toggle voice-on" title="Toggle voice playback">🔊 Voice on</button>
          <span class="ai-agent-status">Initializing...</span>
        </div>
      </header>
      <div class="ai-agent-messages"></div>
      <div class="ai-agent-input-container">
        <input 
          type="text" 
          class="ai-agent-input" 
          placeholder="Type a message..."
          autocomplete="off"
        />
        <button type="button" class="ai-agent-mic" title="Speak to type (microphone)" aria-label="Microphone">🎤</button>
        <button class="ai-agent-send">Send</button>
      </div>
    `;

    const style = document.createElement("style");
    style.textContent = `
      .ai-agent-widget-host {
        --ai-agent-primary: #2563eb;
        --ai-agent-bg: #ffffff;
        --ai-agent-border: #e5e7eb;
        --ai-agent-user-bg: #eff6ff;
        --ai-agent-assistant-bg: #f9fafb;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 14px;
        box-sizing: border-box;
      }
      .ai-agent-widget-host *, .ai-agent-widget-host *::before, .ai-agent-widget-host *::after {
        box-sizing: inherit;
      }
      .ai-agent-panel {
        width: 400px;
        max-width: 100%;
        height: 600px;
        max-height: 80vh;
        background: var(--ai-agent-bg);
        border: 1px solid var(--ai-agent-border);
        border-radius: 12px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.08);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .ai-agent-panel-header {
        padding: 12px 16px;
        background: var(--ai-agent-primary);
        color: white;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
      }
      .ai-agent-panel-title {
        font-weight: 600;
      }
      .ai-agent-header-right {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .ai-agent-voice-toggle {
        padding: 4px 8px;
        font-size: 11px;
        background: rgba(255,255,255,0.2);
        border: 1px solid rgba(255,255,255,0.4);
        border-radius: 6px;
        color: white;
        cursor: pointer;
      }
      .ai-agent-voice-toggle:hover:not(:disabled) {
        background: rgba(255,255,255,0.3);
      }
      .ai-agent-voice-toggle:disabled {
        opacity: 0.7;
        cursor: not-allowed;
      }
      .ai-agent-voice-toggle.voice-on {
        border-color: rgba(255,255,255,0.8);
      }
      .ai-agent-status {
        font-size: 12px;
        opacity: 0.9;
      }
      .ai-agent-messages {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .ai-agent-message {
        display: flex;
        max-width: 80%;
      }
      .ai-agent-message-user {
        align-self: flex-end;
      }
      .ai-agent-message-assistant {
        align-self: flex-start;
      }
      .ai-agent-message-content {
        padding: 8px 12px;
        border-radius: 12px;
        word-wrap: break-word;
      }
      .ai-agent-message-user .ai-agent-message-content {
        background: var(--ai-agent-user-bg);
        color: #1e40af;
      }
      .ai-agent-message-assistant .ai-agent-message-content {
        background: var(--ai-agent-assistant-bg);
        color: #374151;
      }
      .ai-agent-tool-badge {
        display: inline-block;
        font-size: 11px;
        padding: 2px 6px;
        background: #fbbf24;
        color: #78350f;
        border-radius: 4px;
        margin-bottom: 4px;
        font-weight: 500;
      }
      .ai-agent-tool-result {
        margin-top: 6px;
        padding: 6px 10px;
        background: #fef3c7;
        border-left: 3px solid #fbbf24;
        border-radius: 4px;
        font-size: 12px;
        color: #78350f;
        font-family: monospace;
      }
      .ai-agent-input-container {
        padding: 12px 16px;
        border-top: 1px solid var(--ai-agent-border);
        display: flex;
        gap: 8px;
      }
      .ai-agent-input {
        flex: 1;
        padding: 8px 12px;
        border: 1px solid var(--ai-agent-border);
        border-radius: 8px;
        font-size: 14px;
        font-family: inherit;
      }
      .ai-agent-input:focus {
        outline: none;
        border-color: var(--ai-agent-primary);
      }
      .ai-agent-send {
        padding: 8px 16px;
        background: var(--ai-agent-primary);
        color: white;
        border: none;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        transition: opacity 0.2s;
      }
      .ai-agent-send:hover:not(:disabled) {
        opacity: 0.9;
      }
      .ai-agent-send:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
      .ai-agent-mic {
        padding: 8px 12px;
        background: #f3f4f6;
        border: 1px solid var(--ai-agent-border);
        border-radius: 8px;
        font-size: 18px;
        cursor: pointer;
        transition: background 0.2s;
      }
      .ai-agent-mic:hover:not(:disabled) {
        background: #e5e7eb;
      }
      .ai-agent-mic:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
      .ai-agent-mic.listening {
        background: #dc2626;
        color: white;
        border-color: #dc2626;
      }
    `;

    // Attach event listeners
    const input = panel.querySelector(".ai-agent-input") as HTMLInputElement;
    const sendButton = panel.querySelector(".ai-agent-send") as HTMLButtonElement;

    const micButton = panel.querySelector(".ai-agent-mic") as HTMLButtonElement;
    micButton.addEventListener("click", () => this.handleMic());
    const voiceToggle = panel.querySelector(".ai-agent-voice-toggle");
    voiceToggle?.addEventListener("click", () => this.toggleVoice());
    const handleSend = () => this.handleSend();
    sendButton.addEventListener("click", handleSend);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    });

    this._shadow.appendChild(style);
    this._shadow.appendChild(host);
    host.appendChild(panel);
  }
}
