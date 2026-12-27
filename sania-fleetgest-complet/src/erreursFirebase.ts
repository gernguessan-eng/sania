// Traduit les erreurs de connexion en messages précis. Le code technique est toujours
// affiché et journalisé (F12 → Console) pour permettre le diagnostic.
export function messageErreur(error: unknown): string {
  const e = error as { code?: string; etape?: string; uid?: string; message?: string };
  const code = String(e?.code || "inconnu");

  switch (code) {
    case "sania/en-attente":
      return "Compte créé. L'administrateur doit l'autoriser avant votre première connexion.";
    case "sania/aucune-autorisation":
      return `Ce compte n'est pas encore autorisé. Transmettez cet identifiant à l'administrateur : ${e.uid}`;
    case "sania/compte-desactive":
      return "Ce compte est désactivé (dans « autorisations », « actif » doit être le booléen true).";
    case "sania/role-invalide":
      return "Rôle non reconnu (dans « autorisations », « role » doit être Administrateur, Agent ou Client).";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "E-mail ou mot de passe incorrect.";
    case "auth/invalid-email":
      return "Adresse e-mail non valide.";
    case "auth/email-already-in-use":
      return "Cette adresse e-mail est déjà utilisée.";
    case "auth/weak-password":
      return "Le mot de passe est trop faible.";
    case "auth/user-disabled":
      return "Ce compte a été désactivé.";
    case "auth/too-many-requests":
      return "Trop de tentatives. Patientez quelques minutes puis réessayez.";
  }

  console.error("[Connexion] Échec", { code, etape: e?.etape, detail: e?.message });

  let message = "La connexion a échoué pour une raison inattendue.";
  if (code === "auth/operation-not-allowed")
    message = "La méthode E-mail/Mot de passe n'est pas activée dans Firebase Authentication.";
  else if (code === "auth/configuration-not-found")
    message = "Firebase Authentication n'est pas encore activé sur le projet SANIA.";
  else if (code.includes("api-key") || code.includes("requests-from-referer"))
    message = "La clé Firebase de l'application est refusée (clé erronée ou limitée à d'autres adresses).";
  else if (code === "auth/network-request-failed")
    message = "Firebase est injoignable. Vérifiez la connexion Internet.";
  else if (code === "permission-denied")
    message = "Firestore refuse l'accès. Les règles de sécurité SANIA sont-elles publiées ?";
  else if (code === "not-found" || code === "failed-precondition")
    message = "Base Firestore introuvable. Vérifiez que la base « (default) » existe sur le projet SANIA.";
  else if (code === "unavailable" || code === "sania/delai-depasse")
    message = "Firestore ne répond pas. Vérifiez la connexion Internet et l'existence de la base.";

  return `${message} (code : ${code}${e?.etape ? `, étape : ${e.etape}` : ""})`;
}
