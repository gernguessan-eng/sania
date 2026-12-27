```typescript
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDkGhwcLwRZUYy9YtBi_IL7ANiSi9NP9t8",
  authDomain: "saniafleetgest.firebaseapp.com",
  projectId: "saniafleetgest",
  storageBucket: "saniafleetgest.firebasestorage.app",
  messagingSenderId: "135571722321",
  appId: "1:135571722321:web:96f4f81d9dcf2617a8",
};

export const firebaseApp = initializeApp(firebaseConfig);
export const db = getFirestore(firebaseApp);
export const auth = getAuth(firebaseApp);
export const storage = getStorage(firebaseApp);

export const authReady: Promise<void> = new Promise((resolve) => {
  const unsubscribe = onAuthStateChanged(auth, (user) => {
    if (user) {
      unsubscribe();
      resolve();
    }
  });
});
```
