import { Router } from 'express';
import { z } from 'zod';
import { eq, like, and } from 'drizzle-orm';
import { db } from '../db/index.js';
import { livres } from '../db/schema.js';
import { validate } from '../middlewares/validate.js';
import { authentifier, autoriser } from '../middlewares/auth.js';

const router = Router();
const LivreSchema = z.object({
  titre: z.string().min(1, 'titre obligatoire'),
  annee: z.number().int().min(0).max(2100).optional(),
  auteurId: z.number().int().positive(),
  categorieId: z.number().int().positive().optional(),                  // un livre peut avoir une catégorie
});

// GET /api/livres?recherche=petit&categorie=2&page=1&limite=10  (public)
router.get('/', (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limite = Math.min(50, Number(req.query.limite) || 10);          // pagination : jamais tout d'un coup
  const resultat = db.query.livres.findMany({
    where: and(                                                         // and() ignore les filtres « undefined »
      req.query.recherche ? like(livres.titre, `%${req.query.recherche}%`) : undefined,     // requête paramétrée : pas d'injection SQL
      req.query.categorie ? eq(livres.categorieId, Number(req.query.categorie)) : undefined, // filtre par catégorie
    ),
    with: { auteur: true, categorie: true },                            // jointures : le livre + son auteur + sa catégorie
    limit: limite, offset: (page - 1) * limite,
  }).sync();
  res.json({ page, limite, donnees: resultat });
});

// GET /api/livres/:id  (public)
router.get('/:id', (req, res) => {
  const livre = db.query.livres.findFirst({ where: eq(livres.id, Number(req.params.id)), with: { auteur: true } }).sync();
  livre ? res.json(livre) : res.status(404).json({ erreur: 'Livre introuvable' });
});

// POST /api/livres  (connecté)
router.post('/', authentifier, validate(LivreSchema), (req, res) => {
  const [livre] = db.insert(livres).values(req.body).returning().all();
  res.status(201).json(livre);
});

// PUT /api/livres/:id  (connecté)
router.put('/:id', authentifier, validate(LivreSchema.partial()), (req, res) => {
  const [livre] = db.update(livres).set(req.body).where(eq(livres.id, Number(req.params.id))).returning().all();
  livre ? res.json(livre) : res.status(404).json({ erreur: 'Livre introuvable' });
});

// DELETE /api/livres/:id  (admin seulement)
router.delete('/:id', authentifier, autoriser('admin'), (req, res) => {
  const supprimes = db.delete(livres).where(eq(livres.id, Number(req.params.id))).returning().all();
  supprimes.length ? res.status(204).end() : res.status(404).json({ erreur: 'Livre introuvable' });
});

export default router;
