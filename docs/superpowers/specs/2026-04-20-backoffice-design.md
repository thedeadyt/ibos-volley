# Back Office Odos Volley — Design Spec
Date: 2026-04-20

## Objectif

Créer un back office complet accessible sur `/admin` dans le site odos-volley (TanStack Start) permettant de gérer via une interface CRUD :
- Équipes
- Boutique (produits)
- À la une
- Actualités
- Partenaires

Avec système d'authentification 2FA (TOTP + Email OTP) et RBAC (rôles & permissions).

---

## Stack technique

- **Framework** : TanStack Start (déjà en place, vite dev dans Docker)
- **Base de données** : MariaDB 11 — container `nodejs-db` sur réseau `alex2-net`
  - Host: `nodejs-db`, Port: `3306`, DB: `nodejs`, User: `nodejs`
- **Nouveaux packages** : `mysql2`, `jose` (JWT), `otpauth`, `qrcode`, `nodemailer`
- **Auth** : Session JWT httpOnly cookie (24h), 2FA obligatoire (TOTP ou Email OTP)

---

## Base de données

### Tables auth

```sql
admin_users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  totp_secret VARCHAR(255),
  totp_enabled BOOLEAN DEFAULT FALSE,
  is_superadmin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)

roles (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) UNIQUE NOT NULL,       -- slug ex: "responsable_equipes"
  label VARCHAR(255) NOT NULL,             -- label lisible
  can_equipes BOOLEAN DEFAULT FALSE,
  can_boutique BOOLEAN DEFAULT FALSE,
  can_alune BOOLEAN DEFAULT FALSE,
  can_actualites BOOLEAN DEFAULT FALSE,
  can_partenaires BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)

admin_user_roles (
  user_id INT NOT NULL,
  role_id INT NOT NULL,
  PRIMARY KEY (user_id, role_id),
  FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE,
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
)

admin_sessions (
  id VARCHAR(128) PRIMARY KEY,
  user_id INT NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
)

otp_codes (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  code VARCHAR(10) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
)
```

### Tables contenu

```sql
equipes (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100),
  coach VARCHAR(255),
  location VARCHAR(255),
  days VARCHAR(255),
  hours VARCHAR(100),
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)

actualites (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  date DATE NOT NULL,
  excerpt TEXT,
  image_type ENUM('team', 'training', 'ball') DEFAULT 'ball',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)

a_la_une (
  id INT PRIMARY KEY AUTO_INCREMENT,
  tag VARCHAR(100),
  title VARCHAR(255) NOT NULL,
  subtitle TEXT,
  color ENUM('red', 'blue') DEFAULT 'blue',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)

partenaires (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)

produits (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
```

Un script de seed peuple ces tables depuis les données hardcodées existantes dans `src/data/site.ts`.

---

## Auth Flow

1. `POST /admin/login` — username + password (bcrypt)
2. Si valide → session temporaire pending_2fa en cookie (5 min)
3. Page 2FA → choix : **TOTP** ou **Email OTP**
   - TOTP : première fois = affiche QR code à scanner ; ensuite = saisie code 6 chiffres (otpauth)
   - Email OTP : envoie code 6 chiffres via nodemailer (valable 10 min, stocké en `otp_codes`)
4. Si 2FA valide → session JWT complète en cookie httpOnly (24h), entrée dans `admin_sessions`
5. Logout → supprime la session en DB + efface le cookie

### Permissions
- `is_superadmin = true` → bypass total de toutes les vérifications
- Sinon → union des `can_*` de tous les rôles de l'utilisateur
- Le layout `/admin/_layout.tsx` vérifie la session + les permissions à chaque render serveur

---

## Structure des routes admin

```
/admin                    → redirect vers /admin/dashboard
/admin/login              → formulaire login + étape 2FA
/admin/dashboard          → stats rapides (nb équipes, produits, actus, etc.)
/admin/equipes            → liste + modale create/edit/delete
/admin/boutique           → liste + modale create/edit/delete
/admin/a-la-une           → liste + modale create/edit/delete
/admin/actualites         → liste + modale create/edit/delete
/admin/partenaires        → liste + modale create/edit/delete
/admin/users              → superadmin only : gestion utilisateurs + assignation rôles
/admin/roles              → superadmin only : gestion rôles + permissions
```

---

## Structure des fichiers

```
src/
  routes/
    admin/
      _layout.tsx          ← sidebar responsive, guard auth, menu filtré par permissions
      index.tsx            ← redirect
      login.tsx            ← login form + 2FA step
      dashboard.tsx        ← stats (counts par section)
      equipes.tsx          ← DataTable + modale form
      boutique.tsx
      a-la-une.tsx
      actualites.tsx
      partenaires.tsx
      users.tsx            ← superadmin only
      roles.tsx            ← superadmin only
  server/
    db.ts                  ← pool mysql2 (singleton)
    auth.ts                ← helpers : verifySession(), getPermissions(), hashPassword()
    fns/
      auth.ts              ← loginFn, verify2faFn, logoutFn, setupTotpFn
      equipes.ts           ← getEquipes, createEquipe, updateEquipe, deleteEquipe
      boutique.ts
      alune.ts
      actualites.ts
      partenaires.ts
      users.ts             ← getUsers, createUser, updateUser, deleteUser, assignRoles
      roles.ts             ← getRoles, createRole, updateRole, deleteRole
      seed.ts              ← seedDatabase (run once at startup)
  lib/
    email.ts               ← nodemailer wrapper (config via .env)
    totp.ts                ← otpauth helpers (generateSecret, generateQR, verifyToken)
```

---

## UI Admin — Principes

- **Sidebar** fixe avec logo, liens filtrés selon permissions, bouton logout
- **Chaque section** = DataTable avec colonnes + actions (edit/delete) + bouton "Ajouter"
- **Modales** pour create/edit (React Hook Form + Zod, déjà installés)
- **Toasts** pour feedback (Sonner, déjà installé)
- **Design** sobre et professionnel, cohérent avec shadcn/ui (déjà installé)

---

## Migration des routes publiques

Les routes publiques `/equipes`, `/boutique`, `/actualites`, `/a-la-une`, `/partenaires` seront mises à jour pour lire depuis la DB via server functions au lieu de `src/data/site.ts`.

---

## Variables d'environnement (.env)

```env
DB_HOST=nodejs-db
DB_PORT=3306
DB_USER=nodejs
DB_PASSWORD=nodejs11122005
DB_NAME=nodejs
JWT_SECRET=<secret_aléatoire>
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
ADMIN_SETUP_TOKEN=<token_pour_créer_le_premier_superadmin>
```

---

## Initialisation

Au premier démarrage :
1. Migration SQL (création des tables si inexistantes)
2. Seed des données depuis `site.ts`
3. Si aucun `admin_users` → créer le superadmin via `ADMIN_SETUP_TOKEN` sur `/admin/setup`
