// Droits par rôle, côté application (confort d'utilisation : message clair au lieu d'un
// échec silencieux). La protection réelle est dans firestore.rules et storage.rules.
export type UserRole = "Administrateur" | "Agent" | "Client";

let roleCourant: UserRole | null = null;

export function definirRole(role: UserRole | null) {
  roleCourant = role;
}

export function peutEcrire(collection: string): boolean {
  if (collection === "appSettings") return roleCourant === "Administrateur";
  return roleCourant === "Administrateur" || roleCourant === "Agent";
}

export function peutSupprimer(): boolean {
  return roleCourant === "Administrateur";
}

let messagePrevu = false;
export function signalerRefus() {
  if (messagePrevu) return; // un seul message, même si plusieurs listes sont concernées
  messagePrevu = true;
  setTimeout(() => {
    alert("Action non autorisée avec votre rôle : rien n'a été enregistré.");
    messagePrevu = false;
  }, 0);
}
