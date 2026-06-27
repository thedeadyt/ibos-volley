import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { GripVertical, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import {
  getCategoriesEquipeFn, createCategorieEquipeFn, updateCategorieEquipeFn,
  deleteCategorieEquipeFn, reorderCategoriesEquipeFn, type CategorieEquipe,
} from '@/server/fns/categories-equipe'

export const Route = createFileRoute('/admin/categories-equipe')({
  loader: () => getCategoriesEquipeFn(),
  component: CategoriesEquipeAdmin,
})

function SortableRow({ item, onEdit, onDelete }: { item: CategorieEquipe; onEdit: (c: CategorieEquipe) => void; onDelete: (c: CategorieEquipe) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }}
      className="flex items-center gap-3 px-4 py-3 bg-card border border-border rounded-lg"
    >
      <button {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground touch-none" aria-label="Déplacer">
        <GripVertical size={18} />
      </button>
      <span className="flex-1 font-medium text-sm">{item.name}</span>
      <Button variant="ghost" size="icon" onClick={() => onEdit(item)}><Pencil size={16} /></Button>
      <Button variant="ghost" size="icon" onClick={() => onDelete(item)} className="text-destructive"><Trash2 size={16} /></Button>
    </div>
  )
}

function CategoriesEquipeAdmin() {
  const initialData = Route.useLoaderData()
  const [items, setItems] = useState<CategorieEquipe[]>(initialData)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<CategorieEquipe | null>(null)
  const [name, setName] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<CategorieEquipe | null>(null)
  const [saving, setSaving] = useState(false)

  const sensors = useSensors(useSensor(PointerSensor))

  function openCreate() {
    setEditing(null)
    setName('')
    setDialogOpen(true)
  }

  function openEdit(item: CategorieEquipe) {
    setEditing(item)
    setName(item.name)
    setDialogOpen(true)
  }

  async function onSave() {
    if (!name.trim()) return
    setSaving(true)
    try {
      if (editing) {
        await updateCategorieEquipeFn({ data: { id: editing.id, name: name.trim() } })
        setItems(prev => prev.map(i => i.id === editing.id ? { ...i, name: name.trim() } : i))
        toast.success('Catégorie mise à jour')
      } else {
        const { id } = await createCategorieEquipeFn({ data: { name: name.trim() } })
        setItems(prev => [...prev, { id, name: name.trim(), sort_order: prev.length }])
        toast.success('Catégorie créée')
      }
      setDialogOpen(false)
    } catch (e: any) { toast.error(e.message) }
    setSaving(false)
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deleteCategorieEquipeFn({ data: { id: deleteTarget.id } })
      setItems(prev => prev.filter(i => i.id !== deleteTarget.id))
      toast.success('Catégorie supprimée')
      setDeleteTarget(null)
    } catch (e: any) { toast.error(e.message) }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = items.findIndex(i => i.id === active.id)
    const newIndex = items.findIndex(i => i.id === over.id)
    const reordered = arrayMove(items, oldIndex, newIndex)
    setItems(reordered)
    try {
      await reorderCategoriesEquipeFn({ data: { orderedIds: reordered.map(i => i.id) } })
    } catch (e: any) {
      toast.error(e.message)
      setItems(items)
    }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Catégories d'équipes</h1>
          <p className="text-sm text-muted-foreground mt-1">Glissez-déposez pour réordonner. L'ordre définit l'affichage des filtres sur la page Équipes.</p>
        </div>
        <Button onClick={openCreate}>+ Ajouter</Button>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={items.map(i => i.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {items.length === 0 && <p className="text-center text-muted-foreground py-8">Aucune catégorie</p>}
            {items.map(item => (
              <SortableRow key={item.id} item={item} onEdit={openEdit} onDelete={setDeleteTarget} />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      <Dialog open={dialogOpen} onOpenChange={v => { if (!v) setDialogOpen(false) }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{editing ? 'Modifier la catégorie' : 'Nouvelle catégorie'}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Ex: Seniors"
              onKeyDown={e => e.key === 'Enter' && onSave()}
              autoFocus
            />
            <Button className="w-full" onClick={onSave} disabled={saving || !name.trim()}>
              {editing ? 'Mettre à jour' : 'Créer'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Supprimer la catégorie"
        description={`Supprimer "${deleteTarget?.name}" ? Les équipes associées conserveront leur catégorie existante.`}
        onConfirm={onDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
