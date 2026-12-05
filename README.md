# BLUB.EXE — AquaHUB sportif

BLUB.EXE est une application personnelle de suivi sportif, habillée comme un aquarium numérique lumineux. La mascotte Blub évolue à travers 30 apparences en gagnant de l’expérience.

## Fonctionnalités

- **AquaHUB** : niveau et expérience de Blub, évolution de sa forme, bilan de la semaine et repères du jour.
- **Le Lab’O** : bloc préparé UPPER / LOWER / UPPER2, séances préremplies, séries, répétitions, charges, RPE et notes.
- **Carnet du Lab'O** : historique consultable, modifiable et supprimable.
- **Datarium** : relevés quotidiens du poids du corps, des calories consommées et des pas, avec graphiques sur 14 jours.
- **EvoLution** : séances, séries effectives, volume hebdomadaire et répartition musculaire sur les 4 dernières semaines.
- Expérience gagnée en enregistrant une séance, des séries, des records personnels et les données quotidiennes. Les paliers de pas sont attribués une seule fois par journée.
- Catalogue de mouvements intégré au suivi des séances ; il n’y a plus d’onglet séparé de gestion des exercices.
- Mode local sans compte, via le stockage du navigateur.
- Connexion Supabase par lien e-mail, séances et relevés Datarium synchronisés, politiques RLS et publication GitHub Pages.
- Application web installable sur iOS et Android, avec cache de démarrage pour une ouverture hors ligne après le premier chargement.

## Direction visuelle

L’interface utilise les icônes fournies, un fond sous-marin, des panneaux plus opaques pour renforcer la lisibilité et des bulles animées. Les 30 variantes de Blub sont dessinées en SVG et les animations respectent la préférence de réduction des mouvements du système.

## Lancer en local

Prérequis : Node.js 20 ou plus récent et pnpm 11.25.

```bash
pnpm install
pnpm dev
```

Sans configuration Supabase, les séances, exercices et relevés Datarium restent dans le navigateur courant. Ce mode convient pour essayer l’application, mais ne synchronise pas plusieurs appareils. Le stockage local peut être effacé par le navigateur.

## Installer sur un téléphone

L’application est publiée ici : <https://guyfacteur.github.io/repere-sportif-v1/>. Ouvre ce lien dans le navigateur du téléphone, puis ajoute AquaHUB à l’écran d’accueil :

- **iPhone / iPad** : ouvre le lien dans Safari, touche **Partager**, puis **Sur l’écran d’accueil** et **Ajouter**.
- **Android** : ouvre le lien dans Chrome, touche le menu **⋮**, puis **Installer l’application** ou **Ajouter à l’écran d’accueil**.

L’icône AquaHUB apparaît ensuite comme une application et s’ouvre sans la barre d’adresse. Connecte-toi avec la même adresse e-mail sur chaque appareil pour retrouver le même espace Supabase. Sans connexion Supabase, chaque téléphone conserve ses propres données.

## Activer Supabase

1. Crée un projet Supabase et exécute [`supabase/schema.sql`](supabase/schema.sql) dans **SQL Editor**. Sur un projet déjà créé avec le schéma précédent, exécute [`supabase/enable-datarium-sync.sql`](supabase/enable-datarium-sync.sql) pour ajouter les relevés quotidiens.
2. Dans **Project Settings → API**, récupère l’URL du projet et la clé publique `anon`/publishable.
3. Crée un fichier `.env.local` à la racine :

   ```dotenv
   VITE_SUPABASE_URL=https://TON-PROJET.supabase.co
   VITE_SUPABASE_ANON_KEY=TA_CLE_PUBLIQUE
   ```

4. Active la connexion e-mail par OTP/magic link dans **Authentication → Providers**. Dans **URL Configuration**, définis l’adresse `https://guyfacteur.github.io/repere-sportif-v1/` comme URL principale et autorise cette adresse et `http://localhost:5173/**` dans les redirections.
5. Redémarre le serveur Vite puis connecte-toi avec l’adresse autorisée. La première bibliothèque Supabase reçoit un jeu de mouvements de démonstration.

La clé `anon`/publishable est faite pour être utilisée côté navigateur : les permissions sont contrôlées par RLS. Ne mets jamais une clé `service_role` ou un secret Supabase dans `.env.local`, dans le dépôt ou dans les variables `VITE_*`.

Connecte-toi avec la même adresse e-mail sur tous tes appareils pour retrouver les mêmes séances, relevés Datarium et niveau d’XP. À la première connexion sur cet appareil, les séances et relevés locaux absents du cloud sont importés automatiquement ; les données déjà présentes dans Supabase restent prioritaires en cas de doublon. La copie locale n’est pas supprimée.

Pour donner un accès séparé en lecture seule : invite l’adresse du lecteur dans **Supabase → Authentication → Users**, demande-lui d’ouvrir l’application et de se connecter une première fois, puis relie son profil au sportif depuis **SQL Editor** :

```sql
update public.profiles
set owner_id = 'UUID_DU_SPORTIF'::uuid, role = 'viewer'
where id = 'UUID_DU_LECTEUR'::uuid;
```

Les UUID sont visibles dans `auth.users`. Le lecteur voit AquaHUB, les séances, Datarium et EvoLution. L’application masque ses commandes d’édition, et les politiques RLS bloquent aussi les écritures au niveau de la base. Le compte du sportif conserve seul les droits de modification.

## Publier sur GitHub Pages

1. Pousse le dépôt sur GitHub avec une branche `main`.
2. Dans **Settings → Pages**, choisis **GitHub Actions** comme source.
3. Si Supabase est activé, ajoute les secrets de dépôt `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`. Sans ces secrets, la version locale est publiée.
4. Le workflow `.github/workflows/deploy.yml` construit et publie le site à chaque push sur `main`.

Vite utilise des chemins relatifs pour fonctionner aussi bien sur `nom.github.io` que sur `nom.github.io/nom-du-depot`.

## Choix de données

Le brouillon est sauvegardé sur l’appareil au fil de la séance. Une séance terminée est enregistrée localement puis envoyée à Supabase lorsque la connexion cloud est active. Supabase stocke le profil, la bibliothèque, les séances, leurs exercices et séries, ainsi que les relevés quotidiens dans des tables séparées. La RPC `save_workout` sauvegarde une séance et son contenu dans une transaction.

La synchronisation cloud nécessite une session active et une connexion Internet. Realtime actualise les séances, exercices et relevés Datarium sur les autres appareils connectés. L’XP est recalculée à partir des données synchronisées. Un brouillon de séance reste propre à l’appareil jusqu’à son enregistrement. En cas d’échec d’envoi, un message signale que la copie locale a été conservée.
