// SEED : remplir la base avec des données de départ (npm run seed)
import bcrypt from 'bcryptjs';
import { sql } from 'drizzle-orm';
import { db } from './index.js';
import { auteurs, livres, utilisateurs, emprunts, categories } from './schema.js';
import { dateRetourPrevue } from '../utils/emprunts.js';

// Ordre important : on supprime d'abord ce qui RÉFÉRENCE les autres tables (emprunts → livres → catégories/auteurs)
db.delete(emprunts).run(); db.delete(livres).run(); db.delete(categories).run(); db.delete(auteurs).run(); db.delete(utilisateurs).run();
db.run(sql`DELETE FROM sqlite_sequence`);   // les id recommencent à 1

const [hugo, camus, sx] = db.insert(auteurs).values([
  { nom: 'Hugo', pays: 'France' }, { nom: 'Camus', pays: 'France' }, { nom: 'Saint-Exupéry', pays: 'France' },
]).returning().all();

// Les catégories AVANT les livres, car les livres utilisent leur id
const [roman, jeunesse, poesie] = db.insert(categories).values([
  { nom: 'Roman' }, { nom: 'Jeunesse' }, { nom: 'Poésie' },
]).returning().all();

const lesLivres = db.insert(livres).values([
  { titre: 'Les Misérables', annee: 1862, auteurId: hugo.id, categorieId: roman.id },
  { titre: 'Notre-Dame de Paris', annee: 1831, auteurId: hugo.id, categorieId: roman.id },
  { titre: "L'Étranger", annee: 1942, auteurId: camus.id, categorieId: roman.id },
  { titre: 'Le Petit Prince', annee: 1943, auteurId: sx.id, categorieId: jeunesse.id },
  { titre: 'Les Contemplations', annee: 1856, auteurId: hugo.id, categorieId: poesie.id },   // sera emprunté EN RETARD
]).returning().all();

const [admin, lecteur] = db.insert(utilisateurs).values([
  { email: 'admin@biblio.fr', motDePasse: bcrypt.hashSync('admin123', 10), role: 'admin' },
  { email: 'lecteur@biblio.fr', motDePasse: bcrypt.hashSync('lecteur123', 10), role: 'lecteur' },
]).returning().all();

// Un emprunt EN RETARD (emprunté il y a 30 jours, retour prévu il y a 16 jours, pas rendu)
// → sert à tester GET /api/emprunts?enRetard=true
const ilYa = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
db.insert(emprunts).values({
  livreId: lesLivres[4].id, utilisateurId: admin.id,
  dateEmprunt: ilYa(30), dateRetourPrevue: ilYa(16),
}).run();

// Un emprunt EN COURS pour le lecteur (emprunté il y a 3 jours, pas encore rendu)
db.insert(emprunts).values({
  livreId: lesLivres[3].id, utilisateurId: lecteur.id,
  dateEmprunt: ilYa(3), dateRetourPrevue: dateRetourPrevue(ilYa(3)),
}).run();

console.log('✅ Base remplie : 3 auteurs, 3 catégories, 5 livres, 2 utilisateurs, 2 emprunts (1 en cours pour le lecteur, 1 en retard)');
