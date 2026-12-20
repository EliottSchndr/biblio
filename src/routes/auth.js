import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { utilisateurs } from '../db/schema.js';
import { validate } from '../middlewares/validate.js';

const router = Router();
const Identifiants = z.object({ email: z.string().email(), motDePasse: z.string().min(6) });

// POST /api/auth/inscription
router.post('/inscription', validate(Identifiants), (req, res) => {
  const hash = bcrypt.hashSync(req.body.motDePasse, 10);
  const [u] = db.insert(utilisateurs).values({ email: req.body.email, motDePasse: hash }).returning({ id: utilisateurs.id, email: utilisateurs.email, role: utilisateurs.role }).all();
  res.status(201).json(u);
});

// POST /api/auth/connexion → renvoie un JWT valable 1 h
router.post('/connexion', validate(Identifiants), (req, res) => {
  const u = db.select().from(utilisateurs).where(eq(utilisateurs.email, req.body.email)).get();
  if (!u || !bcrypt.compareSync(req.body.motDePasse, u.motDePasse)) {
    return res.status(401).json({ erreur: 'Email ou mot de passe incorrect' });   // message volontairement vague
  }
  const token = jwt.sign({ id: u.id, email: u.email, role: u.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ token });
});

export default router;
