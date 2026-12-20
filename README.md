# 📚 Biblio API v2 — catégories et emprunts

API REST Node.js + Express + **ORM Drizzle** + SQLite, avec validation (Zod), authentification JWT, rôles, sécurité et tests.

La v2 ajoute :
- les **catégories** de livres (Roman, Jeunesse, Poésie…) et le filtre des livres par catégorie ;
- les **emprunts** : un utilisateur connecté emprunte un livre pour 14 jours, le rend, et l'admin voit les emprunts en retard.

## Démarrer
```bash
npm install
cp .env.example .env        # (Windows : copy .env.example .env) puis mettre une valeur pour JWT_SECRET
npm run db:push             # crée les tables à partir du schéma (src/db/schema.js)
npm run seed                # remplit la base
npm run dev                 # lance l'API → http://localhost:3000/api/livres
```
Autres commandes : `npm test` (tests automatiques) · `npm run db:studio` (voir la base dans le navigateur).

> Si la base date de la v1, supprimer `biblio.db` puis relancer `npm run db:push` et `npm run seed`.

Comptes de test : `admin@biblio.fr / admin123` (admin) et `lecteur@biblio.fr / lecteur123` (lecteur).

Données de départ (`npm run seed`) : 3 auteurs, 3 catégories, 5 livres (chacun dans une catégorie), 2 utilisateurs, 2 emprunts (1 en cours pour le lecteur, 1 en retard pour l'admin).

## Les routes

| Méthode | Route | Accès | Rôle |
|---|---|---|---|
| GET | /api/sante | public | vérifier que l'API tourne |
| POST | /api/auth/inscription · /api/auth/connexion | public (20 essais / 15 min) | créer un compte · obtenir un token |
| GET | /api/livres?recherche=&categorie=&page=&limite= | public | liste paginée, filtres par titre et par catégorie |
| GET | /api/livres/:id | public | un livre |
| POST · PUT | /api/livres · /api/livres/:id | connecté | créer · modifier un livre |
| DELETE | /api/livres/:id | admin | supprimer un livre |
| GET | /api/auteurs · /api/auteurs/:id | public | auteurs avec leurs livres |
| POST | /api/auteurs | admin | créer un auteur |
| GET | /api/categories | public | catégories avec leurs livres |
| POST | /api/categories | admin | créer une catégorie `{ nom }` |
| POST | /api/emprunts | connecté | emprunter un livre `{ livreId }` |
| GET | /api/emprunts/moi | connecté | mes emprunts (en cours et rendus) avec le livre |
| PATCH | /api/emprunts/:id/retour | connecté (propriétaire ou admin) | rendre un livre |
| GET | /api/emprunts?enRetard=true | admin | tous les emprunts, ou seulement ceux en retard |

### Règles des emprunts
- Les dates sont calculées par le serveur : retour prévu **14 jours** après l'emprunt.
- Un livre ne peut être emprunté que par **une personne à la fois**.
- Un lecteur a **3 emprunts en cours maximum**.
- Un emprunt est **en retard** s'il n'est pas rendu et que la date de retour prévue est passée.

Ces règles sont dans `src/utils/emprunts.js` (`dateRetourPrevue`, `estEnRetard`, `peutEmprunter`).

### Codes de réponse
| Code | Quand |
|---|---|
| 400 | body invalide (validation Zod) |
| 401 | pas de token ou token invalide |
| 403 | rôle insuffisant, ou emprunt d'un autre utilisateur |
| 404 | livre, emprunt ou route introuvable |
| 409 | nom de catégorie déjà pris, livre déjà emprunté, 3 emprunts en cours, livre déjà rendu |

## Tests automatiques
```bash
npm test
```
La base est remise à zéro automatiquement avant les tests (script `pretest`). 22 tests :
- `tests/api.test.js` : livres et authentification ;
- `tests/emprunts.api.test.js` : catégories et emprunts, avec supertest ;
- `tests/emprunts.unit.test.js` : les règles de `src/utils/emprunts.js`, sans base ni serveur.

## Tester avec Postman
1. Importer `postman/biblio-v2.postman_collection.json` et l'environnement `postman/biblio-local.postman_environment.json`.
2. Choisir l'environnement **Biblio local**.
3. `npm run seed` puis `npm run dev`.
4. Lancer la collection **Biblio v2** avec le Collection Runner.

La collection a 3 dossiers (Catégories, Emprunts, Cas d'erreur). Les requêtes de connexion enregistrent le token automatiquement. Résultat du Runner : [`postman/runner.png`](postman/runner.png).

## Schéma de la base
Schéma et réponses aux questions de conception : [`docs/reponses.md`](docs/reponses.md).

![Schéma](docs/schema.png)

## Organisation du code
```
src/
  db/schema.js        ← les tables (auteurs, livres, catégories, utilisateurs, emprunts) et leurs relations
  db/index.js         ← la connexion à la base
  db/seed.js          ← les données de départ
  routes/             ← une route par ressource (auth, livres, auteurs, categories, emprunts)
  middlewares/        ← validation, authentification, gestion des erreurs
  utils/emprunts.js   ← règles des emprunts (14 jours, retard, limite de 3)
  app.js              ← assemblage de l'application (sécurité, routes)
  server.js           ← démarrage du serveur
tests/                ← tests automatiques (npm test)
postman/              ← collection, environnement et capture du Runner
docs/                 ← schéma de la base et réponses aux questions
```
