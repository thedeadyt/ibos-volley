# Design — Créneaux d'entraînement par équipe

**Date :** 2026-05-21  
**Projet :** Ibos Volley (ibos-volley)  
**Scope :** Ajout d'une table `equipe_horaires` pour des créneaux structurés (jour / heure / lieu) par équipe, édition dans le modal admin `/admin/equipes`, affichage structuré sur la page publique `/equipes`.

---

## Contexte

Actuellement les champs `days` (VARCHAR), `hours` (VARCHAR) et `location` (VARCHAR) de la table `equipes` sont du texte plat non structuré. L'admin ne peut pas gérer plusieurs créneaux par équipe (ex. Lundi à 18h au Gymnase A + Mercredi à 19h au Gymnase B). Cette feature remplace ce système par une table relationnelle `equipe_horaires`.

Les anciens champs `days`, `hours`, `location` sont conservés en base (pas de migration destructive) mais ne sont plus exposés dans le formulaire admin ni dans l'affichage public.

---

## Base de données

### Nouvelle table `equipe_horaires`

```sql
CREATE TABLE IF NOT EXISTS equipe_horaires (
  id INT PRIMARY KEY AUTO_INCREMENT,
  equipe_id INT NOT NULL,
  jour VARCHAR(50) NOT NULL,
  heure VARCHAR(50) NOT NULL,
  lieu VARCHAR(255) NOT NULL DEFAULT '',
  sort_order INT DEFAULT 0,
  FOREIGN KEY (equipe_id) REFERENCES equipes(id) ON DELETE CASCADE
)
```

- `ON DELETE CASCADE` : suppression automatique des créneaux si l'équipe est supprimée.
- `sort_order` : ordre d'affichage (l'admin ajoute les créneaux dans l'ordre voulu).
- Pas de suppression des colonnes `days`/`hours`/`location` sur `equipes`.

---

## Types TypeScript

```ts
export type Horaire = { id?: number; jour: string; heure: string; lieu: string; sort_order: number }
export type Equipe = { /* existant */ } & { horaires: Horaire[] }
```

`horaires` est toujours présent (tableau vide si aucun créneau).

---

## Server functions

### `getEquipesFn` (modifier `src/server/fns/equipes.ts`)

Deux requêtes :
1. `SELECT * FROM equipes ORDER BY id`
2. `SELECT * FROM equipe_horaires ORDER BY equipe_id, sort_order`

Grouper les horaires par `equipe_id` en JS et attacher à chaque équipe un tableau `horaires`.

### `setEquipeHorairesFn` (nouvelle fn dans `src/server/fns/equipes.ts`)

```
POST, auth requis
Input: { equipe_id: number, horaires: { jour, heure, lieu, sort_order }[] }
```

Dans une transaction :
1. `DELETE FROM equipe_horaires WHERE equipe_id = ?`
2. INSERT de chaque créneau

Retourne `{ success: true }`.

### `createEquipeFn` (modifier)

Après l'INSERT de l'équipe, appelle `setEquipeHorairesFn` avec `result.insertId` et les horaires reçus.  
Schema Zod : ajoute `horaires: z.array(horaireSchema).default([])`.

### `updateEquipeFn` (modifier)

Après l'UPDATE de l'équipe, appelle `setEquipeHorairesFn` avec `data.id` et les horaires reçus.  
Schema Zod : ajoute `horaires: z.array(horaireSchema).default([])`.

### Schema Zod partagé

```ts
const horaireSchema = z.object({
  jour: z.string().min(1),
  heure: z.string().min(1),
  lieu: z.string().default(''),
  sort_order: z.number().default(0),
})
```

---

## Admin `/admin/equipes`

### Formulaire (modifier `src/routes/admin/equipes.tsx`)

Ajouter `horaires` au schema Zod du formulaire et utiliser `useFieldArray` de react-hook-form.

Nouvelle section dans `EquipeForm`, après le champ Description :

```
─── Créneaux d'entraînement ───────────────────────

[ Lundi      ] [ 18h–20h ] [ Gymnase Pierre Comet ] [🗑]
[ Mercredi   ] [ 19h–21h ] [ Gymnase Pierre Comet ] [🗑]

[+ Ajouter un créneau]
```

- Chaque ligne : `Input jour` · `Input heure` · `Input lieu` · `Button` poubelle (Ghost, Trash2 icon)
- `+ Ajouter un créneau` : `append({ jour: '', heure: '', lieu: '', sort_order: fields.length })`
- `sort_order` = index dans le tableau au moment du submit

### Initialisation à l'édition

`openEdit(item)` : `form.reset({ ...item, horaires: item.horaires })`  
`openCreate()` : `form.reset({ ..., horaires: [] })`

### Submit

`onSubmit` passe `values.horaires` dans le payload de `createEquipeFn` / `updateEquipeFn`. Mise à jour optimiste du state local avec les nouveaux horaires.

---

## Page publique `/equipes` (modifier `src/routes/equipes.tsx`)

Remplacer l'affichage `{t.days} · {t.hours}` dans le `AccordionTrigger` par la liste des créneaux :

```tsx
{t.horaires.length > 0
  ? t.horaires.map(h => `${h.jour} · ${h.heure}`).join('  /  ')
  : null}
```

Dans le `AccordionContent`, remplacer les `InfoRow` Jours / Horaires / Lieu par :

```tsx
{t.horaires.map((h, i) => (
  <InfoRow key={i} icon={Calendar} label={h.jour} value={`${h.heure}${h.lieu ? ' — ' + h.lieu : ''}`} />
))}
```

Si `horaires` est vide, rien n'est affiché (rétrocompatible avec les équipes sans créneaux).

---

## Ce qui n'est PAS dans ce scope

- Pas de réordonnancement drag-and-drop des créneaux.
- Pas de suppression des colonnes `days`/`hours`/`location` (conservées, non affichées).
- Pas de validation du format de l'heure (texte libre, ex. "18h-20h").
- Pas de sélecteur de jour structuré (texte libre, ex. "Lundi").
