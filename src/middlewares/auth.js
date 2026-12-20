// AUTHENTIFICATION (qui es-tu ?) et AUTORISATION (as-tu le droit ?)
import jwt from 'jsonwebtoken';

export function authentifier(req, res, next) {
  const entete = req.headers.authorization || '';          // "Bearer <token>"
  const token = entete.startsWith('Bearer ') ? entete.slice(7) : null;
  if (!token) return res.status(401).json({ erreur: 'Connexion requise' });
  try {
    req.utilisateur = jwt.verify(token, process.env.JWT_SECRET);   // { id, email, role }
    next();
  } catch {
    res.status(401).json({ erreur: 'Token invalide ou expiré' });
  }
}

export const autoriser = (...roles) => (req, res, next) =>
  roles.includes(req.utilisateur.role) ? next() : res.status(403).json({ erreur: 'Accès interdit' });
