// VALIDATION : on vérifie les données reçues AVANT de toucher à la base (avec Zod)
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ erreur: 'Données invalides', details: result.error.issues.map(i => `${i.path.join('.')} : ${i.message}`) });
  }
  req.body = result.data;
  next();
};
