# Phase 3 — STT (micro → texte avec Azure Speech) — Récapitulatif

## Fichiers créés/modifiés

### Backend

**Nouveaux fichiers :**
- `backend/app/api/speech.py` — GET /speech/token (appel Azure issueToken, retourne token, region, expires_in)

**Fichiers modifiés :**
- `backend/app/config.py` — Ajout `azure_speech_key`, `azure_speech_region`
- `backend/app/main.py` — Inclusion du router `speech`
- `backend/pyproject.toml` — Dépendance `httpx>=0.27.0`
- `.env.example` — Variables `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` (vides par défaut)

**CORS :** Déjà configuré en Phase 1 pour `localhost:3000` et `localhost:5173` via `CORS_ORIGINS`. Aucun changement nécessaire pour la démo.

### Frontend

**Nouveaux fichiers :**
- `frontend-widget/src/voice/SpeechToText.ts` — Chargement dynamique du SDK Azure (CDN), `recognizeWithToken(token, region)`, gestion des erreurs (permission, token expiré, réseau)

**Fichiers modifiés :**
- `frontend-widget/src/widget/api.ts` — Interface `SpeechTokenResponse`, méthode `getSpeechToken()`
- `frontend-widget/src/widget/AiAgentWidget.ts` :
  - Bouton micro 🎤 à côté du champ de saisie
  - `handleMic()` : GET /speech/token → reconnaissance une fois → texte mis dans l’input (pas d’envoi auto)
  - États visuels : « Getting token... », « Listening... », erreurs dans le statut
  - Gestion erreurs : permission refusée, token expiré, réseau
  - Classe `.listening` sur le bouton micro pendant l’écoute

### Demo

**Fichiers modifiés :**
- `demo/demo.html` — Texte de la note mis à jour pour décrire le flux micro et le texte reconnu.

---

## Contrat API

### GET /speech/token

**Réponse (200) :**
```json
{
  "token": "<JWT court durée Azure>",
  "region": "westeurope",
  "expires_in": 600
}
```

**Erreurs :**
- `503` — Speech non configuré (AZURE_SPEECH_KEY ou AZURE_SPEECH_REGION manquants)
- `502` — Échec de l’appel à Azure (réseau, clé invalide, etc.)

La clé Azure n’est jamais renvoyée au client.

---

## Commandes Windows pour exécuter/tester

### 1. Variables d’environnement backend

Créer ou compléter un fichier `.env` à la racine de `backend/` (ou définir les variables pour `docker compose`) :

```powershell
# Exemple (remplacer par vos valeurs)
AZURE_SPEECH_KEY=your_key_here
AZURE_SPEECH_REGION=westeurope
```

Pour Docker, passer les variables au service backend dans `docker-compose.yml` ou via un `.env` à la racine du repo (selon votre config actuelle).

### 2. Démarrer le backend

```powershell
cd d:\02_Projets_Personnels\ai-agent-project
docker compose up -d --build
```

Vérifier : <http://localhost:8000/health>

### 3. Tester GET /speech/token (avec clé configurée)

```powershell
curl http://localhost:8000/speech/token
```

Sans clé : réponse 503. Avec clé valide : JSON avec `token`, `region`, `expires_in`.

### 4. Build du widget

```powershell
cd d:\02_Projets_Personnels\ai-agent-project\frontend-widget
npm run build
```

Résultat : `dist/ai-widget.js` (fichier unique, ~11 KB).

### 5. Lancer la démo

```powershell
cd d:\02_Projets_Personnels\ai-agent-project
npx serve . -p 3000
```

Ouvrir : <http://localhost:3000/demo/demo.html>

---

## Checklist de tests manuels

- [ ] **Backend sans clé** : Pas de `AZURE_SPEECH_KEY` → `GET /speech/token` retourne 503.
- [ ] **Backend avec clé** : Clé et région configurées → `GET /speech/token` retourne 200 avec `token`, `region`, `expires_in`.
- [ ] **Widget** : Le bouton micro 🎤 est visible à côté du champ de saisie.
- [ ] **Clic micro (config OK)** : Clic sur 🎤 → statut « Getting token... » puis « Listening... » → après avoir parlé, le texte reconnu apparaît dans l’input (pas d’envoi automatique).
- [ ] **Envoi manuel** : Après reconnaissance, cliquer « Send » → le message part comme en Phase 1/2.
- [ ] **Permission refusée** : Refuser l’accès au micro → message d’erreur lisible dans le statut (ex. « Microphone permission denied »).
- [ ] **Speech non configuré** : Backend sans clé → clic micro → statut du type « Speech not configured » ou erreur 503.
- [ ] **Réseau** : Couper le réseau ou arrêter le backend → clic micro → message d’erreur réseau ou échec token.
- [ ] **Build** : `npm run build` produit un seul fichier `dist/ai-widget.js`.

---

## Détails techniques

- **Token** : Obtenu via `POST https://<region>.api.cognitive.microsoft.com/sts/v1.0/issueToken` avec la clé Azure ; jamais exposée au frontend.
- **SDK Azure** : Chargé dynamiquement depuis le CDN (`https://aka.ms/csspeech/jsbrowserpackageraw`) au premier clic micro pour garder le bundle principal léger.
- **Reconnaissance** : Une seule prise (`recognizeOnceAsync`), langue `en-US`.
- **Texte reconnu** : Remplit uniquement le champ de saisie ; l’utilisateur envoie avec « Send » (pas d’envoi automatique en Phase 3).
