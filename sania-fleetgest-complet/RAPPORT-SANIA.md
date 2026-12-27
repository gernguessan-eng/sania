# FleetGest SANIA — Rapport de corrections (version 4, pour Vercel)

## Le message « Connexion Firebase impossible »
**Origine :** `src/components/Login.tsx`. Ce texte s'affichait pour toute erreur non prévue (règles non publiées, base absente, méthode E-mail désactivée, clé refusée…), même sans panne d'Internet. La version précédente que je vous ai remise avait conservé ce défaut.

**Correction :** chaque cause a son message, avec le code et l'étape en échec (`src/erreursFirebase.ts`). L'attente est limitée à 20 secondes et la raison d'un échec au rechargement est affichée.

**Ce que je ne sais pas encore :** la cause exacte chez vous. Je n'ai accès ni à votre console Firebase ni à l'application ouverte. La nouvelle version l'affichera ; le tableau du guide (section 5) indique quoi faire.

## Anciennes références trouvées dans l'archive d'origine
| Référence | Emplacement | Traitement |
|---|---|---|
| `g4sfleetgest` | `src/firebase.ts`, `.firebaserc` | Remplacé par `saniafleetgest` |
| `ateliergest-prod`, « AtelierGest » | commentaires de `riseFirebase.ts` et `firebase.ts` (aucune connexion) | Commentaires corrigés |
| `riseappli-prod` | `src/riseFirebase.ts` | Conservé, configuration inchangée |
| « REHUEL » (données d'exemple) | `src/store/VehicleStore.tsx` | Listes vidées (ainsi que les autres listes d'exemple) |

Aucun fichier `.env` ni variable d'environnement Firebase. Deux connexions seulement : la principale (SANIA : comptes, Firestore, Storage) et RISE Presence.
`.firebaserc` ne désigne que `saniafleetgest`.

## Fichiers modifiés par rapport à l'archive d'origine
- `.firebaserc`, `src/firebase.ts`
- `src/authService.ts`, `src/components/Login.tsx`, `src/erreursFirebase.ts` (nouveau)
- `src/permissions.ts` (nouveau), `src/firestoreSync.ts`, `src/store/VehicleStore.tsx`, `src/store/DriverStore.tsx`
- `src/types/catalogue.ts`, `pneumatique.ts`, `sinistres.ts`, `immobilisations.ts`
- `src/risePresenceSync.ts`, `src/riseFirebase.ts` (commentaires)
- `firestore.rules`, `storage.rules`
- Ajouts : `.gitignore`, `tests/`, `.github/`, guide et rapport

Inchangés : `firebase.json`, le verrou de démonstration, les menus et les écrans des modules.

Hébergement : Vercel. La configuration `vercel.json` de l'archive d'origine est conservée ; les fichiers propres à Netlify ont été retirés.

## Résultats
- **Compilation** : `tsc --noEmit` sans erreur ; `vite build` réussi ; `firebase` 11.10.0.
- **Navigateur avec faux Firebase** : 37 opérations par rôle (Administrateur 37, Agent 24, Client 0), écrans ouverts sur base vide, messages d'erreur provoqués un à un, verrou de démo.
- **Règles** : collections et dossiers Storage cohérents avec le code ; règles inchangées depuis la version 2.

## Non vérifié
- La connexion réelle à `saniafleetgest`.
- L'exécution des règles dans l'émulateur officiel (test fourni, à lancer par GitHub Actions).
- **La structure et les règles de RISE Presence** : elles ne sont pas dans l'archive. Les champs habituels sont repris, avec le préfixe `sania-fleetgest-`, l'application « FleetGest SANIA » et `clientCode: SANIA`. Si `clientCode` est refusé, l'écriture est refaite sans lui. Pour confirmer, envoyez-moi les règles Firestore de `riseappli-prod` (copie depuis la console) et `presenceSchema.js`.
- L'envoi réel de documents (Storage non activé).
