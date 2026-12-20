// GESTION CENTRALISÉE DES ERREURS : une seule place pour répondre proprement
export function routeInconnue(req, res) {
  res.status(404).json({ erreur: `Route introuvable : ${req.method} ${req.originalUrl}` });
}
export function gestionErreurs(err, req, res, next) {
  console.error(err);
  if (String(err.message).includes('UNIQUE constraint')) return res.status(409).json({ erreur: 'Cette valeur existe déjà' });
  if (String(err.message).includes('FOREIGN KEY')) return res.status(400).json({ erreur: 'Référence inexistante (ex. auteurId)' });
  res.status(500).json({ erreur: 'Erreur interne du serveur' });  // ne jamais renvoyer la pile d'erreur au client
}
