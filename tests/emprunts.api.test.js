// TESTS DE L'API (catégories + emprunts) : on interroge l'application avec supertest
// La base est remise à zéro par « npm run seed » (lancé automatiquement avant npm test)
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';

let tokenLecteur, tokenAdmin, livreLibreId, empruntId;

const connexion = async (email, motDePasse) =>
  (await request(app).post('/api/auth/connexion').send({ email, motDePasse })).body.token;

before(async () => {
  tokenLecteur = await connexion('lecteur@biblio.fr', 'lecteur123');
  tokenAdmin = await connexion('admin@biblio.fr', 'admin123');

  // on cherche un livre qui n'a pas d'emprunt en cours
  const tous = await request(app).get('/api/emprunts').set('Authorization', `Bearer ${tokenAdmin}`);
  const empruntes = tous.body.filter((e) => !e.dateRetour).map((e) => e.livreId);
  const livres = await request(app).get('/api/livres?limite=50');
  livreLibreId = livres.body.donnees.find((l) => !empruntes.includes(l.id)).id;
});

test('GET /api/categories → 200 et une liste avec les livres', async () => {
  const rep = await request(app).get('/api/categories');
  assert.equal(rep.status, 200);
  assert.ok(Array.isArray(rep.body));
  assert.ok(rep.body.length > 0);
  assert.ok(Array.isArray(rep.body[0].livres));
});

test('POST /api/categories en lecteur → 403', async () => {
  const rep = await request(app).post('/api/categories')
    .set('Authorization', `Bearer ${tokenLecteur}`).send({ nom: 'Histoire' });
  assert.equal(rep.status, 403);
});

test('POST /api/emprunts sans token → 401', async () => {
  const rep = await request(app).post('/api/emprunts').send({ livreId: livreLibreId });
  assert.equal(rep.status, 401);
});

test('POST /api/emprunts avec un livre inconnu → 404', async () => {
  const rep = await request(app).post('/api/emprunts')
    .set('Authorization', `Bearer ${tokenLecteur}`).send({ livreId: 99999 });
  assert.equal(rep.status, 404);
});

test('emprunter un livre libre → 201 avec les dates calculées', async () => {
  const rep = await request(app).post('/api/emprunts')
    .set('Authorization', `Bearer ${tokenLecteur}`).send({ livreId: livreLibreId });
  assert.equal(rep.status, 201);
  assert.ok(rep.body.dateEmprunt);
  assert.ok(rep.body.dateRetourPrevue);
  assert.equal(rep.body.dateRetour, null);
  empruntId = rep.body.id;
});

test('emprunter le même livre une 2e fois → 409', async () => {
  const rep = await request(app).post('/api/emprunts')
    .set('Authorization', `Bearer ${tokenAdmin}`).send({ livreId: livreLibreId });
  assert.equal(rep.status, 409);
});

test('rendre le livre → 200 et dateRetour remplie', async () => {
  const rep = await request(app).patch(`/api/emprunts/${empruntId}/retour`)
    .set('Authorization', `Bearer ${tokenLecteur}`);
  assert.equal(rep.status, 200);
  assert.ok(rep.body.dateRetour);
});

test('rendre le livre une 2e fois → 409', async () => {
  const rep = await request(app).patch(`/api/emprunts/${empruntId}/retour`)
    .set('Authorization', `Bearer ${tokenLecteur}`);
  assert.equal(rep.status, 409);
});

test('un lecteur ne peut pas rendre l\'emprunt de quelqu\'un d\'autre → 403', async () => {
  const tous = await request(app).get('/api/emprunts').set('Authorization', `Bearer ${tokenAdmin}`);
  const empruntAdmin = tous.body.find((e) => e.utilisateur.email === 'admin@biblio.fr' && !e.dateRetour);
  const rep = await request(app).patch(`/api/emprunts/${empruntAdmin.id}/retour`)
    .set('Authorization', `Bearer ${tokenLecteur}`);
  assert.equal(rep.status, 403);
});
