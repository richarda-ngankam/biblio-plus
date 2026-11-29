# Biblio+

Application de bibliothèque municipale développée avec Vue 3. Le projet est **100 % frontend** : le catalogue, les comptes de démonstration, les favoris, les réservations, les prêts, l’administration et les messages du formulaire de contact sont simulés dans le navigateur. Aucun backend ni service Supabase n’est nécessaire.

## Démarrage

Prérequis : Node.js 22.18+ (ou 24.12+) et npm.

```sh
npm install
npm run dev
```

Le catalogue initial est chargé depuis [`public/data/books.json`](./public/data/books.json), puis copié dans le stockage du navigateur. Les changements réalisés par l’interface d’administration sont enregistrés dans `localStorage` via la couche `src/services/storage.js` et restent propres à ce navigateur.

## Comptes de démonstration

| Rôle | Adresse | Mot de passe |
| --- | --- | --- |
| Lecteur | `lecteur@biblio.test` | `demo1234` |
| Administrateur | `admin@biblio.test` | `demo1234` |

L’inscription crée également un compte lecteur local. Le mot de passe est transformé avec SHA-256 avant son stockage. **Cette authentification est une simulation de démonstration, pas une mesure de sécurité réelle** : les données résident dans le navigateur et peuvent être lues ou modifiées par son propriétaire. N’utilisez pas de véritables mots de passe ni de données personnelles sensibles.

## Fonctionnalités simulées

- Recherche, filtres, tris et pagination du catalogue ; fiche livre, favoris et réservation.
- Réservations avec ticket local, annulation, validation du retrait, prêts de 21 jours, retours et historique lecteur.
- Espace d’administration pour les livres, les prêts, les statistiques et la réinitialisation des données de démonstration.
- Formulaire de contact validé dont les messages restent dans le navigateur ; **aucun courriel n’est envoyé**.
- Événements d’exemple conservés dans le code source.

Le service de données applique une latence simulée de 150 ms. Les interactions et les données ne sont **ni partagées entre appareils, ni synchronisées entre navigateurs, ni transmises à une bibliothèque**. La suppression des données du site dans le navigateur efface ces modifications. Une version multi-utilisateur et un véritable envoi des messages nécessiteraient une future API sécurisée.

## Tests et qualité

```sh
npm run lint
npm run test:unit -- --run
npm run build
```

## Piste d’évolution

Les anciens scripts et fichiers d’infrastructure Supabase sont archivés dans [`docs/v2-supabase/`](./docs/v2-supabase/). Ils ne sont pas utilisés par l’application actuelle.
