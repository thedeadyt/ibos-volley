# Inscription & Tarifs par équipe — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ajouter une colonne `price` sur `equipes`, une table `settings`, une page publique `/inscription` affichant les tarifs par équipe, et une page admin `/admin/tarifs` pour les modifier.

**Architecture:** Server functions dans `tarifs.ts`, migrations dans `migrate.ts`. Page publique SSR avec loader TanStack Router. Page admin avec table inline + Dialog react-hook-form, section paramètres pour l'URL fédération. Sidebar admin mise à jour.

**Tech Stack:** TanStack Start/Router, MySQL2, react-hook-form, Zod, Tailwind CSS v4, shadcn/ui (Input, Dialog, Label, Button, Card), Lucide icons, Vitest.

---

## Fichiers

| Fichier | Action |
|---|---|
| `src/server/migrate.ts` | Modifier — ajouter migrations `price` + `settings` |
| `src/server/fns/tarifs.ts` | Créer — 4 server functions |
| `src/server/__tests__/tarifs.test.ts` | Créer — tests validation Zod |
| `src/routes/admin/tarifs.tsx` | Créer — page admin |
| `src/components/admin/Sidebar.tsx` | Modifier — ajouter entrée Tarifs |
| `src/routes/inscription.tsx` | Créer — page publique |

---

## Task 1 : Migrations BDD

**Files:**
- Modify: `src/server/migrate.ts`

- [ ] **Ajouter les deux migrations à la fin de `runMigrations()`**, juste avant le `console.log` final :

```ts
// Dans src/server/migrate.ts, avant console.log('[migrate] All tables ready')

await db.execute(`ALTER TABLE equipes ADD COLUMN IF NOT EXISTS price DECIMAL(10,2) NULL`)

await db.execute(`CREATE TABLE IF NOT EXISTS settings (
  \`key\` VARCHAR(100) PRIMARY KEY,
  value TEXT
)`)
```

- [ ] **Appliquer les migrations** en redémarrant le container (les migrations tournent au démarrage) :

```bash
docker restart odos-volley-app
```

Attendre ~5 secondes puis vérifier :

```bash
docker logs odos-volley-app --tail 20
```

Attendu : `[migrate] All tables ready` sans erreur.

- [ ] **Vérifier les colonnes en base :**

```bash
docker exec odos-volley-app sh -c "node -e \"
const mysql = require('mysql2/promise');
mysql.createConnection(process.env.DATABASE_URL || \
  'mysql://root:root@localhost/ibosvolley').then(async c => {
  const [r1] = await c.execute('SHOW COLUMNS FROM equipes LIKE \'price\'');
  const [r2] = await c.execute('SHOW TABLES LIKE \'settings\'');
  console.log('price col:', r1);
  console.log('settings table:', r2);
  process.exit(0);
});\""
```

> Si le container n'a pas accès direct à node pour ça, vérifier via les logs du démarrage suffit.

- [ ] **Commit :**

```bash
cd /mnt/docker-volumes/nodejs/sites/ibos-volley
git add src/server/migrate.ts
git commit -m "feat: add price column to equipes and settings table"
```

---

## Task 2 : Server functions (`tarifs.ts`)

**Files:**
- Create: `src/server/fns/tarifs.ts`

- [ ] **Créer le fichier** avec les 4 fonctions :

```ts
// src/server/fns/tarifs.ts
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RowDataPacket } from 'mysql2'
import { getDb } from '../db'
import { requireAuth } from '../lib/requireAuth'

export type EquipeTarif = { id: number; name: string; category: string; price: number | null }

export const getTarifsFn = createServerFn({ method: 'GET' }).handler(async () => {
  const db = getDb()
  const [rows] = await db.execute<RowDataPacket[]>(
    'SELECT id, name, category, price FROM equipes ORDER BY category, name'
  )
  const equipes = (rows as any[]).map(r => ({
    ...r,
    price: r.price !== null ? Number(r.price) : null,
  })) as EquipeTarif[]

  const [settingRows] = await db.execute<RowDataPacket[]>(
    'SELECT value FROM settings WHERE `key` = ?',
    ['federation_url']
  )
  const federationUrl = (settingRows as any[])[0]?.value ?? ''

  return { equipes, federationUrl }
})

export const updateEquipePriceFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({
    id: z.number(),
    price: z.preprocess(
      v => (v === '' || v === null || v === undefined ? null : Number(v)),
      z.number().positive().nullable()
    ),
  }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute('UPDATE equipes SET price = ? WHERE id = ?', [data.price, data.id])
    return { success: true }
  })

export const getSettingFn = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ key: z.string() }))
  .handler(async ({ data }) => {
    const [rows] = await getDb().execute<RowDataPacket[]>(
      'SELECT value FROM settings WHERE `key` = ?',
      [data.key]
    )
    return { value: (rows as any[])[0]?.value ?? '' }
  })

export const setSettingFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ key: z.string(), value: z.string() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute(
      'INSERT INTO settings (`key`, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = ?',
      [data.key, data.value, data.value]
    )
    return { success: true }
  })
```

- [ ] **Commit :**

```bash
git add src/server/fns/tarifs.ts
git commit -m "feat: add tarifs server functions (getTarifs, updateEquipePrice, settings)"
```

---

## Task 3 : Tests de validation

**Files:**
- Create: `src/server/__tests__/tarifs.test.ts`

- [ ] **Écrire les tests** (validation Zod du schéma de prix, sans toucher la BDD) :

```ts
// src/server/__tests__/tarifs.test.ts
import { describe, it, expect } from 'vitest'
import { z } from 'zod'

const priceSchema = z.preprocess(
  v => (v === '' || v === null || v === undefined ? null : Number(v)),
  z.number().positive().nullable()
)

describe('price validation schema', () => {
  it('accepte un prix positif', () => {
    expect(priceSchema.parse(50)).toBe(50)
    expect(priceSchema.parse('120.50')).toBe(120.5)
  })

  it('accepte null pour prix non renseigné', () => {
    expect(priceSchema.parse(null)).toBeNull()
    expect(priceSchema.parse('')).toBeNull()
    expect(priceSchema.parse(undefined)).toBeNull()
  })

  it('rejette un prix négatif ou zéro', () => {
    expect(() => priceSchema.parse(-10)).toThrow()
    expect(() => priceSchema.parse(0)).toThrow()
  })
})
```

- [ ] **Lancer les tests — vérifier qu'ils passent :**

```bash
cd /mnt/docker-volumes/nodejs/sites/ibos-volley
npx vitest run src/server/__tests__/tarifs.test.ts
```

Attendu : `3 tests passed`.

- [ ] **Commit :**

```bash
git add src/server/__tests__/tarifs.test.ts
git commit -m "test: add price validation schema tests"
```

---

## Task 4 : Page admin `/admin/tarifs`

**Files:**
- Create: `src/routes/admin/tarifs.tsx`

- [ ] **Créer la page admin :**

```tsx
// src/routes/admin/tarifs.tsx
import { createFileRoute } from '@tanstack/react-router'
import { useState, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Pencil, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { getTarifsFn, updateEquipePriceFn, setSettingFn, type EquipeTarif } from '@/server/fns/tarifs'

const priceSchema = z.object({
  price: z.preprocess(
    v => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().positive('Le prix doit être positif').nullable()
  ),
})

export const Route = createFileRoute('/admin/tarifs')({
  loader: () => getTarifsFn(),
  component: TarifsAdmin,
})

function TarifsAdmin() {
  const initialData = Route.useLoaderData()
  const [equipes, setEquipes] = useState<EquipeTarif[]>(initialData.equipes)
  const [federationUrl, setFederationUrl] = useState(initialData.federationUrl)
  const [editing, setEditing] = useState<EquipeTarif | null>(null)
  const [savingUrl, setSavingUrl] = useState(false)
  const urlRef = useRef<HTMLInputElement>(null)

  const form = useForm<z.infer<typeof priceSchema>>({ resolver: zodResolver(priceSchema) })
  const errors = form.formState.errors

  function openEdit(equipe: EquipeTarif) {
    form.reset({ price: equipe.price ?? ('' as any) })
    setEditing(equipe)
  }

  async function onSubmit(values: z.infer<typeof priceSchema>) {
    if (!editing) return
    try {
      await updateEquipePriceFn({ data: { id: editing.id, price: values.price } })
      setEquipes(prev => prev.map(e => e.id === editing.id ? { ...e, price: values.price } : e))
      toast.success('Tarif mis à jour')
      setEditing(null)
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  async function saveUrl() {
    const url = urlRef.current?.value ?? ''
    setSavingUrl(true)
    try {
      await setSettingFn({ data: { key: 'federation_url', value: url } })
      setFederationUrl(url)
      toast.success('URL enregistrée')
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSavingUrl(false)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Tarifs d'inscription</h1>
        <p className="text-sm text-muted-foreground mt-1">Prix d'inscription par équipe affiché sur la page Inscription du site</p>
      </div>

      {/* Paramètres fédération */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Site de la fédération</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              ref={urlRef}
              defaultValue={federationUrl}
              placeholder="https://www.ffvolley.org/..."
              className="flex-1"
            />
            {federationUrl && (
              <Button variant="outline" size="icon" asChild>
                <a href={federationUrl} target="_blank" rel="noopener noreferrer" aria-label="Ouvrir">
                  <ExternalLink size={16} />
                </a>
              </Button>
            )}
            <Button onClick={saveUrl} disabled={savingUrl}>
              {savingUrl ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">Ce lien apparaît sur la page Inscription du site public.</p>
        </CardContent>
      </Card>

      {/* Table des tarifs */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Équipe</TableHead>
                <TableHead>Catégorie</TableHead>
                <TableHead>Tarif (€)</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {equipes.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                    Aucune équipe — créez-en depuis la section Équipes
                  </TableCell>
                </TableRow>
              )}
              {equipes.map(e => (
                <TableRow key={e.id}>
                  <TableCell className="font-medium">{e.name}</TableCell>
                  <TableCell className="text-muted-foreground">{e.category}</TableCell>
                  <TableCell>
                    {e.price !== null
                      ? <span className="font-semibold">{e.price.toLocaleString('fr-FR')} €</span>
                      : <span className="text-muted-foreground italic">Non renseigné</span>}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(e)}>
                      <Pencil size={16} />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Dialog édition */}
      <Dialog open={!!editing} onOpenChange={v => { if (!v) { setEditing(null); form.reset() } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier le tarif — {editing?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label>Prix total (€) — laisser vide pour afficher « Nous contacter »</Label>
              <Input
                {...form.register('price')}
                type="number"
                step="0.01"
                min="0"
                placeholder="ex: 150"
              />
              {errors.price && <p className="text-sm text-destructive mt-1">{errors.price.message}</p>}
            </div>
            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              Mettre à jour
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
```

- [ ] **Commit :**

```bash
git add src/routes/admin/tarifs.tsx
git commit -m "feat: add admin tarifs page with price editor and federation URL setting"
```

---

## Task 5 : Mise à jour Sidebar

**Files:**
- Modify: `src/components/admin/Sidebar.tsx`

- [ ] **Ajouter l'import `BadgeEuro`** dans la ligne d'imports Lucide (ligne 2) :

Remplacer :
```ts
import { LayoutDashboard, Users, UserCog, Shield, ShoppingBag, Newspaper, Star, Handshake, Tags, LogOut, UserCircle } from 'lucide-react'
```
Par :
```ts
import { LayoutDashboard, Users, UserCog, Shield, ShoppingBag, Newspaper, Star, Handshake, Tags, BadgeEuro, LogOut, UserCircle } from 'lucide-react'
```

- [ ] **Ajouter l'entrée Tarifs** dans le tableau `links`, juste après l'entrée Équipes (ligne 14) :

Remplacer :
```ts
    { to: '/admin/equipes', label: 'Équipes', icon: Users, show: user.permissions.can_equipes },
    { to: '/admin/boutique', label: 'Boutique', icon: ShoppingBag, show: user.permissions.can_boutique },
```
Par :
```ts
    { to: '/admin/equipes', label: 'Équipes', icon: Users, show: user.permissions.can_equipes },
    { to: '/admin/tarifs', label: 'Tarifs', icon: BadgeEuro, show: user.permissions.can_equipes },
    { to: '/admin/boutique', label: 'Boutique', icon: ShoppingBag, show: user.permissions.can_boutique },
```

- [ ] **Commit :**

```bash
git add src/components/admin/Sidebar.tsx
git commit -m "feat: add Tarifs link to admin sidebar"
```

---

## Task 6 : Page publique `/inscription`

**Files:**
- Create: `src/routes/inscription.tsx`

- [ ] **Créer la page publique :**

```tsx
// src/routes/inscription.tsx
import { createFileRoute, Link } from '@tanstack/react-router'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ExternalLink, ArrowRight } from 'lucide-react'
import { getTarifsFn } from '@/server/fns/tarifs'
import { PageHero } from './equipes'

export const Route = createFileRoute('/inscription')({
  loader: () => getTarifsFn(),
  head: () => ({
    meta: [
      { title: "Inscription — Ibos Volley | Tarifs saison, rejoindre le club" },
      { name: "description", content: "Tarifs d'inscription par équipe à Ibos Volley (Ibos, 65420). Baby-volley, loisirs, compétition. Rejoignez le club !" },
      { name: "keywords", content: "inscription Ibos Volley, tarifs volley 65, rejoindre club volley Ibos, licence volley Hautes-Pyrénées" },
      { property: "og:title", content: "Inscription — Ibos Volley" },
      { property: "og:description", content: "Rejoignez Ibos Volley ! Tarifs d'inscription par équipe, du baby-volley à la compétition." },
      { property: "og:url", content: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/inscription` },
    ],
    links: [
      { rel: "canonical", href: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/inscription` },
    ],
  }),
  component: InscriptionPage,
})

function InscriptionPage() {
  const { equipes, federationUrl } = Route.useLoaderData()
  const categories = [...new Set(equipes.map(e => e.category))]

  return (
    <div>
      <PageHero
        eyebrow="Inscription"
        title="Rejoignez le club"
        subtitle="Consultez les tarifs par équipe et contactez-nous pour vous inscrire."
      />

      <section className="container mx-auto px-4 py-16 max-w-4xl">
        {categories.map(cat => (
          <div key={cat} className="mb-10">
            <h2 className="font-display text-xl font-bold text-brand mb-4 pb-2 border-b border-border">
              {cat}
            </h2>
            <Card className="border-0 shadow-card">
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {equipes.filter(e => e.category === cat).map(e => (
                    <div key={e.id} className="flex items-center justify-between px-6 py-4">
                      <span className="font-medium text-foreground">{e.name}</span>
                      {e.price !== null
                        ? <span className="font-display text-lg font-bold text-accent-red">
                            {e.price.toLocaleString('fr-FR')} €
                          </span>
                        : <span className="text-sm text-muted-foreground italic">Nous contacter</span>}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        ))}

        {equipes.length === 0 && (
          <p className="text-center text-muted-foreground py-16">
            Les tarifs seront bientôt disponibles. Contactez-nous pour plus d'informations.
          </p>
        )}

        {/* Bouton fédération */}
        {federationUrl && (
          <div className="mt-6 text-center">
            <Button variant="outline" asChild>
              <a href={federationUrl} target="_blank" rel="noopener noreferrer">
                Consulter le site de la fédération <ExternalLink className="ml-2 h-4 w-4" />
              </a>
            </Button>
          </div>
        )}
      </section>

      {/* CTA contact */}
      <section className="bg-secondary py-14">
        <div className="container mx-auto px-4 text-center max-w-xl">
          <h2 className="font-display text-2xl font-bold text-brand mb-3">Une question ?</h2>
          <p className="text-muted-foreground mb-6">
            Pour vous inscrire ou obtenir plus d'informations, contactez-nous directement.
          </p>
          <Button asChild size="lg" className="bg-accent-red text-accent-red-foreground hover:bg-accent-red/90 shadow-glow">
            <Link to="/contact">Nous contacter <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
      </section>
    </div>
  )
}
```

- [ ] **Commit :**

```bash
git add src/routes/inscription.tsx
git commit -m "feat: add public inscription page with team prices"
```

---

## Task 7 : Build & déploiement

- [ ] **Lancer le build dans le container :**

```bash
docker exec odos-volley-app sh -c "npm run build"
```

Attendu : `✓ built in Xs` sans erreurs TypeScript ni Vite.

- [ ] **Si le build échoue sur des erreurs de type**, corriger les erreurs signalées (elles seront explicites). Relancer le build après correction.

- [ ] **Redémarrer le container :**

```bash
docker restart odos-volley-app
```

- [ ] **Vérifier que les deux pages répondent :**

```bash
curl -s -o /dev/null -w "%{http_code}" https://api.alex2-server.fr/sites/odos-volley/inscription
# Attendu : 200

curl -s -o /dev/null -w "%{http_code}" https://api.alex2-server.fr/sites/odos-volley/
# Attendu : 200 (vérifier que le site entier n'est pas cassé)
```

- [ ] **Vérifier manuellement dans un navigateur :**
  - `https://api.alex2-server.fr/sites/odos-volley/inscription` — page publique avec les équipes et prix
  - `/admin/tarifs` (après login admin) — table des équipes, dialog modification, champ URL fédé

- [ ] **Commit final si ajustements visuels :**

```bash
git add -p
git commit -m "fix: inscription page adjustments"
```
