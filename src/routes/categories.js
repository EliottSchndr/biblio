import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/index.js';
import { categories } from '../db/schema.js';
import { validate } from '../middlewares/validate.js';
import { authentifier, autoriser } from '../middlewares/auth.js';

const router = Router();

// Schéma Zod : ce que le body DOIT contenir
const CategorieSchema = z.object({
  nom: z.string({ error: 'obligatoire' })
        .trim()
        .min(2, 'au moins 2 caractères'),
});

// GET /api/categories  (public) : chaque catégorie avec ses livres
router.get('/', (req, res) => {
  const resultat = db.query.categories.findMany({ with: { livres: true } }).sync();
  res.json(resultat);
});

// POST /api/categories  (admin) : créer une catégorie { nom }
router.post('/', authentifier, autoriser('admin'), validate(CategorieSchema), (req, res) => {
  const [categorie] = db.insert(categories).values(req.body).returning().all();
  res.status(201).json(categorie);
});

export default router;
