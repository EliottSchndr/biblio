// TESTS AUTOMATIQUES (npm test) : on vérifie que l'API se comporte comme prévu
import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';

test('GET /api/livres renvoie une liste paginée avec les auteurs', async () => {
  const rep = await request(app).get('/api/livres');
  assert.equal(rep.status, 200);
  assert.ok(rep.body.donnees.length > 0);
  assert.ok(rep.body.donnees[0].auteur.nom);
});

test('POST /api/livres sans token → 401', async () => {
  const rep = await request(app).post('/api/livres').send({ titre: 'X', auteurId: 1 });
  assert.equal(rep.status, 401);
});

test('connexion puis création d\'un livre ; titre vide → 400', async () => {
  const { body } = await request(app).post('/api/auth/connexion').send({ email: 'lecteur@biblio.fr', motDePasse: 'lecteur123' });
  const auteurs = await request(app).get('/api/auteurs');
  const ok = await request(app).post('/api/livres').set('Authorization', `Bearer ${body.token}`).send({ titre: 'Germinal', annee: 1885, auteurId: auteurs.body[0].id });
  assert.equal(ok.status, 201);
  const ko = await request(app).post('/api/livres').set('Authorization', `Bearer ${body.token}`).send({ titre: '', auteurId: 1 });
  assert.equal(ko.status, 400);
});

test('un lecteur ne peut pas supprimer (403)', async () => {
  const { body } = await request(app).post('/api/auth/connexion').send({ email: 'lecteur@biblio.fr', motDePasse: 'lecteur123' });
  const rep = await request(app).delete('/api/livres/1').set('Authorization', `Bearer ${body.token}`);
  assert.equal(rep.status, 403);
});
