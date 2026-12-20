// RÈGLES MÉTIER DES EMPRUNTS : fonctions pures (sans base ni serveur) → faciles à tester
export const DUREE_JOURS = 14;
export const MAX_EMPRUNTS = 3;

// Date → texte « AAAA-MM-JJ » (format stocké en base)
export function formaterDate(date = new Date()) {
  return new Date(date).toISOString().slice(0, 10);
}

// Date de retour prévue = date d'emprunt + 14 jours (gère les changements de mois / d'année)
export function dateRetourPrevue(dateEmprunt, jours = DUREE_JOURS) {
  const d = new Date(dateEmprunt);
  d.setUTCDate(d.getUTCDate() + jours);   // UTC : pas de décalage dû au fuseau horaire
  return formaterDate(d);
}

// En retard = pas encore rendu ET date de retour prévue dépassée
export function estEnRetard(emprunt, aujourdhui = new Date()) {
  if (emprunt.dateRetour) return false;   // un emprunt rendu n'est jamais en retard
  return emprunt.dateRetourPrevue < formaterDate(aujourdhui);   // comparaison de textes « AAAA-MM-JJ » = ordre chronologique
}

// Un lecteur peut emprunter tant qu'il a moins de 3 emprunts en cours
export function peutEmprunter(nbEnCours) {
  return nbEnCours < MAX_EMPRUNTS;
}
