# Phase 2 — Tools Registry + Function Calling — Récapitulatif

## Fichiers créés/modifiés

### Backend

**Nouveaux fichiers :**
- `backend/app/services/tools/base.py` — Interface Tool (name, description, input_schema, run)
- `backend/app/services/tools/registry.py` — ToolRegistry (register, get, list_all)
- `backend/app/services/tools/demo_tools.py` — GetTimeTool et CalculatorAddTool
- `backend/app/services/tools/selector.py` — Détection déterministe de tool calls
- `backend/app/api/tools.py` — GET /tools endpoint

**Fichiers modifiés :**
- `backend/app/models/message.py` — Ajout champs `tool_name` et `tool_result`
- `backend/app/schemas/chat.py` — ChatResponse avec `tool_name` et `tool_result` optionnels
- `backend/app/services/llm.py` — Intégration tool calling (retourne tool_name, tool_result)
- `backend/app/api/chat.py` — Pipeline /chat avec détection et exécution de tools
- `backend/app/main.py` — Enregistrement des tools au démarrage, router tools

### Frontend

**Fichiers modifiés :**
- `frontend-widget/src/widget/api.ts` — ChatResponse avec tool_name/tool_result
- `frontend-widget/src/widget/AiAgentWidget.ts` — Affichage badge "Tool: ..." + résultat

---

## Règles de détection de tools (déterministes)

1. **get_time** : Si le message contient "time" → appelle `get_time`
2. **calculator_add** : Si le message contient "add" et au moins 2 nombres → appelle `calculator_add` avec les 2 premiers nombres

---

## Commandes Windows pour tester

### 1. Redémarrer le backend (pour créer les nouvelles colonnes)

```powershell
cd d:\02_Projets_Personnels\ai-agent-project
docker compose down
docker compose up -d --build
```

**Note** : Les nouvelles colonnes `tool_name` et `tool_result` seront créées automatiquement au démarrage.

### 2. Build du widget

```powershell
cd d:\02_Projets_Personnels\ai-agent-project\frontend-widget
npm run build
```

### 3. Lancer la démo

```powershell
cd d:\02_Projets_Personnels\ai-agent-project
npx serve . -p 3000
```

Ouvrir : <http://localhost:3000/demo/demo.html>

### 4. Tests API manuels

**Lister les tools disponibles :**
```powershell
curl http://localhost:8000/tools
```

**Tester get_time :**
```powershell
# Créer session
$session = (curl -X POST http://localhost:8000/sessions | ConvertFrom-Json).session_id

# Envoyer message avec "time"
curl -X POST http://localhost:8000/chat -H "Content-Type: application/json" -d "{\"session_id\":\"$session\",\"text\":\"What time is it?\"}"
```

**Tester calculator_add :**
```powershell
curl -X POST http://localhost:8000/chat -H "Content-Type: application/json" -d "{\"session_id\":\"$session\",\"text\":\"Add 5 and 3\"}"
```

**Vérifier tool calls dans la DB :**
```powershell
docker compose exec postgres psql -U aiagent -d aiagent -c "SELECT role, tool_name, tool_result FROM messages WHERE role='tool';"
```

---

## Checklist de tests manuels

- [ ] **Backend démarre** : `docker compose up -d --build` sans erreur
- [ ] **GET /tools** : <http://localhost:8000/tools> retourne la liste des 2 tools
- [ ] **Widget build** : `dist/ai-widget.js` généré (7.8 KB)
- [ ] **Test get_time** : Envoyer "What time is it?" → badge "Tool: get_time" + résultat horaire
- [ ] **Test calculator_add** : Envoyer "Add 10 and 5" → badge "Tool: calculator_add" + résultat "15"
- [ ] **Message sans tool** : Envoyer "Hello" → pas de badge, réponse normale
- [ ] **Tool call sauvegardé** : Vérifier dans PostgreSQL qu'un message avec role="tool" existe
- [ ] **UI tool badge** : Le badge jaune "Tool: ..." apparaît au-dessus du message assistant
- [ ] **UI tool result** : Le résultat du tool apparaît dans une boîte jaune sous le message

---

## Contrats API Phase 2

### GET /tools
**Response :**
```json
{
  "tools": [
    {
      "name": "get_time",
      "description": "Get the current server time",
      "input_schema": {
        "type": "object",
        "properties": {},
        "required": []
      }
    },
    {
      "name": "calculator_add",
      "description": "Add two numbers together",
      "input_schema": {
        "type": "object",
        "properties": {
          "a": {"type": "number", "description": "First number"},
          "b": {"type": "number", "description": "Second number"}
        },
        "required": ["a", "b"]
      }
    }
  ]
}
```

### POST /chat (avec tool)
**Request :**
```json
{
  "session_id": "uuid",
  "text": "What time is it?"
}
```

**Response :**
```json
{
  "reply_text": "I used the get_time tool. Result: 2026-02-08 14:30:45 UTC",
  "session_id": "uuid",
  "tool_name": "get_time",
  "tool_result": "2026-02-08 14:30:45 UTC"
}
```

**Response (sans tool) :**
```json
{
  "reply_text": "Echo: Hello",
  "session_id": "uuid",
  "tool_name": null,
  "tool_result": null
}
```

---

## Structure des tools

### Interface Tool

```python
class Tool(ABC):
    @property
    def name(self) -> str: ...
    
    @property
    def description(self) -> str: ...
    
    @property
    def input_schema(self) -> Dict[str, Any]: ...
    
    async def run(self, payload: Dict[str, Any], context: Dict[str, Any]) -> str: ...
```

### Enregistrement

Les tools sont enregistrés au démarrage dans `main.py` :
```python
registry.register(GetTimeTool())
registry.register(CalculatorAddTool())
```

### Détection

La détection est déterministe (règles regex) dans `tools/selector.py`. Phase 3+ utilisera un LLM pour la sélection.

---

## Notes techniques

- **Stockage tool calls** : Messages avec `role="tool"`, `tool_name` et `tool_result` remplis
- **Pipeline /chat** : Détection → Exécution → Réponse incluant le résultat
- **Frontend** : Badge jaune "Tool: ..." + boîte de résultat sous le message assistant
- **Pas de DB pour tools** : Registry en mémoire (Phase 2), DB pour tool calls (messages)
