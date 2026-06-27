# Design — Page Inscription & Tarifs par équipe

**Date :** 2026-05-21  
**Projet :** Ibos Volley (ibos-volley)  
**Scope :** Nouvelle page publique `/inscription` + page admin `/admin/tarifs`

---

## Contexte

Le club a besoin d'afficher les tarifs d'inscription par équipe sur le site public, et de permettre leur modification depuis le back office. Chaque équipe a un tarif unique (montant total). L'admin doit aussi pouvoir configurer l'URL du site de la fédération pour y renvoyer les visiteurs.

---

## Base de données

### Colonne `price` sur `equipes`
```sql
ALTER TABLE equipes ADD COLUMN IF NOT EXISTS price DECIMAL(10,2) NULL;
```
- `NULL` = prix non renseigné → affiché « Nous contacter » côté public.

### Table `settings`
```sql
CREATE TABLE IF NOT EXISTS settings (
  key VARCHAR(100) PRIMARY KEY,
  value TEXT
);
```
- Stocke des paires clé/valeur globales.
- Ligne utilisée : `federation_url` (vide par défaut, renseignée depuis l'admin quand disponible).

---

## Server functions (`src/server/fns/tarifs.ts`)

| Fonction | Method | Auth | Description |
|---|---|---|---|
| `getTarifsFn` | GET | non | Retourne toutes les équipes (id, name, category, price) + la valeur de `federation_url` |
| `updateEquipePriceFn` | POST | oui | Met à jour `price` sur une équipe par son `id` |
| `getSettingFn` | GET | non | Lit une clé dans `settings` |
| `setSettingFn` | POST | oui | Écrit une clé dans `settings` (upsert) |

`getTarifsFn` retourne `{ equipes: Equipe[], federationUrl: string }`.

---

## Page publique `/inscription`

**Route :** `src/routes/inscription.tsx`  
**Loader :** appelle `getTarifsFn()`

### Structure visuelle
1. **Héro** — même composant `PageHero` que les autres pages. Eyebrow « Inscription », titre « Rejoignez le club », sous-titre court.
2. **Section tarifs** — équipes groupées par catégorie (même logique que le sélecteur du formulaire contact). Pour chaque groupe : titre de catégorie, puis une liste de lignes `Nom de l'équipe ↔ Prix` en style table/card. Si `price === null` → affiche « Nous contacter ».
3. **Bouton fédération** — si `federationUrl` est renseigné, affiche un bouton secondaire « Consulter le site de la fédération » (lien externe, `target="_blank"`). Bouton absent si URL vide.
4. **CTA bas de page** — bouton « Nous contacter » → `/contact`.

### SEO (`head`)
- `title` : « Inscription — Ibos Volley | Tarifs saison 2024-2025 »
- `description` : tarifs d'inscription par équipe, Ibos Volley, Ibos 65420.
- `canonical`

---

## Admin `/admin/tarifs`

**Route :** `src/routes/admin/tarifs.tsx`  
**Loader :** appelle `getTarifsFn()`  
**Permission :** `can_equipes` (ou `is_superadmin`)

### Structure de la page

#### Section « Paramètres »
- Un champ Input « URL site fédération » pré-rempli avec la valeur actuelle.
- Bouton « Enregistrer » → appelle `setSettingFn({ key: 'federation_url', value })`.
- Si l'URL est renseignée, un bouton icône « Ouvrir » à droite du champ ouvre l'URL dans un nouvel onglet.
- Toast succès/erreur.

#### Section « Tarifs par équipe »
- `DataTable` avec colonnes : **Équipe**, **Catégorie**, **Prix (€)**.
- Prix `null` affiché comme « — ».
- Bouton Modifier par ligne → ouvre un `Dialog`.

#### Dialog modification
- Un seul champ : Prix (€) — `Input type="number" step="0.01"`, valeur vide acceptée (= effacer le prix → `null`).
- Validation Zod : `z.preprocess(v => v === '' ? null : Number(v), z.number().positive().nullable())`.
- Submit → `updateEquipePriceFn({ id, price })` → mise à jour locale du state.
- Pas de création ni suppression (les équipes sont gérées dans `/admin/equipes`).

### Sidebar
- Nouvelle entrée dans `Sidebar.tsx` : `{ to: '/admin/tarifs', label: 'Tarifs', icon: BadgeEuro, show: user.permissions.can_equipes }`.
- Positionnée juste après « Équipes ».

---

## Ce qui n'est PAS dans ce scope

- Pas de gestion multi-tarifs par équipe (adulte/enfant/licence séparés).
- Pas de gestion de saison.
- Pas de suppression de tarif depuis `/admin/tarifs` (prix remis à null = « Nous contacter »).
- Pas de lien « Inscription » dans la nav publique (hors scope, à décider plus tard).
