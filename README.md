# themoviedb-discovery-app

Application web de découverte de films qui s'appuie sur l'API de [The Movie Database (TMDB)](https://www.themoviedb.org/). Elle affiche les films populaires en France et permet de consulter leur fiche détaillée.

## Fonctionnalités

- Liste des films populaires, avec pagination et paramètres de langue et de région.
- Fiche détaillée pour chaque film.
- Page « Tableau de bord » des films (`/dashboard`), accessible depuis la navigation : 12 widgets regroupés en trois sections (Catalogue, Films remarquables, Genres), alimentés pour l'instant par des données de démonstration.
- Pages « À propos » et « Page introuvable ».
- Thème clair ou sombre, conservé dans le navigateur.
- API Express intermédiaire pour appeler TMDB sans exposer le jeton dans le navigateur.

Les paramètres par défaut sont la langue `fr-FR`, la région `FR` et la première page.

## Prérequis

- Node.js 24 (version indiquée dans `.nvmrc`).
- npm.
- Un jeton d'accès à l'API TMDB. Vous pouvez en obtenir un depuis les paramètres de votre compte TMDB, dans la section API.

## Installation et démarrage

1. Installez les dépendances :

   ```sh
   npm install
   ```

2. Créez un fichier `.env` à la racine du projet et ajoutez votre jeton d'accès :

   ```dotenv
   TMDB_ACCESS_TOKEN=votre_jeton_d_acces_tmdb
   ```

   Gardez ce jeton privé et ne le publiez pas dans le dépôt.

3. Démarrez le serveur et l'application :

   ```sh
   npm run dev
   ```

4. Ouvrez [http://localhost:5173](http://localhost:5173).

Le serveur Express écoute sur le port `3000`. Vite sert l'interface sur le port `5173` et transmet les requêtes `/api` au serveur Express.

## Base de données SQLite

Initialisez le schéma SQLite avec son chemin par défaut (`data/database.sqlite`) :

```sh
node src/back-end/backend-cli.ts
```

Pour choisir un autre fichier SQLite :

```sh
node src/back-end/backend-cli.ts --path ./data/custom-movies.sqlite
```

La commande crée les dossiers manquants, le fichier SQLite et les tables applicatives. Pour choisir une autre base :

```sh
node src/back-end/backend-cli.ts --path ./data/custom-movies.sqlite
```

### Importer et nettoyer les genres

Le fichier CSV doit avoir exactement les colonnes `id` et `name` (la casse et leur ordre sont libres). Les genres sont insérés ou actualisés par identifiant ; l’import complet est transactionnel :

```sh
node src/back-end/backend-cli.ts add-genres ./data/genres.csv
node src/back-end/backend-cli.ts --path ./data/custom-movies.sqlite add-genres ./data/genres.csv
```

Le dépôt contient un exemple dans [`data/genres.csv`](./data/genres.csv). Pour supprimer seulement les genres qui ne sont associés à aucun film :

```sh
node src/back-end/backend-cli.ts clean-genres
node src/back-end/backend-cli.ts --path ./data/custom-movies.sqlite clean-genres
```

Les commandes affichent le nombre de genres importés ou supprimés et le chemin de la base utilisée. Les genres liés à un film sont conservés.

### Importer et nettoyer les pays

Importez ou actualisez les pays depuis un CSV avec exactement les colonnes `code` et `name` :

```sh
node src/back-end/backend-cli.ts add-countries ./data/countries.csv
node src/back-end/backend-cli.ts --path ./data/custom-movies.sqlite add-countries ./data/countries.csv
```

Supprimez uniquement les pays qui ne sont associés à aucun film :

```sh
node src/back-end/backend-cli.ts clean-countries
node src/back-end/backend-cli.ts --path ./data/custom-movies.sqlite clean-countries
```

Un fichier CSV d'exemple est disponible dans [data/countries.csv](./data/countries.csv).

### Importer et mettre à jour les films

La commande `add-movies` insère ou actualise des films depuis un CSV au format de [`data/movies.csv`](./data/movies.csv) :

```sh
node src/back-end/backend-cli.ts add-movies ./data/movies.csv
node src/back-end/backend-cli.ts --path ./data/custom-movies.sqlite add-movies ./data/movies.csv
```

Le CSV contient exactement les colonnes `id`, `title`, `original_title`, `original_language`, `overview`, `release_date`, `popularity`, `vote_average`, `vote_count`, `poster_path`, `backdrop_path`, `runtime`, `budget`, `revenue`, `genres` et `production_countries`. La casse et l'ordre des colonnes sont libres.

- `genres` est une liste JSON d'identifiants TMDB, par exemple `[28,12]`. Les genres doivent déjà exister dans la base : importez-les d'abord avec `add-genres`.
- `production_countries` est une liste JSON d'objets `{"iso_3166_1":"FR","name":"France"}`. Les pays sont créés ou actualisés.
- Une valeur vide reste inconnue (`NULL`). Une durée, un budget ou des recettes à `0` sont considérés comme inconnus.
- `release_date` est vide ou au format `AAAA-MM-JJ`. L'année de sortie est calculée à partir de cette date.

Le CSV est validé avant l'ouverture de la base. L'import est transactionnel : un film déjà présent est actualisé (description, genres, pays et date d'observation) sans doublon ni impact sur les autres films. En cas d'erreur, rien n'est enregistré.

## API locale

| Méthode | Route                 | Description                                                       |
| ------- | --------------------- | ----------------------------------------------------------------- |
| `GET`   | `/api/health`         | Vérifie que le serveur répond.                                    |
| `GET`   | `/api/movies/popular` | Renvoie les films populaires.                                     |
| `GET`   | `/api/movies/:id`     | Renvoie les détails du film correspondant à son identifiant TMDB. |

Les routes des films acceptent les paramètres `language`, `page` et `region`. Exemple :

```text
/api/movies/popular?language=fr-FR&page=1&region=FR
```

## Storybook

[Storybook](https://storybook.js.org/) permet de visualiser les composants du front-end, en particulier les futurs widgets du tableau de bord et leurs différents états, sans lancer l'API ni l'application complète.

Lancez Storybook en mode développement :

```sh
npm run storybook
```

Ouvrez ensuite [http://localhost:6006](http://localhost:6006). Le bouton « Thème » de la barre d'outils bascule entre les thèmes clair et sombre de l'application.

Pour générer une version statique dans `storybook-static/` (ignoré par Git) :

```sh
npm run build-storybook
```

### Écrire une story

Les stories sont placées à côté du composant, dans un fichier `*.stories.tsx` sous `src/front-end/`. Chaque export décrit un état du composant. Exemple avec la page du tableau de bord :

```tsx
import type { Meta, StoryObj } from '@storybook/react-vite';
import DashboardPage from './DashboardPage';

const meta = {
  title: 'Pages/DashboardPage',
  component: DashboardPage,
} satisfies Meta<typeof DashboardPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithoutWidgets: Story = {};
```

Pour un widget, ajoutez un export par état à visualiser (chargement, erreur, données vides, données disponibles…) en renseignant ses `args`. Les styles globaux (`global.css`, `app.css`) sont chargés automatiquement par `.storybook/preview.tsx`. Les fichiers `*.stories.tsx` sont exclus de la couverture des tests.

### Page du tableau de bord

`DashboardWidgets` (`src/front-end/components/DashboardWidgets/`) dispose les 12 widgets dans une grille responsive, en trois sections :

- **Catalogue** : Films en base, Durée moyenne, Note moyenne, Pays le plus représenté ;
- **Films remarquables** : Film le mieux noté, Film le plus populaire, Film le plus rentable, Film le moins rentable ;
- **Genres** : Genres représentés, Genre dominant, Meilleure note, Meilleure note pondérée.

Il reçoit un `status` commun (`loading`, `error` ou `ready`), transmis à tous les widgets, et un objet `stats` (`DashboardStats`) contenant chaque indicateur déjà calculé ; une valeur `null` affiche le message d'absence de données du widget concerné. Aucune API ne fournit encore ces indicateurs : la page `/dashboard` affiche les valeurs de `dashboard-demo-stats.ts`, signalées par un bandeau « Données de démonstration ». Storybook présente la grille complète (nominal, sans données, chargement, erreur) sous « Dashboard / Tous les widgets ».

### Widgets du tableau de bord

Les widgets sont dans `src/front-end/components/widgets/`. Ils s'appuient sur `StatWidget`, qui affiche un libellé, une valeur et son unité, et gère les états communs :

| Propriété      | Type                              | Description                                                            |
| -------------- | --------------------------------- | ---------------------------------------------------------------------- |
| `status`       | `'loading' \| 'error' \| 'ready'` | État des données.                                                      |
| `value`        | `string \| null`                  | Valeur déjà formatée ; `null` signifie qu'aucune valeur n'est connue.  |
| `unit`         | `string`                          | Unité affichée après la valeur (`films`, `min`…).                      |
| `detail`       | `string`                          | Ligne secondaire facultative sous la valeur (par exemple un effectif). |
| `textValue`    | `boolean`                         | Affiche la valeur comme un texte (un nom) plutôt qu'un grand nombre.   |
| `emptyMessage` | `string`                          | Message affiché quand les données sont prêtes mais sans valeur.        |
| `errorMessage` | `string`                          | Message d'erreur (par défaut « Impossible de charger les données. »).  |

`MoviesCountWidget` (« Films en base ») reçoit `status`, `count` (nombre de films, `null` si inconnu) et un `errorMessage` facultatif. Le nombre est formaté en français ; `0` est une valeur valide, distincte d'un nombre inconnu. Ses états (nominal, un film, base vide, nombre inconnu, chargement, erreur) sont visibles dans Storybook sous « Widgets / Films en base ».

`AverageRuntimeWidget` (« Durée moyenne ») reçoit `status`, `averageRuntime` (durée moyenne en minutes, déjà calculée sur les seules durées valides, ou `null` si aucune durée n'est connue) et un `errorMessage` facultatif. La valeur est arrondie à la minute et suivie de l'unité `min` ; une valeur absente, nulle ou négative affiche « Aucune durée connue » au lieu de 0. Storybook présente les états nominal (107 min), sans données, chargement, erreur et affichage étroit (mobile) sous « Widgets / Durée moyenne ».

`AverageRatingWidget` (« Note moyenne ») reçoit `status`, `averageRating` et un `errorMessage` facultatif. `averageRating` est la **moyenne simple** (non pondérée) des notes, entre 0 et 10, calculée en amont sur l'ensemble du catalogue : le composant ne calcule rien, en particulier pas une moyenne sur une seule page de films. La valeur est affichée au format français avec deux décimales et l'échelle `/ 10` (par exemple « 6,78 / 10 »). `0` est une note valide (« 0,00 / 10 »), distincte d'une absence de note (`null`), qui affiche « Aucune note disponible ». Storybook présente les états nominal, note nulle, sans notes, chargement et erreur sous « Widgets / Note moyenne ».

`TopCountryWidget` (« Pays le plus représenté ») reçoit `status`, `countryName` (nom du pays fourni, `null` si aucun pays de production n'est connu), `movieCount` (nombre de films de ce pays, déjà calculé en amont) et un `errorMessage` facultatif. Le composant ne recompte pas les coproductions : il affiche l'effectif fourni, au format français avec l'unité `film` ou `films`. Les noms longs passent à la ligne pour rester lisibles. Storybook présente le cas nominal (United States of America, 725 films), un nom long, aucun pays connu, chargement et erreur sous « Widgets / Pays le plus représenté ».

`GenresCountWidget` (« Genres représentés ») reçoit `status`, `genreCount` et un `errorMessage` facultatif. `genreCount` est le nombre de genres **distincts** du catalogue, calculé en amont : le composant ne compte pas les associations film-genre. Il affiche « Genres représentés », « Diversité du catalogue » et l'effectif avec l'unité `genre` ou `genres`. `0` est une valeur valide (« 0 genre »), distincte d'un effectif inconnu (`null`), qui affiche « Nombre de genres inconnu ». Storybook présente le cas nominal (19 genres), zéro genre, effectif inconnu, chargement, erreur et un affichage étroit (mobile) sous « Widgets / Genres représentés ».

`DominantGenreWidget` (« Genre dominant ») reçoit `status`, `genreName` (genre le plus présent, `null` si aucun genre n'est connu), `movieCount` (nombre de films de ce genre, calculé en amont) et un `errorMessage` facultatif. Le composant ne recompte pas les films multigenres : il affiche l'effectif fourni, au format français avec l'unité `film` ou `films` (formatage partagé avec « Pays le plus représenté » dans `movie-count.ts`). Les noms longs passent à la ligne. Storybook présente le cas nominal (Drame, 322 films), un nom long, aucun genre connu, chargement et erreur sous « Widgets / Genre dominant ».

`BestRatedGenreWidget` (« Meilleure note ») reçoit `status`, `genreName` (genre ayant la meilleure note moyenne, `null` si aucun genre n'est noté), `averageRating` et un `errorMessage` facultatif. `averageRating` est explicitement une **moyenne simple** des notes valides du genre, distincte de la note pondérée (DASHBOARD-24), calculée en amont. Elle est affichée avec deux décimales et l'échelle `/ 10` (par exemple « 7,41 / 10 »). Un genre sans note valide affiche « Aucune note valide », jamais 0. Le formatage des notes sur 10 est partagé avec « Note moyenne » dans `rating.ts`. Storybook présente le cas nominal (Animation, 7,41 / 10), un genre sans note, un nom long, chargement et erreur sous « Widgets / Meilleure note par genre ».

#### Règle de la note pondérée

Le widget « Meilleure note pondérée » utilise une moyenne bayésienne (méthode du classement IMDb), choix validé pour le projet le 29/11/2026 :

- **Formule** : note pondérée = (v / (v + m)) × R + (m / (v + m)) × C
  - R : note moyenne simple du genre ;
  - v : nombre total de votes des films du genre ;
  - C : note moyenne de l'ensemble du catalogue ;
  - m : nombre minimal de votes, fixé à **1 000**.
- **Éligibilité** : seuls les genres ayant au moins une note valide sont classés.
- Le calcul et le classement sont faits en amont ; le widget affiche la valeur fournie sans appliquer de pondération.

`WeightedRatedGenreWidget` (« Meilleure note pondérée ») reçoit `status`, `genreName` (genre ayant la meilleure note pondérée, `null` si aucun genre n'est éligible), `weightedRating` et un `errorMessage` facultatif. La note est affichée avec deux décimales et l'échelle `/ 10` (par exemple « 7,68 / 10 ») ; une note inconnue affiche « Note pondérée inconnue », jamais 0. Storybook présente le cas nominal (Animation, 7,68 / 10), une note pondérée inconnue, aucun genre éligible, chargement et erreur sous « Widgets / Meilleure note pondérée par genre ».

#### Cartes de film

Les cartes qui mettent un film en avant s'appuient sur `MovieHighlightWidget`. Il partage avec `StatWidget` le cadre commun `WidgetFrame` (libellé, chargement, erreur, absence de données) et affiche l'affiche, le titre, l'année et un indicateur :

| Propriété              | Type                                           | Description                                                            |
| ---------------------- | ---------------------------------------------- | ---------------------------------------------------------------------- |
| `movie`                | `{ title, releaseYear?, posterPath? } \| null` | Film mis en avant ; `null` quand aucun film n'est éligible.            |
| `metric`               | `string \| null`                               | Indicateur déjà formaté ; `null` quand il est inconnu.                 |
| `metricUnit`           | `string`                                       | Unité ou échelle de l'indicateur (par exemple `/ 10`).                 |
| `metricLabel`          | `string`                                       | Nom de l'indicateur, lu par les lecteurs d'écran (par exemple `Note`). |
| `unknownMetricMessage` | `string`                                       | Message affiché à la place d'un indicateur inconnu.                    |

L'affiche est chargée depuis `https://image.tmdb.org/t/p/w185{posterPath}`. Une affiche absente ou qui ne se charge pas est remplacée par un bloc « Affiche indisponible » accessible. Une année inconnue affiche « Année inconnue » et les titres longs passent à la ligne.

`TopRatedMovieWidget` (« Film le mieux noté ») reçoit `status`, `movie` (`{ title, releaseYear, posterPath, rating }`, déjà sélectionné en amont, ou `null` si aucun film n'est noté) et un `errorMessage` facultatif. La note est affichée avec une décimale et l'échelle `/ 10` (par exemple « 9,1 / 10 ») ; une note absente ou hors de 0 à 10 affiche « Note inconnue ». Storybook présente le cas nominal, une affiche absente (avec un titre long et une année inconnue), aucun film noté, chargement et erreur sous « Widgets / Film le mieux noté ».

`MostPopularMovieWidget` (« Film le plus populaire ») reçoit `status`, `movie` (`{ title, releaseYear, posterPath, popularity }`, déjà sélectionné en amont, ou `null` si aucun film n'est disponible) et un `errorMessage` facultatif. `popularity` est l'indice de popularité TMDB : il est affiché avec deux décimales et le libellé « popularité » (par exemple « 1 036,49 popularité »), sans échelle `/ 10` ni mention de votes, pour ne pas le confondre avec une note ou un nombre de votes. Une valeur absente ou négative affiche « Popularité inconnue ». Storybook présente le cas nominal, une affiche absente (avec un titre long), une popularité inconnue, chargement et erreur sous « Widgets / Film le plus populaire ».

#### Règle du retour sur investissement (ROI)

Les widgets « Film le plus rentable » et « Film le moins rentable » utilisent la même règle, définie dans `src/front-end/components/widgets/roi.ts` (choix validé pour le projet le 29/11/2026) :

- **Formule** : ROI = (recettes − budget) / budget × 100, exprimé en pourcentage.
- **Éligibilité** : seuls les films dont le budget **et** les recettes sont connus et strictement positifs sont classés. Un montant absent ou égal à 0 est inconnu, comme dans la base SQLite.
- Le ROI est calculé et les films sont classés en amont ; les widgets affichent seulement la valeur fournie, avec deux décimales, son signe et l'unité `% ROI`. `0` est un ROI valide ; une valeur absente affiche « ROI inconnu ».

`MostProfitableMovieWidget` (« Film le plus rentable ») reçoit `status`, `movie` (`{ title, releaseYear, posterPath, roi }`, ou `null` si aucun film n'est éligible) et un `errorMessage` facultatif. Il ne calcule ni ne classe les films. Storybook présente le cas nominal (69 667,36 % ROI), une affiche absente, aucun film éligible, chargement et erreur sous « Widgets / Film le plus rentable ».

`LeastProfitableMovieWidget` (« Film le moins rentable ») reçoit les mêmes propriétés : `status`, `movie` (`{ title, releaseYear, posterPath, roi }`, ou `null` si aucun film n'est éligible) et un `errorMessage` facultatif. Il applique la même règle de ROI et conserve le signe négatif (par exemple « -100,00 % ROI » pour une perte totale). Un ROI nul est valide (« 0,00 % ROI », jamais « -0,00 ») et reste distinct d'un ROI inconnu. Storybook présente un ROI de -100 %, un ROI nul, un ROI inconnu, une affiche absente, chargement et erreur sous « Widgets / Film le moins rentable ».

## Vérifications

```sh
npm test          # Lance les tests avec la couverture
npm run test:verbose
npm run lint      # Vérifie le code
npm run fmt:check # Vérifie le formatage
```

La configuration de couverture des tests exige 100 % pour les instructions, branches, fonctions et lignes.
