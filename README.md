# 🛠️ Fixly — Plateforme algérienne de services à domicile

**Fixly** est une plateforme web algérienne de mise en relation entre **clients** et **prestataires de services** (plomberie, électricité, climatisation, mécanique, ménage, déménagement, cours particuliers, coaching sportif, etc.).
Les clients trouvent un professionnel près de chez eux, publient une mission, comparent les devis, prennent rendez-vous puis règlent avec un moyen de paiement local. Les prestataires gèrent leur vitrine et leur activité depuis un tableau de bord.

> Projet de Fin d'Études (PFE 2026), Licence Informatique.

---

## ✨ Fonctionnalités clés

| Domaine | Description |
|---|---|
| 🔎 **Recherche combinée** | Recherche par **métier + wilaya**, couvrant les **58 wilayas** d'Algérie. |
| 🌙 **Interface** | Thème sombre « ambient », animations légères et navigation dynamique sur une seule page (SPA). |
| 📋 **Gestion de missions** | Les clients publient des missions et les prestataires les consultent dans leur zone. |
| 💬 **Système de devis** | Les prestataires envoient des propositions chiffrées, que le client accepte ou refuse. |
| 📅 **Rendez-vous** | Réservation avec suivi des statuts (en attente, accepté, refusé, terminé). |
| 💳 **Clôture & paiements locaux** | Clôture de mission avec suivi du paiement : **BaridiMob, CIB, Edahabia, Espèces** (et chèque). |
| ⭐ **Avis vérifiés** | Seul un client ayant réellement travaillé avec le prestataire peut laisser un avis. |
| 👤 **Profils & portfolio** | Profil prestataire, réalisations (photos), CV et passage du rôle client au rôle prestataire. |
| ✉️ **Messagerie & support** | Messagerie interne client ↔ prestataire et formulaire de contact. |

---

## 🧱 Architecture & Stack

- **Front-end** : HTML5, CSS3 modulaire (`style.css` + Tailwind CDN), **JavaScript Vanilla** en **ES modules** (architecture multi-fichiers, sans build).
- **Back-end (BaaS)** : **Supabase**
  - **Auth** : inscription / connexion par e-mail
  - **PostgreSQL** : tables, vues, triggers et fonctions
  - **RLS** (Row Level Security) : isolation des données par utilisateur
  - **Storage** : buckets pour les avatars, les CV et les réalisations

```
.
├── index.html          # Point d'entrée (SPA)
├── style.css           # Styles globaux & thème
├── app.js              # Client Supabase, navigation, utilitaires partagés
├── auth.js             # Inscription / connexion / session
├── services.js         # Catalogue & recherche métier + wilaya
├── missions.js         # Missions, devis (propositions), clôture & paiement
├── rdv.js              # Rendez-vous
├── profiles.js         # Profils prestataires
├── portfolio.js        # Réalisations (Storage)
├── dashboard.js        # Tableau de bord
├── messages.js         # Messagerie
├── testimonials.js     # Avis
├── support.js          # Contact / support
├── data.js             # Données statiques (métiers, wilayas…)
├── image/              # Ressources graphiques
└── supabase/           # Scripts SQL (schéma, migrations, données de démo)
```

---

## ⚙️ Installation & configuration Supabase

### 1. Créer le projet Supabase
Créez un projet sur [supabase.com](https://supabase.com), puis ouvrez le **SQL Editor**.

### 2. Exécuter les scripts SQL, dans cet ordre

| # | Fichier | Rôle |
|---|---|---|
| 1 | `supabase/creation.sql` | **Schéma initial** (Phase 1) : profils, services, rendez-vous, messages, avis, réalisations, RLS, triggers. ⚠️ Sa section 0 **supprime** l'ancien schéma. |
| 2 | `supabase/fixly_phase2.sql` | **Phase 2** (additive) : catégories, missions, propositions (devis). |
| 3 | `supabase/03_phase3_paiements.sql` | **Phase 3** (additive) : clôture des missions et suivi des paiements. |
| 4 | `supabase/seed_demo_data.sql` | *(Optionnel)* Données de démonstration : 10 prestataires, 4 clients, missions et avis. |

Les scripts 2 à 4 sont idempotents : vous pouvez les relancer sans erreur.

> Les comptes de démo utilisent des e-mails en `.test` et un mot de passe commun indiqué en tête de `seed_demo_data.sql`. **Ne lancez pas ce script en production.**

### 3. Configurer le client
Le client Supabase est initialisé en haut de **`app.js`** :

```js
const supabaseUrl = 'https://<votre-projet>.supabase.co';
const supabaseAnonKey = '<votre-clé-anon-publique>';
```

Récupérez ces valeurs dans **Project Settings → API**.
Utilisez uniquement la clé **`anon` (publique)**, qui est protégée par les politiques RLS. **Ne mettez jamais la clé `service_role` dans le front-end.**

### 4. Lancer en local
Les ES modules ne fonctionnent pas en `file://`, il faut donc un petit serveur HTTP :

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

---

## 🚀 Déploiement

Le site est 100 % statique (`index.html` à la racine), il se déploie donc tel quel sur **GitHub Pages**, **Vercel** ou **Netlify**, sans étape de build.
Pensez à ajouter l'URL de production dans **Supabase → Authentication → URL Configuration** (Site URL / Redirect URLs).

---

## 📄 Licence

Projet académique : tous droits réservés à l'auteur.
