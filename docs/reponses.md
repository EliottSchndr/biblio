# Partie 1 — Conception du schéma

Schéma complet : [`schema.png`](schema.png) (source : [`schema.dbml`](schema.dbml), à ouvrir sur dbdiagram.io).

## Tables

| Table | Colonnes | Clés |
|---|---|---|
| **auteurs** | id (integer), nom (text, unique), pays (text) | 🔑 id |
| **categories** | id (integer), nom (text, unique) | 🔑 id |
| **livres** | id (integer), titre (text), annee (integer), auteur_id (integer), categorie_id (integer) | 🔑 id · 🔗 auteur_id → auteurs · 🔗 categorie_id → categories |
| **utilisateurs** | id (integer), email (text, unique), mot_de_passe (text, hash), role (text : lecteur \| admin) | 🔑 id |
| **emprunts** | id (integer), livre_id (integer), utilisateur_id (integer), date_emprunt (text), date_retour_prevue (text), date_retour (text, peut être vide) | 🔑 id · 🔗 livre_id → livres · 🔗 utilisateur_id → utilisateurs |

Relations :
- 1 auteur → n livres
- 1 catégorie → n livres
- 1 livre → n emprunts
- 1 utilisateur → n emprunts

## 1.2 Dans quelle table met-on la clé étrangère vers les catégories ?

Dans la table **livres** (colonne `categorie_id`).

Un livre appartient à **une seule** catégorie, alors qu'une catégorie contient **plusieurs** livres. La clé étrangère se met toujours du côté « n » de la relation : chaque ligne de `livres` contient une seule valeur, l'id de sa catégorie.

L'inverse ne marche pas : pour mettre la clé dans `categories`, il faudrait y stocker une **liste** d'id de livres dans une seule colonne. Une colonne ne contient qu'une valeur, donc il faudrait soit une colonne par livre (impossible, le nombre change), soit une liste dans un texte (on ne peut plus faire de jointure, ni vérifier que les id existent).

## 1.3 Pourquoi une table `emprunts` à part, et pas une colonne `emprunte_par` dans `livres` ?

- **L'historique** : avec une colonne `emprunte_par`, on ne connaît que l'emprunteur actuel. Quand le livre est rendu, on efface la valeur et on perd l'information. Avec une table, chaque emprunt est une ligne qu'on garde : on sait qui a emprunté quel livre, quand, et quand il l'a rendu.
- **Les dates** : un emprunt a ses propres informations (date d'emprunt, date de retour prévue, date de retour réelle). Elles décrivent l'emprunt, pas le livre, donc elles n'ont pas leur place dans `livres`.
- **Les règles métier** : on peut compter facilement les emprunts en cours d'un lecteur (limite de 3), trouver les emprunts en retard, ou faire des statistiques (livres les plus empruntés).

## 1.4 Quelle est la relation entre utilisateurs et livres à travers la table emprunts ?

C'est une relation **plusieurs-à-plusieurs (n ↔ n)** :
- un utilisateur peut emprunter plusieurs livres (au fil du temps) ;
- un livre peut être emprunté par plusieurs utilisateurs (pas en même temps, mais l'un après l'autre).

On ne peut pas représenter une relation n ↔ n directement avec une seule clé étrangère. On passe donc par une **table d'association** (aussi appelée table de jointure ou table pivot) : `emprunts`, qui contient les deux clés étrangères `livre_id` et `utilisateur_id`. La relation n ↔ n est découpée en deux relations 1 → n :
- utilisateurs 1 → n emprunts
- livres 1 → n emprunts

Ici, la table d'association contient aussi ses propres données (les dates).
