import { Router } from 'express';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { auteurs } from '../db/schema.js';
import { validate } from '../middlewares/validate.js';
import { authentifier, autoriser } from '../middlewares/auth.js';

const router = Router();

// GET /api/auteurs  : chaque auteur avec ses livres (relation 1 → n)
router.get('/', (req, res) => res.json(db.query.auteurs.findMany({ with: { livres: true } }).sync()));

router.get('/:id', (req, res) => {
  const a = db.query.auteurs.findFirst({ where: eq(auteurs.id, Number(req.params.id)), with: { livres: true } }).sync();
  a ? res.json(a) : res.status(404).json({ erreur: 'Auteur introuvable' });
});

router.post('/', authentifier, autoriser('admin'),
  validate(z.object({ nom: z.string().min(1), pays: z.string().optional() })),
  (req, res) => res.status(201).json(db.insert(auteurs).values(req.body).returning().all()[0]));

export default router;
