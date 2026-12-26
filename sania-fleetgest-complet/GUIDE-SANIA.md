# FleetGest SANIA — Guide de mise en service

Suivez les étapes dans l'ordre. Rien n'a encore été déployé.

## 0. Ce qui a changé
- Données métier : projet Firebase `saniafleetgest` uniquement.
- Accès : seuls les comptes inscrits dans la collection `autorisations` entrent.
- Aucune donnée d'exemple : l'application démarre vide.
- RISE Presence conservé (`riseappli-prod`), avec le code client `SANIA`.
- Verrou de démonstration de 5 jours inchangé.

## 1. Configurer Firebase (console Firebase, projet saniafleetgest)
1. **Authentication** → Commencer → Méthode de connexion → activer **Adresse e-mail/Mot de passe**. La connexion anonyme n'est pas nécessaire ici.
2. **Firestore Database** : vérifiez que la base `(default)` existe en `europe-west9`. Sinon, créez-la en **mode production**.
3. **Firestore → Règles** : remplacez tout par le contenu de `firestore.rules`, puis **Publier**. À faire avant de créer le moindre compte.

## 2. Créer le premier administrateur
La console Firebase n'est pas soumise aux règles : c'est le seul endroit où l'on peut donner un accès.
1. **Authentication → Utilisateurs → Ajouter un utilisateur** : `gernguessan@gmail.com` et un mot de passe provisoire long.
2. Copiez l'**UID** affiché sur la ligne du compte.
3. **Firestore → Données → Commencer une collection** : identifiant `autorisations`.
4. Identifiant du document : **collez l'UID** (pas d'identifiant automatique).
5. Ajoutez les champs, avec exactement ces noms et ces types :

| Champ | Type | Valeur |
|---|---|---|
| `role` | string | `Administrateur` |
| `actif` | boolean | `true` |
| `nom` (facultatif) | string | `Germain` |

6. Enregistrez. Après la mise en ligne (étape 5), utilisez « Mot de passe oublié ? » pour choisir votre mot de passe.

## 3. Ajouter ou retirer des utilisateurs
- **Ajouter** : mêmes étapes, avec `role` = `Administrateur`, `Agent` ou `Client` (majuscule comprise).
- Créez toujours le compte vous-même. Si la console indique que l'adresse existe déjà alors que vous ne l'avez pas créée, **supprimez ce compte et recréez-le** avant de l'autoriser : quelqu'un d'autre a pu s'inscrire avec cette adresse.
- **Retirer un accès** : mettez `actif` à `false`.

| Droit | Administrateur | Agent | Client |
|---|---|---|---|
| Consulter | Oui | Oui | Oui |
| Ajouter, modifier, envoyer des documents | Oui | Oui | Non |
| Supprimer | Oui | Non | Non |
| Paramètres | Oui | Non | Non |

À savoir :
- Changer un événement du planning de « Mission » vers un autre type supprime la mission liée : réservé à l'Administrateur.
- Après un refus, certains écrans peuvent encore afficher leur message de réussite. C'est le message « Action non autorisée » qui fait foi.

## 4. Nouveau dépôt GitHub
Le plus simple est **GitHub Desktop** :
1. File → New repository : `sania-fleetgest`.
2. Copiez dans ce dossier **tout** le contenu du ZIP, y compris les éléments commençant par un point (`.github`, `.gitignore`, `.firebaserc`). Sur Mac : Cmd+Maj+. pour les afficher.
3. Commit, puis **Publish repository** en cochant **Keep this code private**.

N'utilisez pas le dépôt de FleetGest original.

**Vérification automatique :** sur GitHub, onglet **Actions** → « Vérification SANIA ». Une coche verte signifie que l'application compile et que les règles respectent le tableau des rôles. En cas de croix rouge, ne mettez pas en ligne : envoyez-moi le message d'erreur.
Ce test tourne avec les minutes GitHub incluses dans votre compte.

## 5. Hébergement Vercel
**Avant de cliquer :** l'offre gratuite Hobby de Vercel est réservée à un usage personnel ou non commercial. Une présentation à un client relève en principe de l'offre **Pro, payante** (environ 20 $ par utilisateur et par mois, à vérifier sur vercel.com/pricing). La décision vous revient.
1. **Add New → Project** → importez `sania-fleetgest` (nouveau projet, pas celui de FleetGest).
2. Framework : **Vite** · Build : `npm run build` · Output : `dist` · aucune variable d'environnement.
3. **Deploy**, puis notez l'adresse obtenue.
4. Firebase → **Authentication → Paramètres → Domaines autorisés** → ajoutez ce domaine (sans `https://`).

## 6. Storage (photos et documents)
Sans forfait Blaze, tout fonctionne sauf l'envoi de photos et documents, qui échoue (parfois après une longue attente).

Pour l'activer, **uniquement quand vous le déciderez** :
1. Passez le projet au forfait **Blaze** (carte bancaire requise, facturation à l'usage). Créez une alerte de budget : elle prévient mais **ne bloque pas** les dépenses.
2. **Storage → Commencer** : bucket par défaut `saniafleetgest.firebasestorage.app`. À Paris (`europe-west9`), il n'y a pas d'offre « toujours gratuite ».
3. **Storage → Règles** : collez `storage.rules`, puis **Publier**. Acceptez l'autorisation demandée pour que Storage lise Firestore.

Aucune modification du code n'est nécessaire.

*(En ligne de commande, pour les règles Firestore seules : `firebase deploy --only firestore:rules`. Un `firebase deploy` complet échoue tant que Storage n'est pas activé.)*

## 7. Procédure de test
Créez trois comptes de test : un par rôle.

**Accès**
- [ ] « Inscription » avec une adresse inconnue : message d'attente, aucun accès.
- [ ] Connexion avec ce compte : « Ce compte n'est pas autorisé ».
- [ ] Administrateur : connexion réussie, application vide.

**Modules** (Administrateur : ajouter, modifier, recharger la page, supprimer)
- [ ] Véhicules (dont import Excel)
- [ ] Entretiens (fiche véhicule)
- [ ] Dépenses (dont import) et Carburant
- [ ] Chauffeurs, Missions, Planning
- [ ] Pneumatiques
- [ ] Sinistres et Immobilisations (le statut du véhicule suit)
- [ ] Catalogue et Comparatif
- [ ] Contacts
- [ ] Trajets, Graphiques, Réforme
- [ ] Tableau de bord : les chiffres reprennent vos saisies
- [ ] Paramètres : modifier les prix du carburant

**Rôles**
- [ ] Agent : ajoute et modifie ; suppression et paramètres refusés.
- [ ] Client : consulte ; tout changement refusé. Après rechargement, rien n'a changé.

**Indépendance**
- [ ] Les données apparaissent dans Firestore `saniafleetgest`.
- [ ] Rien de nouveau dans `g4sfleetgest`.

**RISE Presence**
- [ ] À la connexion, la personne apparaît avec « FleetGest SANIA » et `clientCode: SANIA`, puis passe « Déconnecté » à la sortie.
- [ ] Si elle n'apparaît pas dans votre supervision alors que le document existe dans `riseappli-prod → presence`, la supervision filtre sans doute sur « FleetGest » : à ajuster de son côté.

**Verrou de démonstration**
Il compte 5 jours par navigateur et par adresse. Déverrouillage inchangé : `gernguessan@outlook.com` (différent de votre compte administrateur en `@gmail.com`).
- [ ] F12 → Application → Local Storage → mettez `0` dans `parc_auto_demo_start_…`, supprimez la clé `parc_auto_demo_unlocked_until_…` si elle existe, rechargez : écran « Démo expirée ».
- [ ] Saisissez l'adresse autorisée : accès prolongé de 5 jours.

Ce verrou est une limite de présentation, pas une protection : la sécurité des données vient des autorisations. Il sera retiré après validation définitive de SANIA.
