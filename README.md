# BLUB.EXE — aquarium sportif

Blub.exe est une application personnelle de suivi sportif qui mélange les panneaux vitrés et reflets lumineux de l’ère Windows Aero avec un aquarium numérique optimiste. Blub, le petit poisson mascotte, accompagne tes séances et tes progrès.

## Fonctionnalités

- Tableau de bord avec séances, volume, activité de la semaine et meilleurs repères.
- Entraînement rapide : exercices, séries, répétitions, charges, RPE, notes et brouillon sauvegardé automatiquement.
- Historique consultable, modifiable et supprimable.
- Bibliothèque d’exercices avec recherche, filtres et édition.
- Graphiques de progression par exercice ou toutes séances confondues.
- Mode local sans compte, via le stockage du navigateur.
- Connexion Supabase par lien e-mail, stockage synchronisé, politiques RLS et publication GitHub Pages.
- Manifeste et cache de démarrage pour une future utilisation installable.

## Direction visuelle

L’interface utilise une palette océan, cyan et turquoise, des panneaux translucides inspirés d’Aero, des bulles animées légères et une mascotte vectorielle intégrée. Les animations respectent la préférence de réduction des mouvements du système.

## Lancer en local

Prérequis : Node.js 20 ou plus récent et pnpm 11.25.

```bash
pnpm install
pnpm dev
```

Sans configuration Supabase, les séances et exercices sont conservés dans le navigateur courant. Ce mode convient pour essayer l’application, mais ne synchronise pas plusieurs appareils. Le stockage local peut être effacé par le navigateur : utilise l’intégration Supabase pour conserver et partager les données en ligne.

## Activer Supabase

1. Crée un projet Supabase et exécute [`supabase/schema.sql`](supabase/schema.sql) dans **SQL Editor**.
2. Dans **Project Settings → API**, récupère l’URL du projet et la clé publique `anon`/publishable.
3. Crée un fichier `.env.local` à la racine :

   ```dotenv
   VITE_SUPABASE_URL=https://TON-PROJET.supabase.co
   VITE_SUPABASE_ANON_KEY=TA_CLE_PUBLIQUE
   ```

4. Active la connexion e-mail par OTP/magic link dans **Authentication → Providers**. Dans **URL Configuration**, autorise l’adresse locale et l’URL GitHub Pages.
5. Redémarre le serveur Vite puis connecte-toi avec l’adresse autorisée. La première bibliothèque Supabase reçoit un jeu de mouvements de démonstration.

La clé `anon`/publishable est faite pour être utilisée côté navigateur : les permissions sont contrôlées par RLS. Ne mets jamais une clé `service_role` ou un secret Supabase dans `.env.local`, dans le dépôt ou dans les variables `VITE_*`.

Le sportif peut se connecter au même espace privé sur plusieurs appareils. Pour donner un accès séparé en lecture seule : invite l’adresse du lecteur dans **Supabase → Authentication → Users**, demande-lui d’ouvrir l’application et de se connecter une première fois, puis relie son profil au sportif depuis **SQL Editor** :

```sql
update public.profiles
set owner_id = 'UUID_DU_SPORTIF'::uuid, role = 'viewer'
where id = 'UUID_DU_LECTEUR'::uuid;
```

Les UUID sont visibles dans `auth.users`. Le lecteur voit le tableau de bord, les séances, les exercices et la progression. L’application masque ses commandes d’édition, et les politiques RLS bloquent aussi les écritures au niveau de la base. Le compte du sportif conserve seul les droits de modification.

## Publier sur GitHub Pages

1. Pousse le dépôt sur GitHub avec une branche `main`.
2. Dans **Settings → Pages**, choisis **GitHub Actions** comme source.
3. Si Supabase est activé, ajoute les secrets de dépôt `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`. Sans ces secrets, la version locale est publiée.
4. Le workflow `.github/workflows/deploy.yml` construit et publie le site à chaque push sur `main`.

Vite utilise des chemins relatifs pour fonctionner aussi bien sur `nom.github.io` que sur `nom.github.io/nom-du-depot`.

## Choix de données

Le brouillon est sauvegardé sur l’appareil au fil de la séance. Une séance terminée est enregistrée en local, puis envoyée à Supabase lorsque la connexion cloud est active. Supabase stocke le profil, la bibliothèque, les séances, leurs exercices et leurs séries dans des tables séparées. La RPC `save_workout` sauvegarde une séance et son contenu dans une transaction.

La synchronisation cloud nécessite une session active et une connexion Internet. Realtime actualise les séances et exercices dans les autres onglets/appareils connectés. Un brouillon de séance en cours reste propre à l’appareil jusqu’à son enregistrement. En cas d’échec d’envoi, un message signale que la copie locale a été conservée.
