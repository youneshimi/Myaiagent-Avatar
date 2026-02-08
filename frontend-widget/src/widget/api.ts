export interface SessionResponse {
  session_id: string;
}

export interface ChatRequest {
  session_id: string;
  text: string;
}

export interface ChatResponse {
  reply_text: string;
  session_id: string;
  tool_name?: string | null;
  tool_result?: string | null;
}

export interface SpeechTokenResponse {
  token: string;
  region: string;
  expires_in: number;
}

export class ApiClient {
  constructor(private baseUrl: string) {}

  async createSession(): Promise<SessionResponse> {
    const response = await fetch(`${this.baseUrl}/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    if (!response.ok) {
      throw new Error(`Failed to create session: ${response.statusText}`);
    }
    return response.json();
  }

  async sendMessage(sessionId: string, text: string): Promise<ChatResponse> {
    const response = await fetch(`${this.baseUrl}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: sessionId, text }),
    });
    if (!response.ok) {
      throw new Error(`Failed to send message: ${response.statusText}`);
    }
    return response.json();
  }

  async getSpeechToken(): Promise<SpeechTokenResponse> {
    const response = await fetch(`${this.baseUrl}/speech/token`);
    if (!response.ok) {
      const text = await response.text();
      throw new Error(text || `Failed to get speech token: ${response.statusText}`);
    }
    return response.json();
  }
}
