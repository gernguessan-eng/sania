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

function erreur(code: string, infos: object = {}) {
  return Object.assign(new Error(code), { code, ...infos });
}

// Note l'étape en cours sur l'erreur, pour savoir exactement ce qui a échoué.
async function etape<T>(nom: string, action: Promise<T>): Promise<T> {
  try {
    return await action;
  } catch (err) {
    throw Object.assign(err as object, { etape: nom });
  }
}

async function lireProfil(user: User): Promise<UserProfile> {
  definirRole(null);
  const autorisation = (
    await etape("autorisation", getDoc(doc(db, AUTORISATIONS_COLLECTION, user.uid)))
  ).data();
  if (!autorisation) throw erreur("sania/aucune-autorisation", { uid: user.uid });
  if (autorisation.actif !== true) throw erreur("sania/compte-desactive");
  const role = autorisation.role;
  if (!estUnRole(role)) throw erreur("sania/role-invalide");
  definirRole(role);

  const ref = doc(db, USERS_COLLECTION, user.uid);
  const snap = await etape("lecture du profil", getDoc(ref));
  const data = snap.data();
  const profile: UserProfile = {
    uid: user.uid,
    email: user.email || "",
    role,
    displayName: String(autorisation.nom || data?.displayName || user.displayName || user.email || ""),
  };
  if (!snap.exists()) {
    await etape("création du profil", setDoc(ref, { ...profile, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  } else if (data?.role !== role || data?.displayName !== profile.displayName) {
    await etape("mise à jour du profil", setDoc(ref, { ...profile, updatedAt: serverTimestamp() }, { merge: true }));
  }
  return profile;
}

// Évite une attente sans fin si Firestore ne répond pas.
function avecDelai<T>(action: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const minuteur = setTimeout(() => reject(erreur("sania/delai-depasse")), 20000);
    action.then(resolve, reject).finally(() => clearTimeout(minuteur));
  });
}

// La connexion et l'observateur de session partagent la même lecture en cours.
const lecturesEnCours = new Map<string, Promise<UserProfile>>();
function chargerProfil(user: User): Promise<UserProfile> {
  let lecture = lecturesEnCours.get(user.uid);
  if (!lecture) {
    lecture = avecDelai(lireProfil(user)).finally(() => lecturesEnCours.delete(user.uid));
    lecturesEnCours.set(user.uid, lecture);
  }
  return lecture;
}

// Raison de l'échec d'une session restaurée, affichée par l'écran de connexion.
let problemeSession: unknown = null;
export function lireProblemeSession(): unknown {
  return problemeSession;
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
  problemeSession = null;
  const cred = await etape("identification", signInWithEmailAndPassword(auth, email, password));
  let profile: UserProfile;
  try {
    profile = await chargerProfil(cred.user);
  } catch (err) {
    await signOut(auth);
    throw err;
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
      problemeSession = null;
      callback(profile);
      // Re-signale la présence aussi pour une session restaurée au rechargement de page.
      signalPresenceConnected(profile.uid, profile.displayName, profile.email, profile.role);
    } catch (err) {
      console.error("[Accès] Vérification du compte impossible :", err);
      problemeSession = err;
      // Compte non autorisé : on ferme la session. Panne passagère : on la conserve.
      if (String((err as { code?: string }).code).startsWith("sania/") && (err as { code?: string }).code !== "sania/delai-depasse") {
        await signOut(auth);
      }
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
