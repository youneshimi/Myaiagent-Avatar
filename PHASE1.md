# Phase 1 — Chat texte MVP — Récapitulatif

## Fichiers créés/modifiés

### Backend

**Nouveaux fichiers :**
- `backend/app/config.py` — Configuration (DB, CORS, LLM)
- `backend/app/database.py` — Connexion PostgreSQL + auto-création tables
- `backend/app/models/session.py` — Modèle Session (UUID, created_at)
- `backend/app/models/message.py` — Modèle Message (session_id, role, text, created_at)
- `backend/app/schemas/chat.py` — Pydantic schemas (SessionCreateResponse, ChatRequest, ChatResponse)
- `backend/app/services/llm.py` — Service LLM avec mock fallback
- `backend/app/api/sessions.py` — POST /sessions
- `backend/app/api/chat.py` — POST /chat

**Fichiers modifiés :**
- `backend/pyproject.toml` — Ajout dépendances : sqlalchemy[asyncio], asyncpg, pydantic, pydantic-settings
- `backend/app/main.py` — Lifespan pour init DB, routers sessions/chat, CORS configurable
- `.env.example` — Ajout CORS_ORIGINS, réorganisation

### Frontend

**Nouveaux fichiers :**
- `frontend-widget/src/widget/api.ts` — Client API (createSession, sendMessage)

**Fichiers modifiés :**
- `frontend-widget/src/widget/AiAgentWidget.ts` — Refactor complet :
  - Shadow DOM mode "open"
  - Chat UI (messages list + input + send button)
  - Création session au chargement
  - Envoi messages + affichage réponses
  - Gestion état (loading, messages)

### Demo

**Fichiers modifiés :**
- `demo/demo.html` — Mise à jour texte pour Phase 1

### Documentation

**Fichiers modifiés :**
- `README.md` — Mise à jour pour Phase 1 (structure, tests manuels)

---

## Commandes Windows pour tester

### 1. Démarrer le backend (Docker)

```powershell
cd d:\02_Projets_Personnels\ai-agent-project
docker compose up -d
```

**Vérification :**
- <http://localhost:8000/health> → `{"status":"ok","service":"ai-agent-backend"}`
- Les tables `sessions` et `messages` sont créées automatiquement au démarrage

### 2. Build du widget

```powershell
cd d:\02_Projets_Personnels\ai-agent-project\frontend-widget
npm install
npm run build
```

**Résultat :** `frontend-widget/dist/ai-widget.js` (7 KB, fichier unique)

### 3. Lancer la démo

```powershell
cd d:\02_Projets_Personnels\ai-agent-project
npx serve . -p 3000
```

Ouvrir : <http://localhost:3000/demo/demo.html>

### 4. Tests API manuels (optionnel)

**Créer une session :**
```powershell
curl -X POST http://localhost:8000/sessions
```

**Envoyer un message :**
```powershell
curl -X POST http://localhost:8000/chat -H "Content-Type: application/json" -d '{\"session_id\":\"<session_id>\",\"text\":\"Hello\"}'
```

**Vérifier la DB :**
```powershell
docker compose exec postgres psql -U aiagent -d aiagent -c "SELECT COUNT(*) FROM sessions;"
docker compose exec postgres psql -U aiagent -d aiagent -c "SELECT * FROM messages ORDER BY created_at DESC LIMIT 5;"
```

---

## Checklist de tests manuels

- [ ] **Backend démarre** : `docker compose up -d` sans erreur
- [ ] **Health check** : <http://localhost:8000/health> retourne `{"status":"ok"}`
- [ ] **Widget build** : `npm run build` génère `dist/ai-widget.js`
- [ ] **Démo charge** : <http://localhost:3000/demo/demo.html> affiche le widget
- [ ] **Session créée** : Le widget affiche "Ready to chat" (pas d'erreur console)
- [ ] **Envoi message** : Taper "Hello" et cliquer Send → réponse "Echo: Hello" apparaît
- [ ] **Messages persistés** : Vérifier dans PostgreSQL que les messages sont sauvegardés
- [ ] **Multi-messages** : Envoyer plusieurs messages → tous apparaissent dans le chat
- [ ] **Input vide** : Cliquer Send sans texte → rien ne se passe
- [ ] **Entrée clavier** : Appuyer Entrée dans l'input → message envoyé

---

## Contrats API Phase 1

### GET /health
```json
{"status": "ok", "service": "ai-agent-backend"}
```

### POST /sessions
**Request :** (vide)
**Response :**
```json
{"session_id": "uuid-string"}
```

### POST /chat
**Request :**
```json
{
  "session_id": "uuid-string",
  "text": "Hello"
}
```
**Response :**
```json
{
  "reply_text": "Echo: Hello",
  "session_id": "uuid-string"
}
```

**Erreurs :**
- `400` : session_id invalide
- `404` : session non trouvée

---

## Notes techniques

- **Shadow DOM** : mode "open" pour MVP (debugging plus facile)
- **Mock LLM** : Si `OPENAI_API_KEY` n'est pas défini, réponse "Echo: <text>"
- **Auto-création tables** : Pas de migrations Alembic en Phase 1, tables créées au démarrage
- **CORS** : Par défaut `localhost:3000` et `localhost:5173`, configurable via `CORS_ORIGINS`
- **Build widget** : Fichier unique IIFE, toutes dépendances inlinées
