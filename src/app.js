// L'APPLICATION EXPRESS : on assemble les briques (séparée de server.js pour pouvoir la tester)
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import livresRoutes from './routes/livres.js';
import auteursRoutes from './routes/auteurs.js';
import categoriesRoutes from './routes/categories.js';
import empruntsRoutes from './routes/emprunts.js';
import { routeInconnue, gestionErreurs } from './middlewares/erreurs.js';

const app = express();
app.use(helmet());                                         // en-têtes de sécurité HTTP
app.use(cors({ origin: 'http://localhost:5173' }));        // autoriser seulement notre front React
app.use(express.json({ limit: '100kb' }));                 // lire le JSON (taille limitée)
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 }));   // limiter les tentatives de connexion

app.get('/api/sante', (req, res) => res.json({ statut: 'ok' }));   // vérifier que l'API tourne
app.use('/api/auth', authRoutes);
app.use('/api/livres', livresRoutes);
app.use('/api/auteurs', auteursRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/emprunts', empruntsRoutes);

app.use(routeInconnue);
app.use(gestionErreurs);
export default app;
