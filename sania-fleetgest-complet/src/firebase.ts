import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { getStorage } from "firebase/storage";

// Projet Firebase propre à SANIA (indépendant des autres versions de FleetGest).
// Ces valeurs identifient le projet, elles ne sont pas secrètes : la protection des
// données repose sur firestore.rules, storage.rules et la collection "autorisations".
const firebaseConfig = {
  apiKey: "AIzaSyDkGhwcLwRZUYy9YtBi_IL7ANiSi9NP9t8",
  authDomain: "saniafleetgest.firebaseapp.com",
  projectId: "saniafleetgest",
  storageBucket: "saniafleetgest.firebasestorage.app",
  messagingSenderId: "135571722321",
  appId: "1:135571722321:web:96f4f81d9dcf2617a8a870",
};

export const firebaseApp = initializeApp(firebaseConfig);
export const db = getFirestore(firebaseApp);
export const auth = getAuth(firebaseApp);

// Firebase Storage — photos et documents (carte grise, permis…) : seule l'URL est conservée
// dans Firestore, jamais l'image en base64 (limite de 1 Mo par document).
export const storage = getStorage(firebaseApp);

// Contrairement à AtelierGest, FleetGest a un vrai écran de connexion (voir authService.ts /
// Login.tsx) : pas de connexion anonyme technique ici. `authReady` se résout dès qu'un
// utilisateur réellement connecté est détecté — utile pour firestoreSync.ts, qui n'est de
// toute façon monté qu'une fois l'utilisateur authentifié (voir App.tsx).
export const authReady: Promise<void> = new Promise((resolve) => {
  const unsubscribe = onAuthStateChanged(auth, (user) => {
    if (user) {
      unsubscribe();
      resolve();
    }
  });
});
