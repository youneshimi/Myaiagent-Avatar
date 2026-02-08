# Phase 4 — TTS (lecture vocale Azure) — Récapitulatif

## Fichiers créés / modifiés

### Backend

- **Aucun changement.** Réutilisation de `GET /speech/token` ; le même token sert au STT et au TTS.

### Frontend

**Nouveaux fichiers :**
- `frontend-widget/src/voice/speechSdkLoader.ts` — Chargeur partagé du SDK Azure (CDN), utilisé par STT et TTS.
- `frontend-widget/src/voice/TextToSpeech.ts` — `speakWithToken(token, region, text)` : synthèse + lecture ; gestion d’erreurs (token, réseau, audio bloqué).

**Fichiers modifiés :**
- `frontend-widget/src/voice/SpeechToText.ts` — Utilise `speechSdkLoader` au lieu de charger le SDK en local.
- `frontend-widget/src/widget/AiAgentWidget.ts` :
  - Toggle « Voice on / Voice off » dans l’en-tête (défaut : on).
  - Après réception de `reply_text` : affichage du texte comme avant ; si voix activée, appel à `speakReply(reply_text)` (token + TTS).
  - Statut « Speaking... » pendant la lecture ; retour à « Ready to chat » ou message d’erreur.
  - `_voiceOn`, `_isSpeaking`, `toggleVoice()`, `updateVoiceToggle()`.

### Demo

- `demo/demo.html` — Note mise à jour pour décrire le toggle voix et la lecture des réponses.

---

## Flux TTS

1. L’utilisateur envoie un message ; le backend renvoie `reply_text`.
2. Le widget affiche la réponse dans le chat (inchangé).
3. Si `_voiceOn` est true :
   - Statut → « Speaking... ».
   - `GET /speech/token` (même endpoint que Phase 3).
   - Chargement du SDK Azure si besoin (même CDN que STT).
   - `speakWithToken(token, region, reply_text)` → synthèse + lecture.
   - En fin de lecture : statut → « Ready to chat » (ou message d’erreur).

---

## Commandes Windows pour exécuter / tester

```powershell
# Backend (inchangé)
cd d:\02_Projets_Personnels\ai-agent-project
docker compose up -d

# Widget
cd frontend-widget
npm run build

# Démo
cd ..
npx serve . -p 3000
# Ouvrir http://localhost:3000/demo/demo.html
```

---

## Checklist de tests manuels

- [ ] **Toggle voix** : « Voice on » par défaut ; clic → « Voice off », plus de lecture ; clic à nouveau → « Voice on ».
- [ ] **Réponse avec voix on** : Envoyer un message → réponse affichée + lecture audio (statut « Speaking... » puis « Ready to chat »).
- [ ] **Réponse avec voix off** : Désactiver la voix, envoyer un message → réponse affichée uniquement, pas de son.
- [ ] **Erreur token / 503** : Backend sans clé Azure → après envoi, statut du type « Speech not configured » ou erreur token.
- [ ] **Erreur audio** : Si le navigateur bloque l’audio, message d’erreur affiché dans le statut.
- [ ] **Build** : `npm run build` produit un seul fichier `dist/ai-widget.js` (~14 KB).

---

## Détails techniques

- **Token** : Un seul `GET /speech/token` pour STT et TTS (Azure Speech Services).
- **SDK** : Même script CDN que Phase 3 (`speechSdkLoader.ts`), partagé entre STT et TTS.
- **Pas d’avatar ni lip-sync** en Phase 4 : uniquement lecture audio.
- **Voix par défaut** : celle du SDK Azure (aucune voix forcée côté widget pour rester compatible).
