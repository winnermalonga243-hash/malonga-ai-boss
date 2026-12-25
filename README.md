# MALONGA AI BOSS : étape 1

## Ce qui est inclus
Accueil, inscription, connexion, tableau de bord, prospects (ajout, statut, suppression),
liste des utilisateurs pour l'administrateur, base Supabase avec Row Level Security.

## Architecture
- Next.js (App Router, Server Actions) : aucune clé secrète dans le navigateur.
- Supabase : authentification et PostgreSQL. La RLS est la vraie barrière de sécurité.
- Chaque donnée appartient à une organisation (prêt pour les équipes BUSINESS).
- Rôles plateforme : user, admin. Rôles d'équipe : owner, manager, member.
- Seul le serveur pourra modifier un abonnement, après confirmation du prestataire de paiement.

## Installation
1. Créez un projet sur supabase.com.
2. SQL Editor : exécutez `supabase/migrations/0001_socle.sql` (une seule fois, projet neuf).
   N'exécutez PAS le dossier `supabase/tests` sur Supabase.
3. Copiez `.env.example` en `.env.local` avec l'URL et la clé publique du projet.
4. `npm install` puis `npm run dev`, et ouvrez http://localhost:3000.
5. Authentication > URL Configuration : réglez « Site URL » sur l'adresse de l'application.

## Devenir administrateur
Après votre inscription, dans le SQL Editor :

    update public.profiles set role = 'admin'
    where id = (select id from auth.users where email = 'VOTRE_EMAIL');

## Vérifié / non vérifié
- Vérifié sur PostgreSQL 16 local (Supabase imité) : isolation entre comptes, quota FREE,
  impossibilité de se promouvoir admin ou de changer de forfait.
- Non vérifié : compilation Next.js et connexion à un vrai projet Supabase.

## Choix à confirmer
Limites de contacts par mois : FREE 10, PRO 500, BUSINESS illimité. Prix annuels non définis.

## Étapes suivantes
2. CRM (notes, rappels, historique) · 3. Assistant IA et studio marketing ·
4. Finances et factures · 5. Abonnements et Mobile Money · 6. Équipes et administration complète.
