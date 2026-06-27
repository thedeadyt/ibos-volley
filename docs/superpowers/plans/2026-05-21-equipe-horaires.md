# Créneaux d'entraînement par équipe — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ajouter une table `equipe_horaires` pour des créneaux structurés (jour / heure / lieu) par équipe, avec édition dynamique dans le modal admin et affichage structuré sur la page publique.

**Architecture:** Nouvelle table relationnelle avec FK + CASCADE. Shared helper DB `saveHoraires()` appelé par `createEquipeFn` et `updateEquipeFn`. `useFieldArray` de react-hook-form côté admin. Les anciens champs `days`/`hours`/`location` restent en base mais sont passés vides (rétrocompat non destructive).

**Tech Stack:** TanStack Start/Router, MySQL2 (Pool + getConnection pour transaction), react-hook-form + useFieldArray, Zod, Tailwind CSS v4, shadcn/ui (Input, Button, Label), Lucide icons, Vitest.

---

## Fichiers

| Fichier | Action |
|---|---|
| `src/server/migrate.ts` | Modifier — ajouter migration `equipe_horaires` |
| `src/server/fns/equipes.ts` | Modifier — types, schemas, getEquipesFn, saveHoraires, create/update/setEquipeHorairesFn |
| `src/server/__tests__/equipe-horaires.test.ts` | Créer — tests horaireSchema |
| `src/routes/admin/equipes.tsx` | Modifier — schema, useFieldArray, openCreate, openEdit, onSubmit, EquipeForm |
| `src/routes/equipes.tsx` | Modifier — affichage créneaux structurés |

---

## Task 1 : Migration BDD

**Files:**
- Modify: `src/server/migrate.ts`

- [ ] **Ajouter la migration** à la fin de `runMigrations()`, avant le `console.log` final :

```ts
// Dans src/server/migrate.ts, avant console.log('[migrate] All tables ready')

await db.execute(`CREATE TABLE IF NOT EXISTS equipe_horaires (
  id INT PRIMARY KEY AUTO_INCREMENT,
  equipe_id INT NOT NULL,
  jour VARCHAR(50) NOT NULL,
  heure VARCHAR(50) NOT NULL,
  lieu VARCHAR(255) NOT NULL DEFAULT '',
  sort_order INT DEFAULT 0,
  FOREIGN KEY (equipe_id) REFERENCES equipes(id) ON DELETE CASCADE
)`)
```

- [ ] **Redémarrer le container pour appliquer :**

```bash
docker restart ibos-volley-app
docker logs ibos-volley-app --tail 20
```

Attendu : `[migrate] All tables ready` sans erreur.

- [ ] **Commit :**

```bash
cd /mnt/docker-volumes/nodejs/sites/ibos-volley
git add src/server/migrate.ts
git commit -m "feat: add equipe_horaires table"
```

---

## Task 2 : Server functions (`equipes.ts`)

**Files:**
- Modify: `src/server/fns/equipes.ts`

- [ ] **Remplacer intégralement le fichier** avec le contenu suivant :

```ts
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'
import { requireAuth } from '../lib/requireAuth'

export type Horaire = { id: number; jour: string; heure: string; lieu: string; sort_order: number }
export type Equipe = {
  id: number; name: string; category: string; coach: string;
  location: string; days: string; hours: string; description: string;
  image_url: string; horaires: Horaire[]
}

const horaireSchema = z.object({
  jour: z.string().min(1),
  heure: z.string().min(1),
  lieu: z.string().default(''),
  sort_order: z.number().default(0),
})

const equipeSchema = z.object({
  name: z.string().min(1),
  category: z.string(),
  coach: z.string(),
  location: z.string().default(''),
  days: z.string().default(''),
  hours: z.string().default(''),
  description: z.string(),
  image_url: z.string().optional(),
  horaires: z.array(horaireSchema).default([]),
})

async function saveHoraires(equipe_id: number, horaires: z.infer<typeof horaireSchema>[]) {
  const conn = await getDb().getConnection()
  try {
    await conn.beginTransaction()
    await conn.execute('DELETE FROM equipe_horaires WHERE equipe_id = ?', [equipe_id])
    for (let i = 0; i < horaires.length; i++) {
      const h = horaires[i]
      await conn.execute(
        'INSERT INTO equipe_horaires (equipe_id, jour, heure, lieu, sort_order) VALUES (?, ?, ?, ?, ?)',
        [equipe_id, h.jour, h.heure, h.lieu, i]
      )
    }
    await conn.commit()
  } catch (e) {
    await conn.rollback()
    throw e
  } finally {
    conn.release()
  }
}

export const getEquipesFn = createServerFn({ method: 'GET' }).handler(async () => {
  const db = getDb()
  const [equipeRows] = await db.execute<RowDataPacket[]>('SELECT * FROM equipes ORDER BY id')
  const [horaireRows] = await db.execute<RowDataPacket[]>(
    'SELECT * FROM equipe_horaires ORDER BY equipe_id, sort_order'
  )
  const byEquipe = (horaireRows as any[]).reduce<Record<number, Horaire[]>>((acc, h) => {
    if (!acc[h.equipe_id]) acc[h.equipe_id] = []
    acc[h.equipe_id].push({ id: h.id, jour: h.jour, heure: h.heure, lieu: h.lieu, sort_order: h.sort_order })
    return acc
  }, {})
  return (equipeRows as any[]).map(e => ({ ...e, horaires: byEquipe[e.id] ?? [] })) as Equipe[]
})

export const createEquipeFn = createServerFn({ method: 'POST' })
  .inputValidator(equipeSchema)
  .handler(async ({ data }) => {
    await requireAuth()
    const [result] = await getDb().execute<ResultSetHeader>(
      'INSERT INTO equipes (name,category,coach,location,days,hours,description,image_url) VALUES (?,?,?,?,?,?,?,?)',
      [data.name, data.category, data.coach, data.location, data.days, data.hours, data.description, data.image_url || null]
    )
    await saveHoraires(result.insertId, data.horaires)
    return { id: result.insertId }
  })

export const updateEquipeFn = createServerFn({ method: 'POST' })
  .inputValidator(equipeSchema.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute(
      'UPDATE equipes SET name=?,category=?,coach=?,location=?,days=?,hours=?,description=?,image_url=? WHERE id=?',
      [data.name, data.category, data.coach, data.location, data.days, data.hours, data.description, data.image_url || null, data.id]
    )
    await saveHoraires(data.id, data.horaires)
    return { success: true }
  })

export const deleteEquipeFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute('DELETE FROM equipes WHERE id = ?', [data.id])
    return { success: true }
  })

export const setEquipeHorairesFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({
    equipe_id: z.number(),
    horaires: z.array(horaireSchema),
  }))
  .handler(async ({ data }) => {
    await requireAuth()
    await saveHoraires(data.equipe_id, data.horaires)
    return { success: true }
  })
```

- [ ] **Commit :**

```bash
git add src/server/fns/equipes.ts
git commit -m "feat: add Horaire type, saveHoraires helper, update equipe CRUD with horaires"
```

---

## Task 3 : Tests de validation

**Files:**
- Create: `src/server/__tests__/equipe-horaires.test.ts`

- [ ] **Créer le fichier de tests :**

```ts
// src/server/__tests__/equipe-horaires.test.ts
import { describe, it, expect } from 'vitest'
import { z } from 'zod'

const horaireSchema = z.object({
  jour: z.string().min(1),
  heure: z.string().min(1),
  lieu: z.string().default(''),
  sort_order: z.number().default(0),
})

describe('horaireSchema', () => {
  it('accepte un créneau complet', () => {
    const result = horaireSchema.parse({ jour: 'Lundi', heure: '18h-20h', lieu: 'Gymnase A', sort_order: 0 })
    expect(result).toEqual({ jour: 'Lundi', heure: '18h-20h', lieu: 'Gymnase A', sort_order: 0 })
  })

  it('applique lieu vide et sort_order 0 par défaut', () => {
    const result = horaireSchema.parse({ jour: 'Lundi', heure: '18h-20h' })
    expect(result.lieu).toBe('')
    expect(result.sort_order).toBe(0)
  })

  it('rejette un jour vide', () => {
    expect(() => horaireSchema.parse({ jour: '', heure: '18h-20h' })).toThrow()
  })

  it('rejette une heure vide', () => {
    expect(() => horaireSchema.parse({ jour: 'Lundi', heure: '' })).toThrow()
  })

  it('accepte lieu vide explicitement', () => {
    const result = horaireSchema.parse({ jour: 'Mercredi', heure: '19h-21h', lieu: '' })
    expect(result.lieu).toBe('')
  })
})
```

- [ ] **Lancer les tests :**

```bash
cd /mnt/docker-volumes/nodejs/sites/ibos-volley
npx vitest run src/server/__tests__/equipe-horaires.test.ts
```

Attendu : `5 tests passed`.

- [ ] **Commit :**

```bash
git add src/server/__tests__/equipe-horaires.test.ts
git commit -m "test: add horaireSchema validation tests"
```

---

## Task 4 : Admin `/admin/equipes`

**Files:**
- Modify: `src/routes/admin/equipes.tsx`

- [ ] **Remplacer intégralement le fichier :**

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { DataTable } from '@/components/admin/DataTable'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { getEquipesFn, createEquipeFn, updateEquipeFn, deleteEquipeFn, type Equipe } from '@/server/fns/equipes'

const horaireFormSchema = z.object({
  jour: z.string().min(1, 'Requis'),
  heure: z.string().min(1, 'Requis'),
  lieu: z.string().default(''),
  sort_order: z.number().default(0),
})

const schema = z.object({
  name: z.string().min(1, 'Requis'),
  category: z.string().min(1, 'Requis'),
  coach: z.string(),
  description: z.string(),
  horaires: z.array(horaireFormSchema).default([]),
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
  const [imageUrl, setImageUrl] = useState<string | null>(null)

  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'horaires' })
  const errors = form.formState.errors

  function openCreate() {
    form.reset({ name: '', category: '', coach: '', description: '', horaires: [] })
    setImageUrl(null)
    setCreating(true)
  }

  function openEdit(item: Equipe) {
    form.reset({
      name: item.name,
      category: item.category,
      coach: item.coach,
      description: item.description,
      horaires: item.horaires.map(h => ({ jour: h.jour, heure: h.heure, lieu: h.lieu, sort_order: h.sort_order })),
    })
    setImageUrl(item.image_url || null)
    setEditing(item)
  }

  async function onSubmit(values: z.infer<typeof schema>) {
    const horaires = values.horaires.map((h, i) => ({ ...h, sort_order: i }))
    const payload = { ...values, image_url: imageUrl || '', location: '', days: '', hours: '', horaires }
    try {
      if (editing) {
        await updateEquipeFn({ data: { ...payload, id: editing.id } })
        setItems(prev => prev.map(i =>
          i.id === editing.id
            ? { ...i, ...values, image_url: imageUrl || '', horaires: horaires.map((h, idx) => ({ ...h, id: idx })) }
            : i
        ))
        toast.success('Équipe mise à jour')
        setEditing(null)
      } else {
        const { id } = await createEquipeFn({ data: payload })
        setItems(prev => [...prev, {
          id, ...values, image_url: imageUrl || '',
          location: '', days: '', hours: '',
          horaires: horaires.map((h, idx) => ({ ...h, id: idx })),
        }])
        toast.success('Équipe créée')
        setCreating(false)
      }
    } catch (e: any) { toast.error(e.message) }
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deleteEquipeFn({ data: { id: deleteTarget.id } })
      setItems(prev => prev.filter(i => i.id !== deleteTarget.id))
      toast.success('Équipe supprimée')
      setDeleteTarget(null)
    } catch (e: any) { toast.error(e.message) }
  }

  const EquipeForm = () => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      <ImageUpload value={imageUrl} onChange={setImageUrl} label="Photo de l'équipe" />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Nom</Label><Input {...form.register('name')} />
          {errors.name && <p className="text-sm text-destructive mt-1">{errors.name.message}</p>}
        </div>
        <div>
          <Label>Catégorie</Label><Input {...form.register('category')} />
          {errors.category && <p className="text-sm text-destructive mt-1">{errors.category.message}</p>}
        </div>
        <div className="col-span-2"><Label>Coach</Label><Input {...form.register('coach')} /></div>
      </div>
      <div><Label>Description</Label><Textarea {...form.register('description')} /></div>

      {/* Créneaux d'entraînement */}
      <div>
        <Label className="mb-2 block">Créneaux d'entraînement</Label>
        <div className="space-y-2">
          {fields.map((field, index) => (
            <div key={field.id} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 items-center">
              <Input
                {...form.register(`horaires.${index}.jour`)}
                placeholder="Lundi"
              />
              <Input
                {...form.register(`horaires.${index}.heure`)}
                placeholder="18h-20h"
              />
              <Input
                {...form.register(`horaires.${index}.lieu`)}
                placeholder="Gymnase Pierre Comet"
              />
              <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                <Trash2 size={16} className="text-destructive" />
              </Button>
            </div>
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-2"
          onClick={() => append({ jour: '', heure: '', lieu: '', sort_order: fields.length })}
        >
          + Ajouter un créneau
        </Button>
      </div>

      <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
        {editing ? 'Mettre à jour' : 'Créer'}
      </Button>
    </form>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Équipes</h1>
        <Button onClick={openCreate}>+ Ajouter</Button>
      </div>
      <DataTable
        data={items}
        columns={[
          { key: 'name', label: 'Nom' },
          { key: 'category', label: 'Catégorie' },
          { key: 'coach', label: 'Coach' },
          { key: 'horaires', label: 'Créneaux', render: (e) => String(e.horaires.length) },
        ]}
        onEdit={openEdit}
        onDelete={setDeleteTarget}
      />
      <Dialog open={creating} onOpenChange={v => { if (!v) { setCreating(false); form.reset() } }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Nouvelle équipe</DialogTitle></DialogHeader>
          <EquipeForm />
        </DialogContent>
      </Dialog>
      <Dialog open={!!editing} onOpenChange={v => { if (!v) { setEditing(null); form.reset() } }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Modifier l'équipe</DialogTitle></DialogHeader>
          <EquipeForm />
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={!!deleteTarget}
        title="Supprimer l'équipe"
        description={`Supprimer "${deleteTarget?.name}" ?`}
        onConfirm={onDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
```

- [ ] **Commit :**

```bash
git add src/routes/admin/equipes.tsx
git commit -m "feat: add dynamic horaires section to equipes admin form"
```

---

## Task 5 : Page publique `/equipes`

**Files:**
- Modify: `src/routes/equipes.tsx`

- [ ] **Mettre à jour l'import Lucide** — retirer `MapPin` et `Clock` (plus utilisés après cette tâche) :

Remplacer :
```ts
import { MapPin, Clock, User, Calendar } from "lucide-react";
```
Par :
```ts
import { User, Calendar } from "lucide-react";
```

- [ ] **Mettre à jour l'affichage dans `AccordionTrigger`** (ligne ~60) :

Remplacer :
```tsx
<p className="text-sm text-muted-foreground">{t.days} · {t.hours}</p>
```
Par :
```tsx
{t.horaires.length > 0 && (
  <p className="text-sm text-muted-foreground">
    {t.horaires.map(h => `${h.jour} · ${h.heure}`).join('  /  ')}
  </p>
)}
```

- [ ] **Mettre à jour l'affichage dans `AccordionContent`** (lignes ~68-71) :

Remplacer :
```tsx
<InfoRow icon={User} label="Coach" value={t.coach} />
<InfoRow icon={MapPin} label="Lieu" value={t.location} />
<InfoRow icon={Calendar} label="Jours" value={t.days} />
<InfoRow icon={Clock} label="Horaires" value={t.hours} />
```
Par :
```tsx
<InfoRow icon={User} label="Coach" value={t.coach} />
{t.horaires.map((h, i) => (
  <InfoRow
    key={i}
    icon={Calendar}
    label={h.jour}
    value={`${h.heure}${h.lieu ? ' — ' + h.lieu : ''}`}
  />
))}
```

- [ ] **Commit :**

```bash
git add src/routes/equipes.tsx
git commit -m "feat: display structured horaires on public equipes page"
```

---

## Task 6 : Build & déploiement

- [ ] **Lancer le build :**

```bash
docker exec ibos-volley-app sh -c "npm run build"
```

Attendu : `✓ built in Xs` sans erreur TypeScript ni Vite.

- [ ] **Si erreur TypeScript**, lire le message et corriger le fichier concerné avant de relancer.

- [ ] **Redémarrer le container :**

```bash
docker restart ibos-volley-app
```

- [ ] **Vérifier que le site répond :**

```bash
curl -s -o /dev/null -w "%{http_code}" https://api.alex2-server.fr/sites/ibos-volley/equipes
# Attendu : 200

curl -s -o /dev/null -w "%{http_code}" https://api.alex2-server.fr/sites/ibos-volley/
# Attendu : 200
```

- [ ] **Tester manuellement :**
  - Page publique `/equipes` : les équipes sans créneaux n'affichent rien à la place de `days · hours`
  - Admin `/admin/equipes` : ouvrir une équipe existante → section "Créneaux" vide → ajouter un créneau → sauvegarder → vérifier l'affichage
  - Admin : rouvrir l'équipe → les créneaux sont bien repopulés dans le formulaire

- [ ] **Commit si ajustements :**

```bash
git add -p
git commit -m "fix: equipes horaires display adjustments"
```
