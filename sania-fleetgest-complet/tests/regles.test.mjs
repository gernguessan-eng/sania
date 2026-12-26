// Vérifie firestore.rules et storage.rules dans l'émulateur Firebase (projet fictif
// "demo-sania" : aucun projet réel n'est lu ni modifié).
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from "firebase/firestore";
import { deleteObject, getMetadata, ref, uploadBytes } from "firebase/storage";

const METIER = [
  "parc_auto_vehicles", "parc_auto_maintenance", "parc_auto_expenses", "parc_auto_contacts",
  "parc_auto_drivers", "parc_auto_missions", "parc_auto_planning", "parc_auto_pneus",
  "parc_auto_sinistres", "parc_auto_immobilisations",
  "parc_auto_catalogue_pieces", "parc_auto_catalogue_comparatif",
];
const COMPTES = {
  admin: { role: "Administrateur", actif: true },
  agent: { role: "Agent", actif: true },
  client: { role: "Client", actif: true },
  inactif: { role: "Administrateur", actif: false },
};
const image = new Uint8Array([1, 2, 3]);
const png = { contentType: "image/png" };
let env;
const db = (uid) => env.authenticatedContext(uid).firestore();
const st = (uid) => env.authenticatedContext(uid).storage();

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-sania",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
    storage: { rules: readFileSync("storage.rules", "utf8") },
  });
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    for (const [uid, fiche] of Object.entries(COMPTES)) {
      await setDoc(doc(ctx.firestore(), "autorisations", uid), fiche);
    }
  });
});
after(async () => { await env.cleanup(); });

test("visiteur, compte inconnu et compte désactivé : aucun accès", async () => {
  const visiteur = env.unauthenticatedContext().firestore();
  for (const base of [visiteur, db("inconnu"), db("inactif")]) {
    await assertFails(getDocs(collection(base, "parc_auto_vehicles")));
    await assertFails(setDoc(doc(base, "parc_auto_vehicles", "x"), { id: "x" }));
  }
});

test("personne ne peut se donner un rôle", async () => {
  for (const uid of ["inconnu", "agent", "admin"]) {
    await assertFails(setDoc(doc(db(uid), "autorisations", uid), { role: "Administrateur", actif: true }));
  }
  await assertFails(setDoc(doc(db("agent"), "users", "agent"), { uid: "agent", role: "Administrateur" }));
  await assertSucceeds(setDoc(doc(db("agent"), "users", "agent"), { uid: "agent", role: "Agent" }));
  await assertSucceeds(getDoc(doc(db("agent"), "autorisations", "agent")));
});

test("droits par rôle sur chaque collection métier", async () => {
  for (const nom of METIER) {
    for (const uid of ["admin", "agent"]) {
      await assertSucceeds(setDoc(doc(db(uid), nom, uid), { id: uid }));
      await assertSucceeds(setDoc(doc(db(uid), nom, uid), { id: uid, modifie: true }));
    }
    await assertSucceeds(getDocs(collection(db("client"), nom)));
    await assertFails(setDoc(doc(db("client"), nom, "c"), { id: "c" }));
    await assertFails(deleteDoc(doc(db("client"), nom, "admin")));
    await assertFails(deleteDoc(doc(db("agent"), nom, "agent")));
    await assertSucceeds(deleteDoc(doc(db("admin"), nom, "agent")));
  }
});

test("paramètres réservés à l'administrateur, autres collections refusées", async () => {
  await assertSucceeds(setDoc(doc(db("admin"), "appSettings", "general"), { id: "general" }));
  await assertSucceeds(getDocs(collection(db("client"), "appSettings")));
  await assertFails(setDoc(doc(db("agent"), "appSettings", "general"), { id: "general" }));
  await assertFails(setDoc(doc(db("admin"), "autre", "x"), { id: "x" }));
});

test("documents et photos", async () => {
  for (const dossier of ["vehicles", "drivers"]) {
    const chemin = `${dossier}/1/photo.png`;
    await assertSucceeds(uploadBytes(ref(st("agent"), chemin), image, png));
    await assertSucceeds(getMetadata(ref(st("client"), chemin)));
    await assertFails(uploadBytes(ref(st("client"), `${dossier}/1/c.png`), image, png));
    await assertFails(uploadBytes(ref(st("agent"), `${dossier}/1/a.txt`), image, { contentType: "text/plain" }));
    await assertFails(getMetadata(ref(st("inconnu"), chemin)));
    await assertFails(deleteObject(ref(st("agent"), chemin)));
    await assertSucceeds(deleteObject(ref(st("admin"), chemin)));
  }
});
