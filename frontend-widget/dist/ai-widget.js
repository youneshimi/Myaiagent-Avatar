var S=Object.defineProperty;var y=(d,c,l)=>c in d?S(d,c,{enumerable:!0,configurable:!0,writable:!0,value:l}):d[c]=l;var r=(d,c,l)=>y(d,typeof c!="symbol"?c+"":c,l);(function(){"use strict";class d{constructor(a){this.baseUrl=a}async createSession(){const a=await fetch(`${this.baseUrl}/sessions`,{method:"POST",headers:{"Content-Type":"application/json"}});if(!a.ok)throw new Error(`Failed to create session: ${a.statusText}`);return a.json()}async sendMessage(a,e){const t=await fetch(`${this.baseUrl}/chat`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({session_id:a,text:e})});if(!t.ok)throw new Error(`Failed to send message: ${t.statusText}`);return t.json()}async getSpeechToken(){const a=await fetch(`${this.baseUrl}/speech/token`);if(!a.ok){const e=await a.text();throw new Error(e||`Failed to get speech token: ${a.statusText}`)}return a.json()}}const c="https://aka.ms/csspeech/jsbrowserpackageraw";function l(){return window.SpeechSDK?Promise.resolve(window.SpeechSDK):new Promise((g,a)=>{const e=document.createElement("script");e.src=c,e.crossOrigin="anonymous",e.onload=()=>{window.SpeechSDK?g(window.SpeechSDK):a(new Error("Speech SDK failed to load"))},e.onerror=()=>a(new Error("Network error loading Speech SDK")),document.head.appendChild(e)})}async function f(g,a){const e=await l();if(!e)return{error:"Speech SDK not available"};const t=e.SpeechConfig.fromAuthorizationToken(g,a);t.speechRecognitionLanguage="en-US";const i=e.AudioConfig.fromDefaultMicrophoneInput(),s=new e.SpeechRecognizer(t,i);try{const o=await s.recognizeOnceAsync();return s.close(),o.reason===e.ResultReason.RecognizedSpeech?{text:o.text||""}:{error:"No speech recognized"}}catch(o){s.close();const n=o instanceof Error?o.message:String(o);return n.includes("Permission")||n.includes("NotAllowedError")||n.includes("microphone")?{error:"Microphone permission denied"}:n.includes("token")||n.includes("401")||n.includes("expired")?{error:"Token expired. Try again."}:n.includes("network")||n.includes("fetch")?{error:"Network error"}:{error:n||"Recognition failed"}}}async function b(g,a,e){if(!e||!e.trim())return{ok:!0};const t=await l();if(!t)return{error:"Speech SDK not available"};const i=t.SpeechConfig.fromAuthorizationToken(g,a),s=new t.SpeechSynthesizer(i,void 0);try{return await s.speakTextAsync(e),s.close(),{ok:!0}}catch(o){s.close();const n=o instanceof Error?o.message:String(o);return n.includes("token")||n.includes("401")||n.includes("expired")?{error:"Token expired"}:n.includes("network")||n.includes("fetch")?{error:"Network error"}:n.includes("audio")||n.includes("play")||n.includes("blocked")?{error:"Audio playback blocked"}:{error:n||"TTS failed"}}}class m extends HTMLElement{constructor(){super();r(this,"_apiBase","");r(this,"_shadow");r(this,"_sessionId",null);r(this,"_messages",[]);r(this,"_apiClient",null);r(this,"_isLoading",!1);r(this,"_isListening",!1);r(this,"_voiceOn",!0);r(this,"_isSpeaking",!1);this._shadow=this.attachShadow({mode:"open"})}static get observedAttributes(){return["api-base"]}get apiBase(){return this._apiBase||this.getAttribute("api-base")||""}set apiBase(e){this._apiBase=e,this._apiBase&&(this._apiClient=new d(this._apiBase))}attributeChangedCallback(e,t,i){e==="api-base"&&i!==null&&(this.apiBase=i)}async connectedCallback(){this.render(),await this.initializeSession()}async initializeSession(){if(!this._apiClient){console.warn("ai-agent-widget: api-base not set");return}try{const e=await this._apiClient.createSession();this._sessionId=e.session_id,this.updateStatus("Ready to chat")}catch(e){console.error("Failed to create session:",e),this.updateStatus("Failed to initialize. Check api-base.")}}updateStatus(e){const t=this._shadow.querySelector(".ai-agent-status");t&&(t.textContent=e)}setMicListening(e){const t=this._shadow.querySelector(".ai-agent-mic");t&&t.classList.toggle("listening",e)}async speakReply(e){if(!(!this._apiClient||!e.trim()||this._isSpeaking)){this._isSpeaking=!0,this.updateStatus("Speaking..."),this.updateVoiceToggle();try{const{token:t,region:i}=await this._apiClient.getSpeechToken(),s=await b(t,i,e);"error"in s?(this.updateStatus(s.error),setTimeout(()=>this.updateStatus("Ready to chat"),3e3)):this.updateStatus("Ready to chat")}catch(t){const i=t instanceof Error?t.message:"Failed to speak";this.updateStatus(i.includes("503")?"Speech not configured":i),setTimeout(()=>this.updateStatus("Ready to chat"),3e3)}finally{this._isSpeaking=!1,this.updateVoiceToggle()}}}toggleVoice(){this._voiceOn=!this._voiceOn,this.updateVoiceToggle(),this.updateStatus(this._voiceOn?"Voice on":"Voice off"),setTimeout(()=>this.updateStatus("Ready to chat"),1500)}updateVoiceToggle(){const e=this._shadow.querySelector(".ai-agent-voice-toggle");e&&(e.textContent=this._voiceOn?"🔊 Voice on":"🔇 Voice off",e.classList.toggle("voice-on",this._voiceOn),e.disabled=this._isSpeaking)}async handleSend(){const e=this._shadow.querySelector(".ai-agent-input");if(!e||!e.value.trim()||this._isLoading||!this._sessionId)return;const t=e.value.trim();e.value="",this.addMessage("user",t),this._isLoading=!0,this.updateSendButton();try{if(!this._apiClient)throw new Error("API client not initialized");const i=await this._apiClient.sendMessage(this._sessionId,t);this.addMessage("assistant",i.reply_text,i.tool_name||null,i.tool_result||null),this._voiceOn&&i.reply_text.trim()&&this.speakReply(i.reply_text)}catch(i){console.error("Failed to send message:",i),this.addMessage("assistant","Sorry, I encountered an error. Please try again.")}finally{this._isLoading=!1,this.updateSendButton()}}addMessage(e,t,i=null,s=null){this._messages.push({role:e,text:t,toolName:i,toolResult:s}),this.renderMessages()}renderMessages(){const e=this._shadow.querySelector(".ai-agent-messages");e&&(e.innerHTML=this._messages.map(t=>{const i=t.toolName?`<span class="ai-agent-tool-badge">Tool: ${this.escapeHtml(t.toolName)}</span>`:"",s=t.toolResult?`<div class="ai-agent-tool-result">${this.escapeHtml(t.toolResult)}</div>`:"";return`
      <div class="ai-agent-message ai-agent-message-${t.role}">
        ${i}
        <div class="ai-agent-message-content">${this.escapeHtml(t.text)}</div>
        ${s}
      </div>
    `}).join(""),e.scrollTop=e.scrollHeight)}updateSendButton(){const e=this._shadow.querySelector(".ai-agent-send");e&&(e.disabled=this._isLoading,e.textContent=this._isLoading?"Sending...":"Send");const t=this._shadow.querySelector(".ai-agent-mic");t&&(t.disabled=this._isLoading||this._isListening,t.title=this._isListening?"Listening...":"Speak to type (microphone)"),this.updateVoiceToggle()}async handleMic(){if(!this._apiClient||this._isLoading||this._isListening)return;this._isListening=!0,this.updateSendButton(),this.setMicListening(!0),this.updateStatus("Getting token...");const e=this._shadow.querySelector(".ai-agent-input");try{const{token:t,region:i}=await this._apiClient.getSpeechToken();this.updateStatus("Listening...");const s=await f(t,i);if("text"in s){const o=s.text.trim();e&&(e.value=o),this.updateStatus("Ready to chat")}else this.updateStatus(s.error),setTimeout(()=>this.updateStatus("Ready to chat"),3e3)}catch(t){const i=t instanceof Error?t.message:"Failed to get token or recognize";this.updateStatus(i.includes("503")?"Speech not configured":i),setTimeout(()=>this.updateStatus("Ready to chat"),4e3)}finally{this._isListening=!1,this.setMicListening(!1),this.updateSendButton()}}escapeHtml(e){const t=document.createElement("div");return t.textContent=e,t.innerHTML}render(){const e=document.createElement("div");e.className="ai-agent-widget-host";const t=document.createElement("div");t.className="ai-agent-panel",t.innerHTML=`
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
    `;const i=document.createElement("style");i.textContent=`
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
    `;const s=t.querySelector(".ai-agent-input"),o=t.querySelector(".ai-agent-send");t.querySelector(".ai-agent-mic").addEventListener("click",()=>this.handleMic());const p=t.querySelector(".ai-agent-voice-toggle");p==null||p.addEventListener("click",()=>this.toggleVoice());const h=()=>this.handleSend();o.addEventListener("click",h),s.addEventListener("keydown",u=>{u.key==="Enter"&&!u.shiftKey&&(u.preventDefault(),h())}),this._shadow.appendChild(i),this._shadow.appendChild(e),e.appendChild(t)}}customElements.define("ai-agent-widget",m)})();
//# sourceMappingURL=ai-widget.js.map
