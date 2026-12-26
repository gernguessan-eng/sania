import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { riseDb, riseAuthReady } from "./riseFirebase";

// Noms alignés sur src/config/presenceSchema.js du tableau de bord RISE Presence
const PRESENCE_COLLECTION = "presence";
const USERS_COLLECTION = "users";
const STATUT_CONNECTE = "Connecté";
const STATUT_DECONNECTE = "Déconnecté";

// Code du client : distingue les utilisateurs SANIA de ceux des autres clients suivis.
const CLIENT_CODE = "SANIA";
const APPLICATION = "FleetGest SANIA";

// Identifiant unique et stable, basé sur l'identifiant Firebase du compte (deux personnes
// portant le même nom ne sont plus confondues).
function stableUid(authUid: string): string {
  return `sania-fleetgest-${authUid}`;
}

// À appeler lors d'une connexion réussie (création de compte ou connexion) dans FleetGest.
// N'interrompt jamais le flux de connexion de FleetGest en cas d'échec (erreur journalisée
// uniquement) : le signalement de présence est une fonctionnalité annexe, pas critique.
export async function signalPresenceConnected(authUid: string, identifier: string, email: string, fonction: string) {
  try {
    await riseAuthReady;
    const uid = stableUid(authUid);
    const userRef = doc(riseDb, USERS_COLLECTION, uid);
    const existingUser = await getDoc(userRef);
    await Promise.all([
      setDoc(
        doc(riseDb, PRESENCE_COLLECTION, uid),
        {
          uid,
          displayName: identifier,
          email: email || "",
          role: fonction || "",
          application: APPLICATION,
          clientCode: CLIENT_CODE,
          statut: STATUT_CONNECTE,
          connexion: serverTimestamp(),
          deconnexion: null,
        },
        { merge: true }
      ),
      setDoc(
        userRef,
        {
          uid,
          displayName: identifier,
          email: email || "",
          role: fonction || "",
          clientCode: CLIENT_CODE,
          updatedAt: serverTimestamp(),
          ...(existingUser.exists() ? {} : { createdAt: serverTimestamp() }),
        },
        { merge: true }
      ),
    ]);
  } catch (err) {
    console.error("[RISE Presence] Échec du signalement de connexion :", err);
  }
}

// À appeler lors de la déconnexion dans FleetGest.
export async function signalPresenceDisconnected(authUid: string) {
  try {
    await riseAuthReady;
    const uid = stableUid(authUid);
    await setDoc(
      doc(riseDb, PRESENCE_COLLECTION, uid),
      { statut: STATUT_DECONNECTE, deconnexion: serverTimestamp(), clientCode: CLIENT_CODE },
      { merge: true }
    );
  } catch (err) {
    console.error("[RISE Presence] Échec du signalement de déconnexion :", err);
  }
}
