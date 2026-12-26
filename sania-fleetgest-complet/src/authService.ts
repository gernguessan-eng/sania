import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "./firebase";
import { definirRole, type UserRole } from "./permissions";
import { signalPresenceConnected, signalPresenceDisconnected } from "./risePresenceSync";

const USERS_COLLECTION = "users";
// Liste des comptes autorisés, gérée UNIQUEMENT depuis la console Firebase.
// Identifiant du document = UID du compte ; champs : role (texte), actif (booléen), nom (facultatif).
const AUTORISATIONS_COLLECTION = "autorisations";

export type { UserRole };

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  displayName: string;
}

function estUnRole(role: unknown): role is UserRole {
  return role === "Administrateur" || role === "Agent" || role === "Client";
}

function erreur(code: string) {
  return Object.assign(new Error(code), { code });
}

// Renvoie null si le compte n'est pas autorisé.
async function lireProfil(user: User): Promise<UserProfile | null> {
  const autorisation = (await getDoc(doc(db, AUTORISATIONS_COLLECTION, user.uid))).data();
  const role = autorisation?.role;
  if (!autorisation || autorisation.actif !== true || !estUnRole(role)) {
    definirRole(null);
    return null;
  }
  definirRole(role);

  const ref = doc(db, USERS_COLLECTION, user.uid);
  const snap = await getDoc(ref);
  const data = snap.data();
  const profile: UserProfile = {
    uid: user.uid,
    email: user.email || "",
    role,
    displayName: String(autorisation.nom || data?.displayName || user.displayName || user.email || ""),
  };
  if (!snap.exists()) {
    await setDoc(ref, { ...profile, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  } else if (data?.role !== role || data?.displayName !== profile.displayName) {
    await setDoc(ref, { ...profile, updatedAt: serverTimestamp() }, { merge: true });
  }
  return profile;
}

// La connexion et l'observateur de session partagent la même lecture en cours.
const lecturesEnCours = new Map<string, Promise<UserProfile | null>>();
function chargerProfil(user: User): Promise<UserProfile | null> {
  let lecture = lecturesEnCours.get(user.uid);
  if (!lecture) {
    lecture = lireProfil(user).finally(() => lecturesEnCours.delete(user.uid));
    lecturesEnCours.set(user.uid, lecture);
  }
  return lecture;
}

// L'inscription crée le compte mais ne donne aucun accès : l'administrateur doit
// l'ajouter à la collection "autorisations".
export async function registerWithEmail(email: string, password: string, displayName: string): Promise<UserProfile> {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  try {
    await updateProfile(cred.user, { displayName });
  } finally {
    await signOut(auth);
  }
  throw erreur("sania/en-attente");
}

export async function loginWithEmail(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const profile = await chargerProfil(cred.user);
  if (!profile) {
    await signOut(auth);
    throw erreur("sania/non-autorise");
  }
  signalPresenceConnected(profile.uid, profile.displayName, profile.email, profile.role);
  return profile;
}

export function observeAuth(callback: (profile: UserProfile | null) => void) {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      definirRole(null);
      callback(null);
      return;
    }
    try {
      const profile = await chargerProfil(user);
      if (!profile) {
        await signOut(auth);
        callback(null);
        return;
      }
      callback(profile);
      // Re-signale la présence aussi pour une session restaurée au rechargement de page.
      signalPresenceConnected(profile.uid, profile.displayName, profile.email, profile.role);
    } catch (err) {
      console.error("[Accès] Vérification du compte impossible :", err);
      callback(null);
    }
  });
}

// Envoie un e-mail (via Firebase) contenant un lien pour réinitialiser le mot de passe.
// Ne révèle jamais si l'adresse existe ou non côté UI (voir Login.tsx).
export async function resetPassword(email: string) {
  await sendPasswordResetEmail(auth, email);
}

export async function logout(profile: UserProfile | null) {
  if (profile) signalPresenceDisconnected(profile.uid);
  return signOut(auth);
}
