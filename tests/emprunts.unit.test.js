// TESTS UNITAIRES : on teste les règles des emprunts seules, sans base ni serveur
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dateRetourPrevue, estEnRetard, peutEmprunter } from '../src/utils/emprunts.js';

// « aujourd'hui » est fixé : le résultat des tests ne dépend pas de la date du jour
const AUJOURDHUI = new Date('2026-12-20');

test('retour prévu 14 jours après', () => {
  assert.equal(dateRetourPrevue('2026-12-01'), '2026-12-15');
});

test('retour prévu : passage au mois (et à l\'année) suivant', () => {
  assert.equal(dateRetourPrevue('2026-12-25'), '2027-01-08');
});

test('retour prévu : on peut choisir une autre durée', () => {
  assert.equal(dateRetourPrevue('2026-02-20', 10), '2026-03-02');
});

test('un emprunt rendu n\'est jamais en retard', () => {
  const emprunt = { dateRetourPrevue: '2026-12-01', dateRetour: '2026-12-10' };
  assert.equal(estEnRetard(emprunt, AUJOURDHUI), false);
});

test('un emprunt en cours dont la date prévue est passée est en retard', () => {
  const emprunt = { dateRetourPrevue: '2026-12-10', dateRetour: null };
  assert.equal(estEnRetard(emprunt, AUJOURDHUI), true);
});

test('un emprunt en cours dont la date prévue n\'est pas passée n\'est pas en retard', () => {
  const emprunt = { dateRetourPrevue: '2026-12-31', dateRetour: null };
  assert.equal(estEnRetard(emprunt, AUJOURDHUI), false);
});

test('le jour même de la date prévue, l\'emprunt n\'est pas encore en retard', () => {
  const emprunt = { dateRetourPrevue: '2026-12-20', dateRetour: null };
  assert.equal(estEnRetard(emprunt, AUJOURDHUI), false);
});

test('avec 2 emprunts en cours, on peut encore emprunter', () => {
  assert.equal(peutEmprunter(2), true);
});

test('avec 3 emprunts en cours, on ne peut plus emprunter', () => {
  assert.equal(peutEmprunter(3), false);
});
