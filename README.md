# Embeddable AI Agent

Agent IA embarquable : un seul fichier JS + custom element `<ai-agent-widget>` (Shadow DOM).

## Phase 2 — Tools Registry + Function Calling

- **Backend** : Tools registry, détection déterministe, 2 tools demo (get_time, calculator_add)
- **Widget** : Affichage badge "Tool: ..." + résultat dans le chat
- **Demo** : Tester les tools via messages ("What time is it?", "Add 5 and 3")

## Prérequis (Windows)

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (backend + Postgres)
- [Node.js 18+](https://nodejs.org/) (build du widget)

## Commandes Windows

### 1. Démarrer le backend (Docker)

À la racine du repo :

```powershell
docker compose up -d
```

Vérifier : <http://localhost:8000/health> → `{"status":"ok","service":"ai-agent-backend"}`

**Note** : Le backend crée automatiquement les tables PostgreSQL au démarrage (Phase 1).

### 2. Build du widget

```powershell
cd frontend-widget
npm install
npm run build
```

Résultat : `frontend-widget/dist/ai-widget.js` (fichier unique).

### 3. Lancer la démo

**Option A — Serveur local (recommandé)**

Depuis la racine du repo (pour que les chemins relatifs fonctionnent) :

```powershell
npx serve . -p 3000
```

Puis ouvrir : <http://localhost:3000/demo/demo.html>

**Option B — Fichier local**

Ouvrir `demo/demo.html` directement dans le navigateur. Certains navigateurs peuvent bloquer les scripts chargés en `file://` ; dans ce cas utiliser l’option A.

### 4. Arrêter Docker

```powershell
docker compose down
```

## Structure (Phase 2)

```
/
├── docker-compose.yml    # backend + postgres
├── backend/              # FastAPI, PostgreSQL, sessions + messages
│   └── app/
│       ├── models/       # Session, Message (avec tool_name, tool_result)
│       ├── api/          # /health, /sessions, /chat, /tools
│       └── services/     # LLM, tools (registry, selector, demo_tools)
├── frontend-widget/      # Vite, <ai-agent-widget>, chat UI avec tool badges
│   └── src/widget/      # AiAgentWidget, api.ts
└── demo/
    ├── demo.html         # page de test avec chat
    └── assets/           # (Phase 5) modèle robot
```

## Tests manuels Phase 2

1. **Backend health** : `curl http://localhost:8000/health` → `{"status":"ok",...}`

2. **Lister les tools** :
   ```powershell
   curl http://localhost:8000/tools
   ```
   → Liste des 2 tools (get_time, calculator_add)

3. **Tester get_time** :
   ```powershell
   # Créer session
   $session = (curl -X POST http://localhost:8000/sessions | ConvertFrom-Json).session_id
   
   # Envoyer message avec "time"
   curl -X POST http://localhost:8000/chat -H "Content-Type: application/json" -d "{\"session_id\":\"$session\",\"text\":\"What time is it?\"}"
   ```
   → Réponse avec `tool_name: "get_time"` et `tool_result` (heure actuelle)

4. **Tester calculator_add** :
   ```powershell
   curl -X POST http://localhost:8000/chat -H "Content-Type: application/json" -d "{\"session_id\":\"$session\",\"text\":\"Add 10 and 5\"}"
   ```
   → Réponse avec `tool_name: "calculator_add"` et `tool_result: "15"`

5. **Widget dans la démo** :
   - Ouvrir <http://localhost:3000/demo/demo.html>
   - Envoyer "What time is it?" → Badge "Tool: get_time" + résultat
   - Envoyer "Add 7 and 3" → Badge "Tool: calculator_add" + résultat "10"
   - Envoyer "Hello" → Pas de badge, réponse normale

6. **Vérifier tool calls dans la DB** :
   ```powershell
   docker compose exec postgres psql -U aiagent -d aiagent -c "SELECT role, tool_name, tool_result FROM messages WHERE role='tool';"
   ```
