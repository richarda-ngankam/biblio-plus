# Biblio+

Application Vue 3 de bibliothèque municipale, basée sur la maquette HTML fournie. Le catalogue, les favoris, l’authentification et les réservations utilisent Supabase.

## Démarrage

```sh
npm install
Copy-Item .env.example .env.local
```

Dans `.env.local`, remplacez les valeurs par l’URL du projet Supabase et sa clé publique `anon`/publishable. Cette clé peut être utilisée côté navigateur avec la RLS activée; ne mettez jamais une clé `service_role` dans les variables `VITE_*`.

Dans le tableau de bord Supabase, ouvrez **SQL Editor**, exécutez le contenu de [`bd.sql`](./bd.sql), puis lancez le projet :

```sh
npm run dev
```

Le SQL crée le schéma, les politiques RLS, le profil automatique à l’inscription et la fonction RPC `reserve_book`. Il ajoute aussi un petit catalogue de démonstration; les comptes lecteurs sont créés via le formulaire d’inscription de l’application.

### Activer le tableau de bord administrateur

Dans **SQL Editor**, exécutez également [`admin-dashboard.sql`](./admin-dashboard.sql). Cette migration active la génération automatique des identifiants des nouveaux livres et ajoute la fonction sécurisée de gestion des prêts.

Pour promouvoir un compte existant, connectez-vous d’abord sur `/connexion`, puis exécutez dans Supabase :

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'adresse@exemple.fr');
```

Déconnectez-vous puis reconnectez-vous. Ouvrez ensuite `/admin` : les administrateurs sont redirigés vers le tableau de bord, les lecteurs vers leur compte et les utilisateurs non connectés vers la connexion. Le tableau de bord permet de créer, modifier et supprimer des livres, de gérer les réservations et les retours, et de consulter les comptes lecteurs. Les opérations sensibles restent protégées par les rôles et les politiques Supabase; ne donnez jamais le rôle admin à un compte public.

Si le schéma est déjà installé et que l’inscription renvoie « Database error saving new user », exécutez uniquement [`fix-signup-trigger.sql`](./fix-signup-trigger.sql) dans le SQL Editor Supabase pour mettre à jour le trigger qui crée le profil.

## Formulaire de contact

L’envoi du formulaire utilise une fonction Supabase Edge et l’API Resend. Après avoir lié le projet Supabase avec la CLI, configurez les secrets et déployez la fonction :

```sh
npx supabase login
npx supabase link --project-ref VOTRE_PROJECT_REF
npx supabase secrets set RESEND_API_KEY=re_... CONTACT_EMAIL=adresse-de-la-bibliotheque@exemple.fr CONTACT_FROM="Biblio+ <contact@votre-domaine.fr>"
npx supabase functions deploy contact
```

Créez une clé API Resend et vérifiez le domaine utilisé dans `CONTACT_FROM` dans Resend. `CONTACT_EMAIL` est l’adresse qui reçoit les messages. Ces valeurs restent côté serveur : ne les ajoutez jamais à `.env.local` avec un préfixe `VITE_`.

## Scripts

- `npm run build` : build de production
- `npm run lint` : ESLint
- `npm run test:unit` : tests unitaires

Les événements sont encore des exemples locaux : le schéma SQL fourni ne contient pas de table d’événements. Les couvertures de livres sont représentées par des vignettes typographiques, comme dans la maquette.
