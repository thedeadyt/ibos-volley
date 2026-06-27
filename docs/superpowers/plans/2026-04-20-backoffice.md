# Back Office Odos Volley — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a `/admin` back office to odos-volley with CRUD for all content sections, MariaDB persistence, and 2FA-protected login with RBAC.

**Architecture:** TanStack Start server functions handle all DB operations via mysql2. Admin routes live under `/admin` with a pathless `_layout` route that guards auth. Public routes are updated to fetch from DB instead of `site.ts`.

**Tech Stack:** TanStack Start, mysql2, jose (JWT), bcryptjs, otpauth, qrcode, nodemailer, vitest, shadcn/ui

---

## File Map

**Create:**
- `src/server/db.ts` — mysql2 pool singleton
- `src/server/migrate.ts` — CREATE TABLE IF NOT EXISTS for all 10 tables
- `src/server/seed.ts` — populate tables from site.ts data (once)
- `src/server/auth.ts` — hashPassword, verifyPassword, createSession, signSessionToken, verifySession, getUserPermissions
- `src/server/fns/auth.ts` — loginFn, getTotpSetupFn, sendEmailOtpFn, verify2faFn, logoutFn, getCurrentUserFn
- `src/server/fns/setup.ts` — setupAdminFn (first superadmin)
- `src/server/fns/equipes.ts` — getEquipesFn, createEquipeFn, updateEquipeFn, deleteEquipeFn
- `src/server/fns/boutique.ts` — getProduitsFn, createProduitFn, updateProduitFn, deleteProduitFn
- `src/server/fns/alune.ts` — getAlaUneFn, createAlaUneFn, updateAlaUneFn, deleteAlaUneFn
- `src/server/fns/actualites.ts` — getActualitesFn, createActualiteFn, updateActualiteFn, deleteActualiteFn
- `src/server/fns/partenaires.ts` — getPartenairesFn, createPartenaireFn, updatePartenaireFn, deletePartenaireFn
- `src/server/fns/users.ts` — getUsersFn, createUserFn, updateUserFn, deleteUserFn
- `src/server/fns/roles.ts` — getRolesFn, createRoleFn, updateRoleFn, deleteRoleFn
- `src/lib/totp.ts` — generateTotpSecret, generateQRCode, verifyTotpToken
- `src/lib/email.ts` — sendOtpEmail
- `src/components/admin/Sidebar.tsx`
- `src/components/admin/DataTable.tsx`
- `src/components/admin/ConfirmDialog.tsx`
- `src/routes/admin/_layout.tsx`
- `src/routes/admin/index.tsx`
- `src/routes/admin/login.tsx`
- `src/routes/admin/setup.tsx`
- `src/routes/admin/dashboard.tsx`
- `src/routes/admin/equipes.tsx`
- `src/routes/admin/boutique.tsx`
- `src/routes/admin/a-la-une.tsx`
- `src/routes/admin/actualites.tsx`
- `src/routes/admin/partenaires.tsx`
- `src/routes/admin/users.tsx`
- `src/routes/admin/roles.tsx`
- `vitest.config.ts`
- `src/server/__tests__/auth.test.ts`

**Modify:**
- `package.json` — add deps
- `docker-compose.yml` — add env vars
- `.env` (create) — DB + JWT + SMTP vars
- `src/routes/__root.tsx` — call runMigrations + seedDatabase on startup
- `src/routes/equipes.tsx` — read from DB
- `src/routes/boutique.tsx` — read from DB
- `src/routes/actualites.tsx` — read from DB
- `src/routes/a-la-une.tsx` — read from DB
- `src/routes/partenaires.tsx` — read from DB

---

## Task 1: Install dependencies

**Files:** `package.json`

- [ ] Run in `/mnt/docker-volumes/nodejs/sites/odos-volley`:

```bash
docker exec odos-volley-app sh -c "cd /app && npm install mysql2 jose bcryptjs otpauth qrcode nodemailer && npm install -D vitest @vitest/coverage-v8 @types/bcryptjs @types/nodemailer @types/qrcode"
```

Expected: packages install without errors.

- [ ] Commit:

```bash
git add package.json package-lock.json
git commit -m "feat: add backoffice dependencies"
```

---

## Task 2: Environment setup

**Files:** `.env`, `docker-compose.yml`

- [ ] Create `/mnt/docker-volumes/nodejs/sites/odos-volley/.env`:

```env
DB_HOST=nodejs-db
DB_PORT=3306
DB_USER=nodejs
DB_PASSWORD=nodejs11122005
DB_NAME=nodejs
JWT_SECRET=change-me-to-a-random-64-char-string
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=noreply@odos-volley.fr
ADMIN_SETUP_TOKEN=change-me-to-a-random-token
```

- [ ] Update `docker-compose.yml` — add `env_file` and ensure `nodejs-db` is on same network. Current file already uses `alex2-net`. Just add env_file:

```yaml
version: '3.8'
services:
  app:
    build:
      context: .
    container_name: odos-volley-app
    restart: unless-stopped
    ports:
      - "3010:3000"
    networks:
      - alex2-net
    env_file:
      - .env
    environment:
      NODE_ENV: development
    volumes:
      - ./src:/app/src
      - ./public:/app/public
      - ./vite.config.ts:/app/vite.config.ts
    command: ["node_modules/.bin/vite", "dev", "--host", "0.0.0.0", "--port", "3000"]

networks:
  alex2-net:
    external: true
```

- [ ] Commit:

```bash
git add docker-compose.yml
git commit -m "feat: add env config for backoffice"
```

---

## Task 3: DB pool + vitest config

**Files:** `src/server/db.ts`, `vitest.config.ts`

- [ ] Create `src/server/db.ts`:

```ts
import mysql from 'mysql2/promise'

let pool: mysql.Pool | null = null

export function getDb(): mysql.Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST ?? 'nodejs-db',
      port: Number(process.env.DB_PORT ?? 3306),
      user: process.env.DB_USER ?? 'nodejs',
      password: process.env.DB_PASSWORD ?? 'nodejs11122005',
      database: process.env.DB_NAME ?? 'nodejs',
      waitForConnections: true,
      connectionLimit: 10,
    })
  }
  return pool
}
```

- [ ] Create `vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/__tests__/**/*.test.ts'],
  },
})
```

- [ ] Commit:

```bash
git add src/server/db.ts vitest.config.ts
git commit -m "feat: add db pool and vitest config"
```

---

## Task 4: Auth utilities + tests

**Files:** `src/server/auth.ts`, `src/server/__tests__/auth.test.ts`

- [ ] Create `src/server/auth.ts`:

```ts
import bcrypt from 'bcryptjs'
import { SignJWT, jwtVerify } from 'jose'
import type { RowDataPacket } from 'mysql2'
import { getDb } from './db'

function jwtSecret() {
  return new TextEncoder().encode(process.env.JWT_SECRET ?? 'dev-secret-change-me')
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export async function createSession(userId: number): Promise<string> {
  const db = getDb()
  const sessionId = crypto.randomUUID()
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)
  await db.execute('INSERT INTO admin_sessions (id, user_id, expires_at) VALUES (?, ?, ?)', [sessionId, userId, expiresAt])
  return sessionId
}

export async function signToken(payload: Record<string, unknown>, expiresIn: string): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(expiresIn)
    .sign(jwtSecret())
}

export async function verifyToken(token: string): Promise<Record<string, unknown> | null> {
  try {
    const { payload } = await jwtVerify(token, jwtSecret())
    return payload as Record<string, unknown>
  } catch {
    return null
  }
}

export async function verifySession(token: string) {
  const payload = await verifyToken(token)
  if (!payload?.sid) return null
  const db = getDb()
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT s.id, u.id as userId, u.username, u.email, u.is_superadmin
     FROM admin_sessions s JOIN admin_users u ON s.user_id = u.id
     WHERE s.id = ? AND s.expires_at > NOW()`,
    [payload.sid]
  )
  return rows[0] ?? null
}

export async function getUserPermissions(userId: number, isSuperadmin: boolean) {
  if (isSuperadmin) {
    return { can_equipes: true, can_boutique: true, can_alune: true, can_actualites: true, can_partenaires: true, can_users: true, can_roles: true }
  }
  const db = getDb()
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT MAX(r.can_equipes) as can_equipes, MAX(r.can_boutique) as can_boutique,
     MAX(r.can_alune) as can_alune, MAX(r.can_actualites) as can_actualites,
     MAX(r.can_partenaires) as can_partenaires
     FROM admin_user_roles ur JOIN roles r ON ur.role_id = r.id WHERE ur.user_id = ?`,
    [userId]
  )
  const p = rows[0] ?? {}
  return {
    can_equipes: Boolean(p.can_equipes), can_boutique: Boolean(p.can_boutique),
    can_alune: Boolean(p.can_alune), can_actualites: Boolean(p.can_actualites),
    can_partenaires: Boolean(p.can_partenaires), can_users: false, can_roles: false,
  }
}
```

- [ ] Create `src/server/__tests__/auth.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { hashPassword, verifyPassword } from '../auth'

describe('auth utilities', () => {
  it('hashPassword produces a bcrypt hash', async () => {
    const hash = await hashPassword('secret123')
    expect(hash).toMatch(/^\$2[ab]\$/)
  })

  it('verifyPassword returns true for correct password', async () => {
    const hash = await hashPassword('secret123')
    expect(await verifyPassword('secret123', hash)).toBe(true)
  })

  it('verifyPassword returns false for wrong password', async () => {
    const hash = await hashPassword('secret123')
    expect(await verifyPassword('wrong', hash)).toBe(false)
  })
})
```

- [ ] Run tests:

```bash
cd /mnt/docker-volumes/nodejs/sites/odos-volley && npx vitest run
```

Expected: 3 tests pass.

- [ ] Commit:

```bash
git add src/server/auth.ts src/server/__tests__/auth.test.ts
git commit -m "feat: add auth utilities with tests"
```

---

## Task 5: TOTP + Email helpers

**Files:** `src/lib/totp.ts`, `src/lib/email.ts`

- [ ] Create `src/lib/totp.ts`:

```ts
import * as OTPAuth from 'otpauth'
import QRCode from 'qrcode'

export function generateTotpSecret(): string {
  const totp = new OTPAuth.TOTP({ issuer: 'OdosVolley Admin', label: 'admin', algorithm: 'SHA1', digits: 6, period: 30 })
  return totp.secret.base32
}

export async function generateQRCode(secret: string, username: string): Promise<string> {
  const totp = new OTPAuth.TOTP({
    issuer: 'OdosVolley Admin', label: username, algorithm: 'SHA1', digits: 6, period: 30,
    secret: OTPAuth.Secret.fromBase32(secret),
  })
  return QRCode.toDataURL(totp.toString())
}

export function verifyTotpToken(secret: string, token: string): boolean {
  const totp = new OTPAuth.TOTP({
    issuer: 'OdosVolley Admin', label: 'admin', algorithm: 'SHA1', digits: 6, period: 30,
    secret: OTPAuth.Secret.fromBase32(secret),
  })
  return totp.validate({ token, window: 1 }) !== null
}
```

- [ ] Create `src/lib/email.ts`:

```ts
import nodemailer from 'nodemailer'

export async function sendOtpEmail(to: string, code: string): Promise<void> {
  if (!process.env.SMTP_HOST) {
    console.warn('[email] SMTP not configured — OTP code:', code)
    return
  }
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  })
  await transporter.sendMail({
    from: process.env.SMTP_FROM ?? 'noreply@odos-volley.fr',
    to,
    subject: 'Code de connexion — Odos Volley Admin',
    html: `<p>Votre code de connexion : <strong style="font-size:24px">${code}</strong></p><p>Valable 10 minutes.</p>`,
  })
}
```

- [ ] Commit:

```bash
git add src/lib/totp.ts src/lib/email.ts
git commit -m "feat: add TOTP and email OTP helpers"
```

---

## Task 6: SQL migrations

**Files:** `src/server/migrate.ts`

- [ ] Create `src/server/migrate.ts`:

```ts
import { getDb } from './db'

export async function runMigrations(): Promise<void> {
  const db = getDb()

  await db.execute(`CREATE TABLE IF NOT EXISTS admin_users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    totp_secret VARCHAR(255),
    totp_enabled BOOLEAN DEFAULT FALSE,
    is_superadmin BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS roles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) UNIQUE NOT NULL,
    label VARCHAR(255) NOT NULL,
    can_equipes BOOLEAN DEFAULT FALSE,
    can_boutique BOOLEAN DEFAULT FALSE,
    can_alune BOOLEAN DEFAULT FALSE,
    can_actualites BOOLEAN DEFAULT FALSE,
    can_partenaires BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS admin_user_roles (
    user_id INT NOT NULL,
    role_id INT NOT NULL,
    PRIMARY KEY (user_id, role_id),
    FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS admin_sessions (
    id VARCHAR(128) PRIMARY KEY,
    user_id INT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS otp_codes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    code VARCHAR(10) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS equipes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100),
    coach VARCHAR(255),
    location VARCHAR(255),
    days VARCHAR(255),
    hours VARCHAR(100),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS actualites (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    date DATE NOT NULL,
    excerpt TEXT,
    image_type ENUM('team','training','ball') DEFAULT 'ball',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS a_la_une (
    id INT PRIMARY KEY AUTO_INCREMENT,
    tag VARCHAR(100),
    title VARCHAR(255) NOT NULL,
    subtitle TEXT,
    color ENUM('red','blue') DEFAULT 'blue',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS partenaires (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS produits (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)

  console.log('[migrate] All tables ready')
}
```

- [ ] Commit:

```bash
git add src/server/migrate.ts
git commit -m "feat: add SQL migration script"
```

---

## Task 7: Seed script

**Files:** `src/server/seed.ts`

- [ ] Create `src/server/seed.ts`:

```ts
import { getDb } from './db'

export async function seedDatabase(): Promise<void> {
  const db = getDb()
  const [[{ count }]] = await db.execute('SELECT COUNT(*) as count FROM equipes') as any
  if (Number(count) > 0) return

  const equipes = [
    ['Seniors Masculins 1','Seniors','Julien Marchand','Gymnase Municipal','Mardi & Jeudi','20h00 — 22h00','Équipe phare engagée en Régionale 1, vise la montée cette saison.'],
    ['Seniors Féminines 1','Seniors','Camille Roussel','Gymnase Municipal','Lundi & Mercredi','20h00 — 22h00','Groupe ambitieux disputant le championnat Pré-Nationale Féminine.'],
    ['Juniors Garçons','Juniors','Théo Bernard','Gymnase Municipal','Mardi & Vendredi','18h30 — 20h30','Catégorie U20 : préparation au haut niveau et intégration en équipe Senior.'],
    ['Juniors Filles','Juniors','Léa Dupont','Gymnase Annexe','Lundi & Jeudi','18h30 — 20h30','Groupe U20 féminin, performance et plaisir au programme.'],
    ['Cadets Garçons','Cadets','Marc Lefèvre','Gymnase Annexe','Mercredi & Vendredi','17h00 — 19h00','U17 : technique individuelle et compétitions départementales.'],
    ['Cadettes','Cadets','Sarah Petit','Gymnase Municipal','Mardi & Jeudi','17h00 — 19h00','U17 féminin engagé en championnat régional.'],
    ['Minimes Mixtes','Minimes','Antoine Moreau','Gymnase Annexe','Mercredi','14h00 — 16h00','U15 mixte, apprentissage des fondamentaux et initiation au jeu collectif.'],
    ['Loisirs Adultes','Loisirs','Pierre Lambert','Gymnase Municipal','Vendredi','20h00 — 22h00','Volley plaisir, sans compétition, ouvert à tous les niveaux dès 18 ans.'],
    ['Section Féminines Loisirs','Féminines','Emma Garcia','Gymnase Annexe','Jeudi','20h00 — 22h00','Une section 100 % féminine pour pratiquer dans une ambiance chaleureuse.'],
    ['Masculins Loisirs','Masculines','David Robin','Gymnase Municipal','Mercredi','20h30 — 22h30','Volley masculin loisir, axé convivialité et matchs amicaux.'],
  ]
  for (const e of equipes) {
    await db.execute('INSERT INTO equipes (name,category,coach,location,days,hours,description) VALUES (?,?,?,?,?,?,?)', e)
  }

  const actualites = [
    ['Victoire éclatante des Seniors M1','2025-04-12','Les Seniors masculins s\'imposent 3-0 face à Tarbes Volley dans un derby spectaculaire.','team'],
    ['Stage de printemps : inscriptions ouvertes','2025-04-05','Stage technique du 21 au 25 avril ouvert aux U13 — U17. Encadrement par les coachs du club.','training'],
    ['Les Cadettes en finale régionale','2025-03-29','Magnifique parcours de nos Cadettes qui se hissent en finale régionale ce week-end.','ball'],
    ['Nouveau partenariat équipementier','2025-03-15','Le club s\'associe à Mikasa Sport pour les 3 prochaines saisons. Nouveaux maillots dévoilés !','team'],
  ]
  for (const a of actualites) {
    await db.execute('INSERT INTO actualites (title,date,excerpt,image_type) VALUES (?,?,?,?)', a)
  }

  const alune = [
    ['Prochain match','Odos VC vs Pau Volley','Samedi 26 avril — 19h00 — Gymnase Municipal','red'],
    ['Tournoi','Tournoi de printemps U15','Dimanche 4 mai — Inscriptions ouvertes jusqu\'au 28 avril','blue'],
    ['Inscriptions','Saison 2025-2026','Pré-inscriptions en ligne dès le 15 mai','blue'],
    ['Résultats','Seniors F1 : 3-1 vs Bayonne','Une victoire qui place l\'équipe en 3e position','red'],
  ]
  for (const h of alune) {
    await db.execute('INSERT INTO a_la_une (tag,title,subtitle,color) VALUES (?,?,?,?)', h)
  }

  const partenaires = [
    ['Mikasa Sport','Équipementier officiel du club depuis 2025','https://mikasasports.com'],
    ['Mairie d\'Odos','Partenaire institutionnel et soutien historique','#'],
    ['Crédit Mutuel','Partenaire financier majeur du club','#'],
    ['Intersport Tarbes','Fournisseur officiel d\'équipement','#'],
    ['Pyrénées Auto','Sponsor des déplacements de l\'équipe première','#'],
    ['Boulangerie Lafont','Partenaire des goûters jeunes','#'],
  ]
  for (const p of partenaires) {
    await db.execute('INSERT INTO partenaires (name,description,url) VALUES (?,?,?)', p)
  }

  const produits = [
    ['Maillot domicile 2025', 49.00, 'Maillot officiel équipe première, technologie respirante.'],
    ['Maillot extérieur', 49.00, 'Version blanche du maillot officiel du club.'],
    ['Short officiel', 29.00, 'Short de match assorti aux maillots du club.'],
    ['Sweat à capuche', 55.00, 'Sweat club brodé, coupe unisexe, coton doux.'],
    ['Veste survêtement', 65.00, 'Veste zippée pour l\'échauffement et le quotidien.'],
    ['Sac de sport club', 35.00, 'Sac 50L aux couleurs du club, compartiment chaussures.'],
    ['Casquette brodée', 18.00, 'Casquette ajustable avec logo brodé.'],
    ['Gourde inox', 15.00, 'Gourde 750ml isotherme aux couleurs du club.'],
  ]
  for (const p of produits) {
    await db.execute('INSERT INTO produits (name,price,description) VALUES (?,?,?)', p)
  }

  console.log('[seed] Database seeded')
}
```

- [ ] Commit:

```bash
git add src/server/seed.ts
git commit -m "feat: add database seed script"
```

---

## Task 8: Wire migrations into root route

**Files:** `src/routes/__root.tsx`

- [ ] Add startup call to `src/routes/__root.tsx`. Add at the top after existing imports:

```ts
import { createServerFn } from '@tanstack/start'
import { runMigrations } from '../server/migrate'
import { seedDatabase } from '../server/seed'

let _initialized = false
const initAppFn = createServerFn({ method: 'GET' }).handler(async () => {
  if (_initialized) return
  _initialized = true
  await runMigrations()
  await seedDatabase()
})
```

- [ ] Add `loader` to the root route definition (inside `createRootRoute({...})`):

```ts
loader: async () => {
  await initAppFn()
  return null
},
```

- [ ] Restart container to verify no DB errors:

```bash
docker restart odos-volley-app
docker logs odos-volley-app --tail 30
```

Expected: `[migrate] All tables ready` and `[seed] Database seeded` in logs.

- [ ] Commit:

```bash
git add src/routes/__root.tsx
git commit -m "feat: run migrations and seed on startup"
```

---

## Task 9: Auth server functions

**Files:** `src/server/fns/auth.ts`

- [ ] Create `src/server/fns/auth.ts`:

```ts
import { createServerFn } from '@tanstack/start'
import { z } from 'zod'
import { getCookie, setCookie, deleteCookie } from 'vinxi/http'
import type { RowDataPacket } from 'mysql2'
import { getDb } from '../db'
import { verifyPassword, createSession, signToken, verifyToken, verifySession, getUserPermissions } from '../auth'
import { generateTotpSecret, generateQRCode, verifyTotpToken } from '../../lib/totp'
import { sendOtpEmail } from '../../lib/email'

export const loginFn = createServerFn({ method: 'POST' })
  .validator(z.object({ username: z.string(), password: z.string() }))
  .handler(async ({ data }) => {
    const db = getDb()
    const [rows] = await db.execute<RowDataPacket[]>('SELECT * FROM admin_users WHERE username = ?', [data.username])
    const user = rows[0]
    if (!user || !(await verifyPassword(data.password, user.password_hash as string))) {
      throw new Error('Identifiants invalides')
    }
    const pending = await signToken({ uid: user.id, step: 'pending_2fa' }, '5m')
    setCookie('pending_2fa', pending, { httpOnly: true, maxAge: 300, path: '/' })
    return { totpEnabled: Boolean(user.totp_enabled), email: user.email as string }
  })

export const getTotpSetupFn = createServerFn({ method: 'GET' }).handler(async () => {
  const pending = getCookie('pending_2fa')
  if (!pending) throw new Error('Session expirée')
  const payload = await verifyToken(pending)
  if (!payload) throw new Error('Session expirée')
  const db = getDb()
  const [rows] = await db.execute<RowDataPacket[]>('SELECT * FROM admin_users WHERE id = ?', [payload.uid])
  const user = rows[0]
  if (!user) throw new Error('Utilisateur introuvable')
  let secret = user.totp_secret as string
  if (!secret) {
    secret = generateTotpSecret()
    await db.execute('UPDATE admin_users SET totp_secret = ? WHERE id = ?', [secret, user.id])
  }
  return { qrCode: await generateQRCode(secret, user.username as string) }
})

export const sendEmailOtpFn = createServerFn({ method: 'POST' }).handler(async () => {
  const pending = getCookie('pending_2fa')
  if (!pending) throw new Error('Session expirée')
  const payload = await verifyToken(pending)
  if (!payload) throw new Error('Session expirée')
  const db = getDb()
  const [rows] = await db.execute<RowDataPacket[]>('SELECT * FROM admin_users WHERE id = ?', [payload.uid])
  const user = rows[0]
  if (!user) throw new Error('Utilisateur introuvable')
  await db.execute('UPDATE otp_codes SET used = TRUE WHERE user_id = ? AND used = FALSE', [user.id])
  const code = Math.floor(100000 + Math.random() * 900000).toString()
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000)
  await db.execute('INSERT INTO otp_codes (user_id, code, expires_at) VALUES (?, ?, ?)', [user.id, code, expiresAt])
  await sendOtpEmail(user.email as string, code)
  return { sent: true }
})

export const verify2faFn = createServerFn({ method: 'POST' })
  .validator(z.object({ method: z.enum(['totp', 'email']), code: z.string() }))
  .handler(async ({ data }) => {
    const pending = getCookie('pending_2fa')
    if (!pending) throw new Error('Session expirée')
    const payload = await verifyToken(pending)
    if (!payload) throw new Error('Session expirée')
    const db = getDb()
    const [rows] = await db.execute<RowDataPacket[]>('SELECT * FROM admin_users WHERE id = ?', [payload.uid])
    const user = rows[0]
    if (!user) throw new Error('Utilisateur introuvable')
    if (data.method === 'totp') {
      if (!user.totp_secret) throw new Error('TOTP non configuré')
      if (!verifyTotpToken(user.totp_secret as string, data.code)) throw new Error('Code TOTP invalide')
      if (!user.totp_enabled) await db.execute('UPDATE admin_users SET totp_enabled = TRUE WHERE id = ?', [user.id])
    } else {
      const [codeRows] = await db.execute<RowDataPacket[]>(
        'SELECT * FROM otp_codes WHERE user_id = ? AND code = ? AND used = FALSE AND expires_at > NOW() ORDER BY id DESC LIMIT 1',
        [user.id, data.code]
      )
      if (!codeRows[0]) throw new Error('Code invalide ou expiré')
      await db.execute('UPDATE otp_codes SET used = TRUE WHERE id = ?', [codeRows[0].id])
    }
    const sessionId = await createSession(user.id as number)
    const token = await signToken({ sid: sessionId }, '24h')
    deleteCookie('pending_2fa')
    setCookie('admin_session', token, { httpOnly: true, maxAge: 86400, path: '/' })
    return { success: true }
  })

export const logoutFn = createServerFn({ method: 'POST' }).handler(async () => {
  const token = getCookie('admin_session')
  if (token) {
    const payload = await verifyToken(token)
    if (payload?.sid) {
      const db = getDb()
      await db.execute('DELETE FROM admin_sessions WHERE id = ?', [payload.sid])
    }
  }
  deleteCookie('admin_session')
  return { success: true }
})

export const getCurrentUserFn = createServerFn({ method: 'GET' }).handler(async () => {
  const token = getCookie('admin_session')
  if (!token) return null
  const session = await verifySession(token)
  if (!session) return null
  const permissions = await getUserPermissions(session.userId as number, Boolean(session.is_superadmin))
  return {
    id: session.userId as number,
    username: session.username as string,
    email: session.email as string,
    is_superadmin: Boolean(session.is_superadmin),
    permissions,
  }
})
```

- [ ] Commit:

```bash
git add src/server/fns/auth.ts
git commit -m "feat: add auth server functions"
```

---

## Task 10: Setup + content server functions

**Files:** `src/server/fns/setup.ts`, `src/server/fns/equipes.ts`, `src/server/fns/boutique.ts`, `src/server/fns/alune.ts`, `src/server/fns/actualites.ts`, `src/server/fns/partenaires.ts`

- [ ] Create `src/server/fns/setup.ts`:

```ts
import { createServerFn } from '@tanstack/start'
import { z } from 'zod'
import type { RowDataPacket } from 'mysql2'
import { getDb } from '../db'
import { hashPassword } from '../auth'

export const setupAdminFn = createServerFn({ method: 'POST' })
  .validator(z.object({ token: z.string(), username: z.string().min(3), password: z.string().min(8), email: z.string().email() }))
  .handler(async ({ data }) => {
    if (!process.env.ADMIN_SETUP_TOKEN || data.token !== process.env.ADMIN_SETUP_TOKEN) throw new Error('Token invalide')
    const db = getDb()
    const [rows] = await db.execute<RowDataPacket[]>('SELECT id FROM admin_users LIMIT 1')
    if (rows.length) throw new Error('Un administrateur existe déjà')
    const hash = await hashPassword(data.password)
    await db.execute('INSERT INTO admin_users (username, password_hash, email, is_superadmin) VALUES (?, ?, ?, TRUE)', [data.username, hash, data.email])
    return { success: true }
  })
```

- [ ] Create `src/server/fns/equipes.ts`:

```ts
import { createServerFn } from '@tanstack/start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'

export type Equipe = { id: number; name: string; category: string; coach: string; location: string; days: string; hours: string; description: string }

const equipeSchema = z.object({
  name: z.string().min(1), category: z.string(), coach: z.string(),
  location: z.string(), days: z.string(), hours: z.string(), description: z.string(),
})

export const getEquipesFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>('SELECT * FROM equipes ORDER BY id')
  return rows as Equipe[]
})

export const createEquipeFn = createServerFn({ method: 'POST' })
  .validator(equipeSchema)
  .handler(async ({ data }) => {
    const [result] = await getDb().execute<ResultSetHeader>(
      'INSERT INTO equipes (name,category,coach,location,days,hours,description) VALUES (?,?,?,?,?,?,?)',
      [data.name, data.category, data.coach, data.location, data.days, data.hours, data.description]
    )
    return { id: result.insertId }
  })

export const updateEquipeFn = createServerFn({ method: 'POST' })
  .validator(equipeSchema.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    await getDb().execute(
      'UPDATE equipes SET name=?,category=?,coach=?,location=?,days=?,hours=?,description=? WHERE id=?',
      [data.name, data.category, data.coach, data.location, data.days, data.hours, data.description, data.id]
    )
    return { success: true }
  })

export const deleteEquipeFn = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await getDb().execute('DELETE FROM equipes WHERE id = ?', [data.id])
    return { success: true }
  })
```

- [ ] Create `src/server/fns/boutique.ts`:

```ts
import { createServerFn } from '@tanstack/start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'

export type Produit = { id: number; name: string; price: number; description: string }

const produitSchema = z.object({ name: z.string().min(1), price: z.number().positive(), description: z.string() })

export const getProduitsFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>('SELECT * FROM produits ORDER BY id')
  return rows as Produit[]
})

export const createProduitFn = createServerFn({ method: 'POST' })
  .validator(produitSchema)
  .handler(async ({ data }) => {
    const [result] = await getDb().execute<ResultSetHeader>('INSERT INTO produits (name,price,description) VALUES (?,?,?)', [data.name, data.price, data.description])
    return { id: result.insertId }
  })

export const updateProduitFn = createServerFn({ method: 'POST' })
  .validator(produitSchema.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    await getDb().execute('UPDATE produits SET name=?,price=?,description=? WHERE id=?', [data.name, data.price, data.description, data.id])
    return { success: true }
  })

export const deleteProduitFn = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await getDb().execute('DELETE FROM produits WHERE id = ?', [data.id])
    return { success: true }
  })
```

- [ ] Create `src/server/fns/alune.ts`:

```ts
import { createServerFn } from '@tanstack/start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'

export type AlaUne = { id: number; tag: string; title: string; subtitle: string; color: 'red' | 'blue' }

const aluneSchema = z.object({ tag: z.string(), title: z.string().min(1), subtitle: z.string(), color: z.enum(['red', 'blue']) })

export const getAlaUneFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>('SELECT * FROM a_la_une ORDER BY id')
  return rows as AlaUne[]
})

export const createAlaUneFn = createServerFn({ method: 'POST' })
  .validator(aluneSchema)
  .handler(async ({ data }) => {
    const [result] = await getDb().execute<ResultSetHeader>('INSERT INTO a_la_une (tag,title,subtitle,color) VALUES (?,?,?,?)', [data.tag, data.title, data.subtitle, data.color])
    return { id: result.insertId }
  })

export const updateAlaUneFn = createServerFn({ method: 'POST' })
  .validator(aluneSchema.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    await getDb().execute('UPDATE a_la_une SET tag=?,title=?,subtitle=?,color=? WHERE id=?', [data.tag, data.title, data.subtitle, data.color, data.id])
    return { success: true }
  })

export const deleteAlaUneFn = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await getDb().execute('DELETE FROM a_la_une WHERE id = ?', [data.id])
    return { success: true }
  })
```

- [ ] Create `src/server/fns/actualites.ts`:

```ts
import { createServerFn } from '@tanstack/start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'

export type Actualite = { id: number; title: string; date: string; excerpt: string; image_type: 'team' | 'training' | 'ball' }

const actualiteSchema = z.object({ title: z.string().min(1), date: z.string(), excerpt: z.string(), image_type: z.enum(['team', 'training', 'ball']) })

export const getActualitesFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>('SELECT * FROM actualites ORDER BY date DESC')
  return rows as Actualite[]
})

export const createActualiteFn = createServerFn({ method: 'POST' })
  .validator(actualiteSchema)
  .handler(async ({ data }) => {
    const [result] = await getDb().execute<ResultSetHeader>('INSERT INTO actualites (title,date,excerpt,image_type) VALUES (?,?,?,?)', [data.title, data.date, data.excerpt, data.image_type])
    return { id: result.insertId }
  })

export const updateActualiteFn = createServerFn({ method: 'POST' })
  .validator(actualiteSchema.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    await getDb().execute('UPDATE actualites SET title=?,date=?,excerpt=?,image_type=? WHERE id=?', [data.title, data.date, data.excerpt, data.image_type, data.id])
    return { success: true }
  })

export const deleteActualiteFn = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await getDb().execute('DELETE FROM actualites WHERE id = ?', [data.id])
    return { success: true }
  })
```

- [ ] Create `src/server/fns/partenaires.ts`:

```ts
import { createServerFn } from '@tanstack/start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'

export type Partenaire = { id: number; name: string; description: string; url: string }

const partenaireSchema = z.object({ name: z.string().min(1), description: z.string(), url: z.string() })

export const getPartenairesFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>('SELECT * FROM partenaires ORDER BY id')
  return rows as Partenaire[]
})

export const createPartenaireFn = createServerFn({ method: 'POST' })
  .validator(partenaireSchema)
  .handler(async ({ data }) => {
    const [result] = await getDb().execute<ResultSetHeader>('INSERT INTO partenaires (name,description,url) VALUES (?,?,?)', [data.name, data.description, data.url])
    return { id: result.insertId }
  })

export const updatePartenaireFn = createServerFn({ method: 'POST' })
  .validator(partenaireSchema.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    await getDb().execute('UPDATE partenaires SET name=?,description=?,url=? WHERE id=?', [data.name, data.description, data.url, data.id])
    return { success: true }
  })

export const deletePartenaireFn = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await getDb().execute('DELETE FROM partenaires WHERE id = ?', [data.id])
    return { success: true }
  })
```

- [ ] Commit:

```bash
git add src/server/fns/
git commit -m "feat: add content CRUD server functions"
```

---

## Task 11: Users + Roles server functions

**Files:** `src/server/fns/users.ts`, `src/server/fns/roles.ts`

- [ ] Create `src/server/fns/users.ts`:

```ts
import { createServerFn } from '@tanstack/start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'
import { hashPassword } from '../auth'

export type AdminUser = { id: number; username: string; email: string; is_superadmin: boolean; totp_enabled: boolean; roles: number[] }

export const getUsersFn = createServerFn({ method: 'GET' }).handler(async () => {
  const db = getDb()
  const [users] = await db.execute<RowDataPacket[]>('SELECT id, username, email, is_superadmin, totp_enabled FROM admin_users ORDER BY id')
  const [userRoles] = await db.execute<RowDataPacket[]>('SELECT user_id, role_id FROM admin_user_roles')
  return (users as AdminUser[]).map(u => ({
    ...u,
    roles: (userRoles as any[]).filter(r => r.user_id === u.id).map(r => r.role_id),
  }))
})

export const createUserFn = createServerFn({ method: 'POST' })
  .validator(z.object({ username: z.string().min(3), password: z.string().min(8), email: z.string().email(), is_superadmin: z.boolean().default(false), roleIds: z.array(z.number()).default([]) }))
  .handler(async ({ data }) => {
    const db = getDb()
    const hash = await hashPassword(data.password)
    const [result] = await db.execute<ResultSetHeader>('INSERT INTO admin_users (username, password_hash, email, is_superadmin) VALUES (?, ?, ?, ?)', [data.username, hash, data.email, data.is_superadmin])
    const userId = result.insertId
    for (const roleId of data.roleIds) {
      await db.execute('INSERT INTO admin_user_roles (user_id, role_id) VALUES (?, ?)', [userId, roleId])
    }
    return { id: userId }
  })

export const updateUserFn = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number(), username: z.string().min(3), email: z.string().email(), is_superadmin: z.boolean(), roleIds: z.array(z.number()), password: z.string().optional() }))
  .handler(async ({ data }) => {
    const db = getDb()
    if (data.password) {
      const hash = await hashPassword(data.password)
      await db.execute('UPDATE admin_users SET username=?, email=?, is_superadmin=?, password_hash=? WHERE id=?', [data.username, data.email, data.is_superadmin, hash, data.id])
    } else {
      await db.execute('UPDATE admin_users SET username=?, email=?, is_superadmin=? WHERE id=?', [data.username, data.email, data.is_superadmin, data.id])
    }
    await db.execute('DELETE FROM admin_user_roles WHERE user_id = ?', [data.id])
    for (const roleId of data.roleIds) {
      await db.execute('INSERT INTO admin_user_roles (user_id, role_id) VALUES (?, ?)', [data.id, roleId])
    }
    return { success: true }
  })

export const deleteUserFn = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await getDb().execute('DELETE FROM admin_users WHERE id = ?', [data.id])
    return { success: true }
  })
```

- [ ] Create `src/server/fns/roles.ts`:

```ts
import { createServerFn } from '@tanstack/start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'

export type Role = { id: number; name: string; label: string; can_equipes: boolean; can_boutique: boolean; can_alune: boolean; can_actualites: boolean; can_partenaires: boolean }

const roleSchema = z.object({
  name: z.string().min(1), label: z.string().min(1),
  can_equipes: z.boolean(), can_boutique: z.boolean(), can_alune: z.boolean(),
  can_actualites: z.boolean(), can_partenaires: z.boolean(),
})

export const getRolesFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>('SELECT * FROM roles ORDER BY id')
  return rows as Role[]
})

export const createRoleFn = createServerFn({ method: 'POST' })
  .validator(roleSchema)
  .handler(async ({ data }) => {
    const [result] = await getDb().execute<ResultSetHeader>(
      'INSERT INTO roles (name,label,can_equipes,can_boutique,can_alune,can_actualites,can_partenaires) VALUES (?,?,?,?,?,?,?)',
      [data.name, data.label, data.can_equipes, data.can_boutique, data.can_alune, data.can_actualites, data.can_partenaires]
    )
    return { id: result.insertId }
  })

export const updateRoleFn = createServerFn({ method: 'POST' })
  .validator(roleSchema.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    await getDb().execute(
      'UPDATE roles SET name=?,label=?,can_equipes=?,can_boutique=?,can_alune=?,can_actualites=?,can_partenaires=? WHERE id=?',
      [data.name, data.label, data.can_equipes, data.can_boutique, data.can_alune, data.can_actualites, data.can_partenaires, data.id]
    )
    return { success: true }
  })

export const deleteRoleFn = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await getDb().execute('DELETE FROM roles WHERE id = ?', [data.id])
    return { success: true }
  })
```

- [ ] Commit:

```bash
git add src/server/fns/users.ts src/server/fns/roles.ts
git commit -m "feat: add users and roles server functions"
```

---

## Task 12: Admin shared components

**Files:** `src/components/admin/Sidebar.tsx`, `src/components/admin/DataTable.tsx`, `src/components/admin/ConfirmDialog.tsx`

- [ ] Create `src/components/admin/Sidebar.tsx`:

```tsx
import { Link, useLocation } from '@tanstack/react-router'
import { LayoutDashboard, Users, UserCog, Shield, ShoppingBag, Newspaper, Star, Handshake, LogOut } from 'lucide-react'
import { logoutFn } from '@/server/fns/auth'
import { useRouter } from '@tanstack/react-router'

type Permissions = { can_equipes: boolean; can_boutique: boolean; can_alune: boolean; can_actualites: boolean; can_partenaires: boolean; can_users: boolean; can_roles: boolean }
type User = { username: string; is_superadmin: boolean; permissions: Permissions }

export function Sidebar({ user }: { user: User }) {
  const location = useLocation()
  const router = useRouter()

  const links = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, always: true },
    { to: '/admin/equipes', label: 'Équipes', icon: Users, show: user.permissions.can_equipes },
    { to: '/admin/boutique', label: 'Boutique', icon: ShoppingBag, show: user.permissions.can_boutique },
    { to: '/admin/a-la-une', label: 'À la une', icon: Star, show: user.permissions.can_alune },
    { to: '/admin/actualites', label: 'Actualités', icon: Newspaper, show: user.permissions.can_actualites },
    { to: '/admin/partenaires', label: 'Partenaires', icon: Handshake, show: user.permissions.can_partenaires },
    { to: '/admin/users', label: 'Utilisateurs', icon: UserCog, show: user.is_superadmin },
    { to: '/admin/roles', label: 'Rôles', icon: Shield, show: user.is_superadmin },
  ]

  async function handleLogout() {
    await logoutFn()
    router.navigate({ to: '/admin/login' })
  }

  return (
    <aside className="w-64 bg-gray-900 text-white flex flex-col min-h-screen">
      <div className="p-6 border-b border-gray-700">
        <p className="text-xs text-gray-400 uppercase tracking-wider">Odos Volley</p>
        <p className="font-bold text-lg">Back Office</p>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {links.filter(l => l.always || l.show).map(({ to, label, icon: Icon }) => {
          const active = location.pathname === to
          return (
            <Link key={to} to={to}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${active ? 'bg-brand text-white' : 'text-gray-300 hover:bg-gray-800'}`}>
              <Icon size={16} />
              {label}
            </Link>
          )
        })}
      </nav>
      <div className="p-4 border-t border-gray-700">
        <p className="text-xs text-gray-400 mb-2 truncate">{user.username}</p>
        <button onClick={handleLogout}
          className="flex items-center gap-2 text-sm text-gray-300 hover:text-white transition-colors">
          <LogOut size={16} /> Déconnexion
        </button>
      </div>
    </aside>
  )
}
```

- [ ] Create `src/components/admin/ConfirmDialog.tsx`:

```tsx
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

export function ConfirmDialog({ open, onConfirm, onCancel, title, description }: {
  open: boolean; onConfirm: () => void; onCancel: () => void
  title: string; description: string
}) {
  return (
    <Dialog open={open} onOpenChange={v => !v && onCancel()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">{description}</p>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>Annuler</Button>
          <Button variant="destructive" onClick={onConfirm}>Supprimer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

- [ ] Create `src/components/admin/DataTable.tsx`:

```tsx
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Pencil, Trash2 } from 'lucide-react'

type Column<T> = { key: keyof T; label: string; render?: (v: T) => React.ReactNode }

export function DataTable<T extends { id: number }>({ data, columns, onEdit, onDelete }: {
  data: T[]; columns: Column<T>[]
  onEdit: (item: T) => void; onDelete: (item: T) => void
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {columns.map(c => <TableHead key={String(c.key)}>{c.label}</TableHead>)}
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.length === 0 && (
          <TableRow><TableCell colSpan={columns.length + 1} className="text-center text-muted-foreground py-8">Aucun élément</TableCell></TableRow>
        )}
        {data.map(item => (
          <TableRow key={item.id}>
            {columns.map(c => (
              <TableCell key={String(c.key)}>{c.render ? c.render(item) : String(item[c.key] ?? '')}</TableCell>
            ))}
            <TableCell className="text-right">
              <Button variant="ghost" size="icon" onClick={() => onEdit(item)}><Pencil size={16} /></Button>
              <Button variant="ghost" size="icon" onClick={() => onDelete(item)} className="text-destructive"><Trash2 size={16} /></Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
```

- [ ] Commit:

```bash
git add src/components/admin/
git commit -m "feat: add admin shared components"
```

---

## Task 13: Admin layout + login route

**Files:** `src/routes/admin/_layout.tsx`, `src/routes/admin/index.tsx`, `src/routes/admin/login.tsx`

- [ ] Create `src/routes/admin/_layout.tsx`:

```tsx
import { createFileRoute, Outlet, redirect, useRouter } from '@tanstack/react-router'
import { Sidebar } from '@/components/admin/Sidebar'
import { getCurrentUserFn } from '@/server/fns/auth'

export const Route = createFileRoute('/admin/_layout')({
  beforeLoad: async ({ location }) => {
    const pub = ['/admin/login', '/admin/setup']
    if (pub.some(p => location.pathname.startsWith(p))) return { user: null }
    const user = await getCurrentUserFn()
    if (!user) throw redirect({ to: '/admin/login' })
    return { user }
  },
  component: AdminLayout,
})

function AdminLayout() {
  const { user } = Route.useRouteContext()
  const location = Route.useMatch()

  if (!user) return <Outlet />

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar user={user} />
      <main className="flex-1 p-8 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
```

- [ ] Create `src/routes/admin/index.tsx`:

```tsx
import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/admin/')({
  beforeLoad: () => { throw redirect({ to: '/admin/dashboard' }) },
  component: () => null,
})
```

- [ ] Create `src/routes/admin/login.tsx`:

```tsx
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { loginFn, sendEmailOtpFn, verify2faFn, getTotpSetupFn } from '@/server/fns/auth'

export const Route = createFileRoute('/admin/login')({ component: LoginPage })

type Step = 'credentials' | '2fa-choice' | 'totp-setup' | 'totp' | 'email-otp'

function LoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('credentials')
  const [totpEnabled, setTotpEnabled] = useState(false)
  const [qrCode, setQrCode] = useState('')
  const [loading, setLoading] = useState(false)

  const credForm = useForm({ resolver: zodResolver(z.object({ username: z.string().min(1), password: z.string().min(1) })) })
  const codeForm = useForm({ resolver: zodResolver(z.object({ code: z.string().length(6) })) })

  async function onCredentials(values: { username: string; password: string }) {
    setLoading(true)
    try {
      const res = await loginFn({ data: values })
      setTotpEnabled(res.totpEnabled)
      setStep('2fa-choice')
    } catch (e: any) {
      toast.error(e.message)
    } finally { setLoading(false) }
  }

  async function selectTotp() {
    if (!totpEnabled) {
      setLoading(true)
      try {
        const res = await getTotpSetupFn()
        setQrCode(res.qrCode)
        setStep('totp-setup')
      } catch (e: any) { toast.error(e.message) }
      finally { setLoading(false) }
    } else {
      setStep('totp')
    }
  }

  async function selectEmail() {
    setLoading(true)
    try {
      await sendEmailOtpFn()
      setStep('email-otp')
      toast.success('Code envoyé par email')
    } catch (e: any) { toast.error(e.message) }
    finally { setLoading(false) }
  }

  async function onVerify(method: 'totp' | 'email', values: { code: string }) {
    setLoading(true)
    try {
      await verify2faFn({ data: { method, code: values.code } })
      router.navigate({ to: '/admin/dashboard' })
    } catch (e: any) {
      toast.error(e.message)
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <Card className="w-full max-w-md">
        <CardHeader><CardTitle className="text-center">Administration Odos Volley</CardTitle></CardHeader>
        <CardContent>
          {step === 'credentials' && (
            <form onSubmit={credForm.handleSubmit(onCredentials)} className="space-y-4">
              <div><Label>Nom d'utilisateur</Label><Input {...credForm.register('username')} /></div>
              <div><Label>Mot de passe</Label><Input type="password" {...credForm.register('password')} /></div>
              <Button type="submit" className="w-full" disabled={loading}>Connexion</Button>
            </form>
          )}
          {step === '2fa-choice' && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground text-center mb-4">Choisissez votre méthode 2FA</p>
              <Button className="w-full" onClick={selectTotp} disabled={loading}>Authentificateur (TOTP)</Button>
              <Button variant="outline" className="w-full" onClick={selectEmail} disabled={loading}>Code par email</Button>
            </div>
          )}
          {step === 'totp-setup' && (
            <div className="space-y-4">
              <p className="text-sm text-center">Scannez ce QR code avec Google Authenticator ou Authy</p>
              {qrCode && <img src={qrCode} alt="QR TOTP" className="mx-auto w-48 h-48" />}
              <form onSubmit={codeForm.handleSubmit(v => onVerify('totp', v))} className="space-y-4">
                <div><Label>Code à 6 chiffres</Label><Input {...codeForm.register('code')} maxLength={6} className="text-center text-2xl tracking-widest" /></div>
                <Button type="submit" className="w-full" disabled={loading}>Valider</Button>
              </form>
            </div>
          )}
          {step === 'totp' && (
            <form onSubmit={codeForm.handleSubmit(v => onVerify('totp', v))} className="space-y-4">
              <div><Label>Code TOTP</Label><Input {...codeForm.register('code')} maxLength={6} className="text-center text-2xl tracking-widest" /></div>
              <Button type="submit" className="w-full" disabled={loading}>Valider</Button>
            </form>
          )}
          {step === 'email-otp' && (
            <form onSubmit={codeForm.handleSubmit(v => onVerify('email', v))} className="space-y-4">
              <p className="text-sm text-muted-foreground text-center">Code envoyé à votre adresse email</p>
              <div><Label>Code à 6 chiffres</Label><Input {...codeForm.register('code')} maxLength={6} className="text-center text-2xl tracking-widest" /></div>
              <Button type="submit" className="w-full" disabled={loading}>Valider</Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] Commit:

```bash
git add src/routes/admin/
git commit -m "feat: add admin layout and login page"
```

---

## Task 14: Setup + Dashboard routes

**Files:** `src/routes/admin/setup.tsx`, `src/routes/admin/dashboard.tsx`

- [ ] Create `src/routes/admin/setup.tsx`:

```tsx
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { useState } from 'react'
import { setupAdminFn } from '@/server/fns/setup'

export const Route = createFileRoute('/admin/setup')({ component: SetupPage })

const schema = z.object({ token: z.string().min(1), username: z.string().min(3), password: z.string().min(8), email: z.string().email() })

function SetupPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const form = useForm({ resolver: zodResolver(schema) })

  async function onSubmit(values: z.infer<typeof schema>) {
    setLoading(true)
    try {
      await setupAdminFn({ data: values })
      toast.success('Superadmin créé, vous pouvez vous connecter')
      router.navigate({ to: '/admin/login' })
    } catch (e: any) {
      toast.error(e.message)
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <Card className="w-full max-w-md">
        <CardHeader><CardTitle>Initialisation du back office</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div><Label>Token de setup</Label><Input type="password" {...form.register('token')} /></div>
            <div><Label>Nom d'utilisateur</Label><Input {...form.register('username')} /></div>
            <div><Label>Mot de passe</Label><Input type="password" {...form.register('password')} /></div>
            <div><Label>Email</Label><Input type="email" {...form.register('email')} /></div>
            <Button type="submit" className="w-full" disabled={loading}>Créer le superadmin</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] Create `src/routes/admin/dashboard.tsx`:

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/start'
import { getDb } from '@/server/db'
import type { RowDataPacket } from 'mysql2'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, ShoppingBag, Star, Newspaper, Handshake } from 'lucide-react'

const getStatsFn = createServerFn({ method: 'GET' }).handler(async () => {
  const db = getDb()
  const counts = await Promise.all([
    db.execute<RowDataPacket[]>('SELECT COUNT(*) as c FROM equipes'),
    db.execute<RowDataPacket[]>('SELECT COUNT(*) as c FROM produits'),
    db.execute<RowDataPacket[]>('SELECT COUNT(*) as c FROM a_la_une'),
    db.execute<RowDataPacket[]>('SELECT COUNT(*) as c FROM actualites'),
    db.execute<RowDataPacket[]>('SELECT COUNT(*) as c FROM partenaires'),
  ])
  return {
    equipes: Number((counts[0][0] as any)[0].c),
    produits: Number((counts[1][0] as any)[0].c),
    alune: Number((counts[2][0] as any)[0].c),
    actualites: Number((counts[3][0] as any)[0].c),
    partenaires: Number((counts[4][0] as any)[0].c),
  }
})

export const Route = createFileRoute('/admin/dashboard')({
  loader: async () => getStatsFn(),
  component: DashboardPage,
})

function DashboardPage() {
  const stats = Route.useLoaderData()
  const cards = [
    { label: 'Équipes', value: stats.equipes, icon: Users, href: '/admin/equipes' },
    { label: 'Produits', value: stats.produits, icon: ShoppingBag, href: '/admin/boutique' },
    { label: 'À la une', value: stats.alune, icon: Star, href: '/admin/a-la-une' },
    { label: 'Actualités', value: stats.actualites, icon: Newspaper, href: '/admin/actualites' },
    { label: 'Partenaires', value: stats.partenaires, icon: Handshake, href: '/admin/partenaires' },
  ]
  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
              <Icon size={18} className="text-muted-foreground" />
            </CardHeader>
            <CardContent><p className="text-3xl font-bold">{value}</p></CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
```

- [ ] Commit:

```bash
git add src/routes/admin/setup.tsx src/routes/admin/dashboard.tsx
git commit -m "feat: add setup and dashboard pages"
```

---

## Task 15: Admin CRUD pages — Équipes + Boutique

**Files:** `src/routes/admin/equipes.tsx`, `src/routes/admin/boutique.tsx`

- [ ] Create `src/routes/admin/equipes.tsx`:

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { DataTable } from '@/components/admin/DataTable'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { getEquipesFn, createEquipeFn, updateEquipeFn, deleteEquipeFn, type Equipe } from '@/server/fns/equipes'

const schema = z.object({
  name: z.string().min(1,'Requis'), category: z.string().min(1,'Requis'),
  coach: z.string(), location: z.string(), days: z.string(), hours: z.string(), description: z.string(),
})

export const Route = createFileRoute('/admin/equipes')({
  loader: () => getEquipesFn(),
  component: EquipesAdmin,
})

function EquipesAdmin() {
  const initialData = Route.useLoaderData()
  const [items, setItems] = useState<Equipe[]>(initialData)
  const [editing, setEditing] = useState<Equipe | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Equipe | null>(null)

  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })

  function openCreate() { form.reset({ name:'',category:'',coach:'',location:'',days:'',hours:'',description:'' }); setCreating(true) }
  function openEdit(item: Equipe) { form.reset(item); setEditing(item) }

  async function onSubmit(values: z.infer<typeof schema>) {
    try {
      if (editing) {
        await updateEquipeFn({ data: { ...values, id: editing.id } })
        setItems(items.map(i => i.id === editing.id ? { ...i, ...values } : i))
        toast.success('Équipe mise à jour')
        setEditing(null)
      } else {
        const { id } = await createEquipeFn({ data: values })
        setItems([...items, { id, ...values }])
        toast.success('Équipe créée')
        setCreating(false)
      }
    } catch (e: any) { toast.error(e.message) }
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deleteEquipeFn({ data: { id: deleteTarget.id } })
      setItems(items.filter(i => i.id !== deleteTarget.id))
      toast.success('Équipe supprimée')
      setDeleteTarget(null)
    } catch (e: any) { toast.error(e.message) }
  }

  const EquipeForm = () => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Nom</Label><Input {...form.register('name')} /></div>
        <div><Label>Catégorie</Label><Input {...form.register('category')} /></div>
        <div><Label>Coach</Label><Input {...form.register('coach')} /></div>
        <div><Label>Gymnase</Label><Input {...form.register('location')} /></div>
        <div><Label>Jours</Label><Input {...form.register('days')} /></div>
        <div><Label>Horaires</Label><Input {...form.register('hours')} /></div>
      </div>
      <div><Label>Description</Label><Textarea {...form.register('description')} /></div>
      <Button type="submit" className="w-full">{editing ? 'Mettre à jour' : 'Créer'}</Button>
    </form>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Équipes</h1>
        <Button onClick={openCreate}>+ Ajouter</Button>
      </div>
      <DataTable data={items} columns={[{ key:'name', label:'Nom' }, { key:'category', label:'Catégorie' }, { key:'coach', label:'Coach' }, { key:'days', label:'Jours' }]} onEdit={openEdit} onDelete={setDeleteTarget} />
      <Dialog open={creating} onOpenChange={v => !v && setCreating(false)}>
        <DialogContent><DialogHeader><DialogTitle>Nouvelle équipe</DialogTitle></DialogHeader><EquipeForm /></DialogContent>
      </Dialog>
      <Dialog open={!!editing} onOpenChange={v => !v && setEditing(null)}>
        <DialogContent><DialogHeader><DialogTitle>Modifier l'équipe</DialogTitle></DialogHeader><EquipeForm /></DialogContent>
      </Dialog>
      <ConfirmDialog open={!!deleteTarget} title="Supprimer l'équipe" description={`Supprimer "${deleteTarget?.name}" ?`} onConfirm={onDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
```

- [ ] Create `src/routes/admin/boutique.tsx`:

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { DataTable } from '@/components/admin/DataTable'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { getProduitsFn, createProduitFn, updateProduitFn, deleteProduitFn, type Produit } from '@/server/fns/boutique'

const schema = z.object({ name: z.string().min(1,'Requis'), price: z.coerce.number().positive('Prix invalide'), description: z.string() })

export const Route = createFileRoute('/admin/boutique')({
  loader: () => getProduitsFn(),
  component: BoutiqueAdmin,
})

function BoutiqueAdmin() {
  const initialData = Route.useLoaderData()
  const [items, setItems] = useState<Produit[]>(initialData)
  const [editing, setEditing] = useState<Produit | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Produit | null>(null)

  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })

  function openCreate() { form.reset({ name:'', price: 0, description:'' }); setCreating(true) }
  function openEdit(item: Produit) { form.reset(item); setEditing(item) }

  async function onSubmit(values: z.infer<typeof schema>) {
    try {
      if (editing) {
        await updateProduitFn({ data: { ...values, id: editing.id } })
        setItems(items.map(i => i.id === editing.id ? { ...i, ...values } : i))
        toast.success('Produit mis à jour')
        setEditing(null)
      } else {
        const { id } = await createProduitFn({ data: values })
        setItems([...items, { id, ...values }])
        toast.success('Produit créé')
        setCreating(false)
      }
    } catch (e: any) { toast.error(e.message) }
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deleteProduitFn({ data: { id: deleteTarget.id } })
      setItems(items.filter(i => i.id !== deleteTarget.id))
      toast.success('Produit supprimé')
      setDeleteTarget(null)
    } catch (e: any) { toast.error(e.message) }
  }

  const ProduitForm = () => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      <div><Label>Nom</Label><Input {...form.register('name')} /></div>
      <div><Label>Prix (€)</Label><Input type="number" step="0.01" {...form.register('price')} /></div>
      <div><Label>Description</Label><Textarea {...form.register('description')} /></div>
      <Button type="submit" className="w-full">{editing ? 'Mettre à jour' : 'Créer'}</Button>
    </form>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Boutique</h1>
        <Button onClick={openCreate}>+ Ajouter</Button>
      </div>
      <DataTable data={items} columns={[{ key:'name', label:'Nom' }, { key:'price', label:'Prix', render: i => `${i.price} €` }, { key:'description', label:'Description' }]} onEdit={openEdit} onDelete={setDeleteTarget} />
      <Dialog open={creating} onOpenChange={v => !v && setCreating(false)}>
        <DialogContent><DialogHeader><DialogTitle>Nouveau produit</DialogTitle></DialogHeader><ProduitForm /></DialogContent>
      </Dialog>
      <Dialog open={!!editing} onOpenChange={v => !v && setEditing(null)}>
        <DialogContent><DialogHeader><DialogTitle>Modifier le produit</DialogTitle></DialogHeader><ProduitForm /></DialogContent>
      </Dialog>
      <ConfirmDialog open={!!deleteTarget} title="Supprimer le produit" description={`Supprimer "${deleteTarget?.name}" ?`} onConfirm={onDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
```

- [ ] Commit:

```bash
git add src/routes/admin/equipes.tsx src/routes/admin/boutique.tsx
git commit -m "feat: add equipes and boutique admin CRUD pages"
```

---

## Task 16: Admin CRUD pages — À la une + Actualités + Partenaires

**Files:** `src/routes/admin/a-la-une.tsx`, `src/routes/admin/actualites.tsx`, `src/routes/admin/partenaires.tsx`

- [ ] Create `src/routes/admin/a-la-une.tsx`:

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { DataTable } from '@/components/admin/DataTable'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { getAlaUneFn, createAlaUneFn, updateAlaUneFn, deleteAlaUneFn, type AlaUne } from '@/server/fns/alune'

const schema = z.object({ tag: z.string(), title: z.string().min(1,'Requis'), subtitle: z.string(), color: z.enum(['red','blue']) })

export const Route = createFileRoute('/admin/a-la-une')({ loader: () => getAlaUneFn(), component: AlaUneAdmin })

function AlaUneAdmin() {
  const initialData = Route.useLoaderData()
  const [items, setItems] = useState<AlaUne[]>(initialData)
  const [editing, setEditing] = useState<AlaUne | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<AlaUne | null>(null)
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })

  function openCreate() { form.reset({ tag:'', title:'', subtitle:'', color:'blue' }); setCreating(true) }
  function openEdit(item: AlaUne) { form.reset(item); setEditing(item) }

  async function onSubmit(values: z.infer<typeof schema>) {
    try {
      if (editing) {
        await updateAlaUneFn({ data: { ...values, id: editing.id } })
        setItems(items.map(i => i.id === editing.id ? { ...i, ...values } : i))
        toast.success('Mis à jour'); setEditing(null)
      } else {
        const { id } = await createAlaUneFn({ data: values })
        setItems([...items, { id, ...values }])
        toast.success('Créé'); setCreating(false)
      }
    } catch (e: any) { toast.error(e.message) }
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deleteAlaUneFn({ data: { id: deleteTarget.id } })
      setItems(items.filter(i => i.id !== deleteTarget.id))
      toast.success('Supprimé'); setDeleteTarget(null)
    } catch (e: any) { toast.error(e.message) }
  }

  const ItemForm = () => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      <div><Label>Tag</Label><Input {...form.register('tag')} placeholder="Prochain match" /></div>
      <div><Label>Titre</Label><Input {...form.register('title')} /></div>
      <div><Label>Sous-titre</Label><Input {...form.register('subtitle')} /></div>
      <div>
        <Label>Couleur</Label>
        <Select defaultValue={form.getValues('color')} onValueChange={v => form.setValue('color', v as 'red'|'blue')}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="blue">Bleu</SelectItem><SelectItem value="red">Rouge</SelectItem></SelectContent>
        </Select>
      </div>
      <Button type="submit" className="w-full">{editing ? 'Mettre à jour' : 'Créer'}</Button>
    </form>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-6"><h1 className="text-2xl font-bold">À la une</h1><Button onClick={openCreate}>+ Ajouter</Button></div>
      <DataTable data={items} columns={[{ key:'tag', label:'Tag' }, { key:'title', label:'Titre' }, { key:'color', label:'Couleur' }]} onEdit={openEdit} onDelete={setDeleteTarget} />
      <Dialog open={creating} onOpenChange={v => !v && setCreating(false)}><DialogContent><DialogHeader><DialogTitle>Nouveau à la une</DialogTitle></DialogHeader><ItemForm /></DialogContent></Dialog>
      <Dialog open={!!editing} onOpenChange={v => !v && setEditing(null)}><DialogContent><DialogHeader><DialogTitle>Modifier</DialogTitle></DialogHeader><ItemForm /></DialogContent></Dialog>
      <ConfirmDialog open={!!deleteTarget} title="Supprimer" description={`Supprimer "${deleteTarget?.title}" ?`} onConfirm={onDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
```

- [ ] Create `src/routes/admin/actualites.tsx`:

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { DataTable } from '@/components/admin/DataTable'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { getActualitesFn, createActualiteFn, updateActualiteFn, deleteActualiteFn, type Actualite } from '@/server/fns/actualites'

const schema = z.object({ title: z.string().min(1,'Requis'), date: z.string().min(1,'Requis'), excerpt: z.string(), image_type: z.enum(['team','training','ball']) })

export const Route = createFileRoute('/admin/actualites')({ loader: () => getActualitesFn(), component: ActualitesAdmin })

function ActualitesAdmin() {
  const initialData = Route.useLoaderData()
  const [items, setItems] = useState<Actualite[]>(initialData)
  const [editing, setEditing] = useState<Actualite | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Actualite | null>(null)
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })

  function openCreate() { form.reset({ title:'', date: new Date().toISOString().split('T')[0], excerpt:'', image_type:'ball' }); setCreating(true) }
  function openEdit(item: Actualite) { form.reset({ ...item, date: String(item.date).split('T')[0] }); setEditing(item) }

  async function onSubmit(values: z.infer<typeof schema>) {
    try {
      if (editing) {
        await updateActualiteFn({ data: { ...values, id: editing.id } })
        setItems(items.map(i => i.id === editing.id ? { ...i, ...values } : i))
        toast.success('Mis à jour'); setEditing(null)
      } else {
        const { id } = await createActualiteFn({ data: values })
        setItems([{ id, ...values }, ...items])
        toast.success('Créée'); setCreating(false)
      }
    } catch (e: any) { toast.error(e.message) }
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deleteActualiteFn({ data: { id: deleteTarget.id } })
      setItems(items.filter(i => i.id !== deleteTarget.id))
      toast.success('Supprimée'); setDeleteTarget(null)
    } catch (e: any) { toast.error(e.message) }
  }

  const ItemForm = () => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      <div><Label>Titre</Label><Input {...form.register('title')} /></div>
      <div><Label>Date</Label><Input type="date" {...form.register('date')} /></div>
      <div><Label>Extrait</Label><Textarea {...form.register('excerpt')} /></div>
      <div>
        <Label>Image</Label>
        <Select defaultValue={form.getValues('image_type')} onValueChange={v => form.setValue('image_type', v as any)}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="team">Équipe</SelectItem>
            <SelectItem value="training">Entraînement</SelectItem>
            <SelectItem value="ball">Ballon</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" className="w-full">{editing ? 'Mettre à jour' : 'Créer'}</Button>
    </form>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-6"><h1 className="text-2xl font-bold">Actualités</h1><Button onClick={openCreate}>+ Ajouter</Button></div>
      <DataTable data={items} columns={[{ key:'title', label:'Titre' }, { key:'date', label:'Date', render: i => String(i.date).split('T')[0] }, { key:'image_type', label:'Image' }]} onEdit={openEdit} onDelete={setDeleteTarget} />
      <Dialog open={creating} onOpenChange={v => !v && setCreating(false)}><DialogContent><DialogHeader><DialogTitle>Nouvelle actualité</DialogTitle></DialogHeader><ItemForm /></DialogContent></Dialog>
      <Dialog open={!!editing} onOpenChange={v => !v && setEditing(null)}><DialogContent><DialogHeader><DialogTitle>Modifier</DialogTitle></DialogHeader><ItemForm /></DialogContent></Dialog>
      <ConfirmDialog open={!!deleteTarget} title="Supprimer l'actualité" description={`Supprimer "${deleteTarget?.title}" ?`} onConfirm={onDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
```

- [ ] Create `src/routes/admin/partenaires.tsx`:

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { DataTable } from '@/components/admin/DataTable'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { getPartenairesFn, createPartenaireFn, updatePartenaireFn, deletePartenaireFn, type Partenaire } from '@/server/fns/partenaires'

const schema = z.object({ name: z.string().min(1,'Requis'), description: z.string(), url: z.string() })

export const Route = createFileRoute('/admin/partenaires')({ loader: () => getPartenairesFn(), component: PartenairesAdmin })

function PartenairesAdmin() {
  const initialData = Route.useLoaderData()
  const [items, setItems] = useState<Partenaire[]>(initialData)
  const [editing, setEditing] = useState<Partenaire | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Partenaire | null>(null)
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })

  function openCreate() { form.reset({ name:'', description:'', url:'' }); setCreating(true) }
  function openEdit(item: Partenaire) { form.reset(item); setEditing(item) }

  async function onSubmit(values: z.infer<typeof schema>) {
    try {
      if (editing) {
        await updatePartenaireFn({ data: { ...values, id: editing.id } })
        setItems(items.map(i => i.id === editing.id ? { ...i, ...values } : i))
        toast.success('Mis à jour'); setEditing(null)
      } else {
        const { id } = await createPartenaireFn({ data: values })
        setItems([...items, { id, ...values }])
        toast.success('Créé'); setCreating(false)
      }
    } catch (e: any) { toast.error(e.message) }
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deletePartenaireFn({ data: { id: deleteTarget.id } })
      setItems(items.filter(i => i.id !== deleteTarget.id))
      toast.success('Supprimé'); setDeleteTarget(null)
    } catch (e: any) { toast.error(e.message) }
  }

  const ItemForm = () => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      <div><Label>Nom</Label><Input {...form.register('name')} /></div>
      <div><Label>Description</Label><Textarea {...form.register('description')} /></div>
      <div><Label>URL</Label><Input {...form.register('url')} placeholder="https://..." /></div>
      <Button type="submit" className="w-full">{editing ? 'Mettre à jour' : 'Créer'}</Button>
    </form>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-6"><h1 className="text-2xl font-bold">Partenaires</h1><Button onClick={openCreate}>+ Ajouter</Button></div>
      <DataTable data={items} columns={[{ key:'name', label:'Nom' }, { key:'description', label:'Description' }, { key:'url', label:'URL' }]} onEdit={openEdit} onDelete={setDeleteTarget} />
      <Dialog open={creating} onOpenChange={v => !v && setCreating(false)}><DialogContent><DialogHeader><DialogTitle>Nouveau partenaire</DialogTitle></DialogHeader><ItemForm /></DialogContent></Dialog>
      <Dialog open={!!editing} onOpenChange={v => !v && setEditing(null)}><DialogContent><DialogHeader><DialogTitle>Modifier</DialogTitle></DialogHeader><ItemForm /></DialogContent></Dialog>
      <ConfirmDialog open={!!deleteTarget} title="Supprimer le partenaire" description={`Supprimer "${deleteTarget?.name}" ?`} onConfirm={onDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
```

- [ ] Commit:

```bash
git add src/routes/admin/a-la-une.tsx src/routes/admin/actualites.tsx src/routes/admin/partenaires.tsx
git commit -m "feat: add a-la-une, actualites, partenaires admin pages"
```

---

## Task 17: Admin Users + Roles pages

**Files:** `src/routes/admin/users.tsx`, `src/routes/admin/roles.tsx`

- [ ] Create `src/routes/admin/users.tsx`:

```tsx
import { createFileRoute, redirect } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { DataTable } from '@/components/admin/DataTable'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { getUsersFn, createUserFn, updateUserFn, deleteUserFn, type AdminUser } from '@/server/fns/users'
import { getRolesFn, type Role } from '@/server/fns/roles'
import { getCurrentUserFn } from '@/server/fns/auth'

export const Route = createFileRoute('/admin/users')({
  beforeLoad: async () => {
    const me = await getCurrentUserFn()
    if (!me?.is_superadmin) throw redirect({ to: '/admin/dashboard' })
  },
  loader: async () => ({ users: await getUsersFn(), roles: await getRolesFn() }),
  component: UsersAdmin,
})

const createSchema = z.object({ username: z.string().min(3), password: z.string().min(8), email: z.string().email(), is_superadmin: z.boolean().default(false), roleIds: z.array(z.number()).default([]) })
const editSchema = createSchema.extend({ password: z.string().optional() })

function UsersAdmin() {
  const { users: initialUsers, roles } = Route.useLoaderData()
  const [items, setItems] = useState<AdminUser[]>(initialUsers)
  const [editing, setEditing] = useState<AdminUser | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null)
  const form = useForm<any>({ resolver: zodResolver(creating ? createSchema : editSchema) })

  function openCreate() { form.reset({ username:'', password:'', email:'', is_superadmin: false, roleIds:[] }); setCreating(true) }
  function openEdit(item: AdminUser) { form.reset({ ...item, password: '' }); setEditing(item) }

  async function onSubmit(values: any) {
    try {
      if (editing) {
        await updateUserFn({ data: { ...values, id: editing.id } })
        setItems(items.map(i => i.id === editing.id ? { ...i, ...values } : i))
        toast.success('Utilisateur mis à jour'); setEditing(null)
      } else {
        const { id } = await createUserFn({ data: values })
        setItems([...items, { id, ...values, totp_enabled: false }])
        toast.success('Utilisateur créé'); setCreating(false)
      }
    } catch (e: any) { toast.error(e.message) }
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deleteUserFn({ data: { id: deleteTarget.id } })
      setItems(items.filter(i => i.id !== deleteTarget.id))
      toast.success('Supprimé'); setDeleteTarget(null)
    } catch (e: any) { toast.error(e.message) }
  }

  const UserForm = () => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      <div><Label>Nom d'utilisateur</Label><Input {...form.register('username')} /></div>
      <div><Label>{editing ? 'Nouveau mot de passe (laisser vide pour ne pas changer)' : 'Mot de passe'}</Label><Input type="password" {...form.register('password')} /></div>
      <div><Label>Email</Label><Input type="email" {...form.register('email')} /></div>
      <div className="flex items-center gap-2">
        <Controller name="is_superadmin" control={form.control} render={({ field }) => <Checkbox checked={field.value} onCheckedChange={field.onChange} />} />
        <Label>Superadmin</Label>
      </div>
      <div>
        <Label className="mb-2 block">Rôles</Label>
        <div className="space-y-2">
          {roles.map((role: Role) => (
            <div key={role.id} className="flex items-center gap-2">
              <Controller name="roleIds" control={form.control} render={({ field }) => (
                <Checkbox
                  checked={field.value?.includes(role.id)}
                  onCheckedChange={checked => field.onChange(checked ? [...(field.value||[]), role.id] : field.value.filter((id: number) => id !== role.id))}
                />
              )} />
              <Label>{role.label}</Label>
            </div>
          ))}
        </div>
      </div>
      <Button type="submit" className="w-full">{editing ? 'Mettre à jour' : 'Créer'}</Button>
    </form>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-6"><h1 className="text-2xl font-bold">Utilisateurs</h1><Button onClick={openCreate}>+ Ajouter</Button></div>
      <DataTable
        data={items}
        columns={[
          { key:'username', label:'Nom' },
          { key:'email', label:'Email' },
          { key:'is_superadmin', label:'Rôle', render: i => i.is_superadmin ? <Badge>Superadmin</Badge> : <Badge variant="secondary">{i.roles.length} rôle(s)</Badge> },
        ]}
        onEdit={openEdit} onDelete={setDeleteTarget}
      />
      <Dialog open={creating} onOpenChange={v => !v && setCreating(false)}><DialogContent><DialogHeader><DialogTitle>Nouvel utilisateur</DialogTitle></DialogHeader><UserForm /></DialogContent></Dialog>
      <Dialog open={!!editing} onOpenChange={v => !v && setEditing(null)}><DialogContent><DialogHeader><DialogTitle>Modifier l'utilisateur</DialogTitle></DialogHeader><UserForm /></DialogContent></Dialog>
      <ConfirmDialog open={!!deleteTarget} title="Supprimer l'utilisateur" description={`Supprimer "${deleteTarget?.username}" ?`} onConfirm={onDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
```

- [ ] Create `src/routes/admin/roles.tsx`:

```tsx
import { createFileRoute, redirect } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { DataTable } from '@/components/admin/DataTable'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { getRolesFn, createRoleFn, updateRoleFn, deleteRoleFn, type Role } from '@/server/fns/roles'
import { getCurrentUserFn } from '@/server/fns/auth'

export const Route = createFileRoute('/admin/roles')({
  beforeLoad: async () => {
    const me = await getCurrentUserFn()
    if (!me?.is_superadmin) throw redirect({ to: '/admin/dashboard' })
  },
  loader: () => getRolesFn(),
  component: RolesAdmin,
})

const schema = z.object({
  name: z.string().min(1,'Requis').regex(/^[a-z_]+$/, 'Minuscules et _ uniquement'),
  label: z.string().min(1,'Requis'),
  can_equipes: z.boolean(), can_boutique: z.boolean(), can_alune: z.boolean(),
  can_actualites: z.boolean(), can_partenaires: z.boolean(),
})

const PERMS: { key: keyof z.infer<typeof schema>; label: string }[] = [
  { key: 'can_equipes', label: 'Équipes' },
  { key: 'can_boutique', label: 'Boutique' },
  { key: 'can_alune', label: 'À la une' },
  { key: 'can_actualites', label: 'Actualités' },
  { key: 'can_partenaires', label: 'Partenaires' },
]

function RolesAdmin() {
  const initialData = Route.useLoaderData()
  const [items, setItems] = useState<Role[]>(initialData)
  const [editing, setEditing] = useState<Role | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null)
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })

  function openCreate() { form.reset({ name:'', label:'', can_equipes:false, can_boutique:false, can_alune:false, can_actualites:false, can_partenaires:false }); setCreating(true) }
  function openEdit(item: Role) { form.reset(item); setEditing(item) }

  async function onSubmit(values: z.infer<typeof schema>) {
    try {
      if (editing) {
        await updateRoleFn({ data: { ...values, id: editing.id } })
        setItems(items.map(i => i.id === editing.id ? { ...i, ...values } : i))
        toast.success('Rôle mis à jour'); setEditing(null)
      } else {
        const { id } = await createRoleFn({ data: values })
        setItems([...items, { id, ...values }])
        toast.success('Rôle créé'); setCreating(false)
      }
    } catch (e: any) { toast.error(e.message) }
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deleteRoleFn({ data: { id: deleteTarget.id } })
      setItems(items.filter(i => i.id !== deleteTarget.id))
      toast.success('Supprimé'); setDeleteTarget(null)
    } catch (e: any) { toast.error(e.message) }
  }

  const RoleForm = () => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      <div><Label>Identifiant (slug)</Label><Input {...form.register('name')} placeholder="responsable_equipes" /></div>
      <div><Label>Nom affiché</Label><Input {...form.register('label')} placeholder="Responsable équipes" /></div>
      <div>
        <Label className="mb-2 block">Permissions</Label>
        <div className="grid grid-cols-2 gap-2">
          {PERMS.map(p => (
            <div key={p.key} className="flex items-center gap-2">
              <Controller name={p.key} control={form.control} render={({ field }) => <Checkbox checked={Boolean(field.value)} onCheckedChange={field.onChange} />} />
              <Label>{p.label}</Label>
            </div>
          ))}
        </div>
      </div>
      <Button type="submit" className="w-full">{editing ? 'Mettre à jour' : 'Créer'}</Button>
    </form>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-6"><h1 className="text-2xl font-bold">Rôles</h1><Button onClick={openCreate}>+ Ajouter</Button></div>
      <DataTable
        data={items}
        columns={[
          { key:'label', label:'Nom' },
          { key:'name', label:'Slug' },
          { key:'can_equipes', label:'Permissions', render: i => {
            const perms = ['can_equipes','can_boutique','can_alune','can_actualites','can_partenaires'] as const
            const active = perms.filter(p => i[p])
            return active.length ? active.map(p => p.replace('can_','')).join(', ') : 'Aucune'
          }},
        ]}
        onEdit={openEdit} onDelete={setDeleteTarget}
      />
      <Dialog open={creating} onOpenChange={v => !v && setCreating(false)}><DialogContent><DialogHeader><DialogTitle>Nouveau rôle</DialogTitle></DialogHeader><RoleForm /></DialogContent></Dialog>
      <Dialog open={!!editing} onOpenChange={v => !v && setEditing(null)}><DialogContent><DialogHeader><DialogTitle>Modifier le rôle</DialogTitle></DialogHeader><RoleForm /></DialogContent></Dialog>
      <ConfirmDialog open={!!deleteTarget} title="Supprimer le rôle" description={`Supprimer "${deleteTarget?.label}" ?`} onConfirm={onDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
```

- [ ] Commit:

```bash
git add src/routes/admin/users.tsx src/routes/admin/roles.tsx
git commit -m "feat: add users and roles admin pages"
```

---

## Task 18: Update public routes to read from DB

**Files:** `src/routes/equipes.tsx`, `src/routes/boutique.tsx`, `src/routes/actualites.tsx`, `src/routes/a-la-une.tsx`, `src/routes/partenaires.tsx`

- [ ] Update `src/routes/equipes.tsx` — replace `import { teams, teamCategories } from "@/data/site"` and static use with loader:

At the top of the file, replace the site.ts import and add a loader. Change:
```ts
import { teams, teamCategories } from "@/data/site";
```
To:
```ts
import { getEquipesFn } from "@/server/fns/equipes"

const teamCategories = ["Seniors","Juniors","Cadets","Minimes","Loisirs","Féminines","Masculines"] as const
```

Add loader to the Route definition:
```ts
export const Route = createFileRoute("/equipes")({
  loader: () => getEquipesFn(),
  head: () => ({ /* existing head */ }),
  component: EquipesPage,
});
```

In `EquipesPage`, replace `const [filter, setFilter] = useState<string>("Toutes")` section — add loader data:
```tsx
function EquipesPage() {
  const teams = Route.useLoaderData()
  const [filter, setFilter] = useState<string>("Toutes");
  const filtered = filter === "Toutes" ? teams : teams.filter((t) => t.category === filter);
  // rest unchanged
```

- [ ] Update `src/routes/boutique.tsx` — replace `import { products } from "@/data/site"`:

```ts
import { getProduitsFn } from "@/server/fns/boutique"
```

Add loader and use `Route.useLoaderData()` for products. Update price display from `product.price` (was string like "49 €") to `${produit.price} €`.

- [ ] Update `src/routes/actualites.tsx` — replace `import { news } from "@/data/site"`:

```ts
import { getActualitesFn } from "@/server/fns/actualites"
```

Add loader and use `Route.useLoaderData()`. Update date display: `String(a.date).split('T')[0]`.

- [ ] Update `src/routes/a-la-une.tsx` — replace `import { highlights } from "@/data/site"`:

```ts
import { getAlaUneFn } from "@/server/fns/alune"
```

Add loader, use `Route.useLoaderData()`.

- [ ] Update `src/routes/partenaires.tsx` — replace `import { partners } from "@/data/site"`:

```ts
import { getPartenairesFn } from "@/server/fns/partenaires"
```

Add loader, use `Route.useLoaderData()`.

- [ ] Commit:

```bash
git add src/routes/equipes.tsx src/routes/boutique.tsx src/routes/actualites.tsx src/routes/a-la-une.tsx src/routes/partenaires.tsx
git commit -m "feat: update public routes to read from database"
```

---

## Task 19: Restart + verify

- [ ] Rebuild and restart container:

```bash
cd /mnt/docker-volumes/nodejs/sites/odos-volley
docker compose down && docker compose up -d --build
```

- [ ] Wait for startup and check logs:

```bash
docker logs odos-volley-app --tail 50 -f
```

Expected: `[migrate] All tables ready`, `[seed] Database seeded`, no errors.

- [ ] Visit `/admin/setup` at `https://api.alex2-server.fr/sites/odos-volley/admin/setup` — create the superadmin with the `ADMIN_SETUP_TOKEN` from `.env`.

- [ ] Visit `/admin/login`, log in, complete TOTP setup by scanning QR code with Google Authenticator.

- [ ] Verify each admin section loads and CRUD works: équipes, boutique, à la une, actualités, partenaires.

- [ ] Verify `/admin/users` and `/admin/roles` are only accessible as superadmin.

- [ ] Verify public routes (`/equipes`, `/boutique`, etc.) still display correctly from DB data.

- [ ] Commit any fixes needed.

---

## Notes

- **SMTP email OTP** : if `SMTP_HOST` is empty in `.env`, the OTP code is logged to console instead of being sent. Fill SMTP vars when email provider is ready.
- **JWT_SECRET** : generate a random 64-char string for production, e.g. `openssl rand -hex 32`.
- **ADMIN_SETUP_TOKEN** : use once to create the first superadmin, then can be removed from `.env`.
- **Homepage** (`src/routes/index.tsx`) also imports from `site.ts` for preview sections — update separately once confirmed all other routes work.
