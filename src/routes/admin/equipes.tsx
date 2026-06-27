import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Trash2, GripVertical, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { getEquipesFn, createEquipeFn, updateEquipeFn, deleteEquipeFn, reorderEquipesFn, type Equipe } from '@/server/fns/equipes'
import { getCategoriesEquipeFn, type CategorieEquipe } from '@/server/fns/categories-equipe'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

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
  location: z.string().default(''),
  description: z.string(),
  calendar_url: z.string().default(''),
  horaires: z.array(horaireFormSchema).default([]),
})

export const Route = createFileRoute('/admin/equipes')({
  loader: async () => {
    const [equipes, categories] = await Promise.all([getEquipesFn(), getCategoriesEquipeFn()])
    return { equipes, categories }
  },
  component: EquipesAdmin,
})

function SortableRow({ item, onEdit, onDelete }: { item: Equipe; onEdit: (e: Equipe) => void; onDelete: (e: Equipe) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }
  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 px-4 py-3 bg-card border border-border rounded-lg"
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground touch-none"
        aria-label="Déplacer"
      >
        <GripVertical size={18} />
      </button>
      <div className="flex-1 grid grid-cols-3 gap-2 text-sm">
        <span className="font-medium">{item.name}</span>
        <span className="text-muted-foreground">{item.category}</span>
        <span className="text-muted-foreground">{item.coach}</span>
      </div>
      <span className="text-xs text-muted-foreground mr-2">{item.horaires.length} créneau{item.horaires.length !== 1 ? 'x' : ''}</span>
      <Button variant="ghost" size="icon" onClick={() => onEdit(item)}><Pencil size={16} /></Button>
      <Button variant="ghost" size="icon" onClick={() => onDelete(item)} className="text-destructive"><Trash2 size={16} /></Button>
    </div>
  )
}

function EquipesAdmin() {
  const { equipes: initialData, categories } = Route.useLoaderData()
  const [items, setItems] = useState<Equipe[]>(initialData)
  const [editing, setEditing] = useState<Equipe | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Equipe | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)

  const sensors = useSensors(useSensor(PointerSensor))

  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'horaires' })
  const errors = form.formState.errors

  function openCreate() {
    form.reset({ name: '', category: '', coach: '', location: '', description: '', calendar_url: '', horaires: [] })
    setImageUrl(null)
    setCreating(true)
  }

  function openEdit(item: Equipe) {
    form.reset({
      name: item.name,
      category: item.category,
      coach: item.coach,
      location: item.location || '',
      description: item.description,
      calendar_url: item.calendar_url || '',
      horaires: item.horaires.map(h => ({ jour: h.jour, heure: h.heure, lieu: h.lieu, sort_order: h.sort_order })),
    })
    setImageUrl(item.image_url || null)
    setEditing(item)
  }

  async function onSubmit(values: z.infer<typeof schema>) {
    const horaires = values.horaires.map((h, i) => ({ ...h, sort_order: i }))
    const payload = { ...values, image_url: imageUrl || '', days: '', hours: '', horaires }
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
          days: '', hours: '', sort_order: prev.length,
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

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = items.findIndex(i => i.id === active.id)
    const newIndex = items.findIndex(i => i.id === over.id)
    const reordered = arrayMove(items, oldIndex, newIndex)
    setItems(reordered)
    try {
      await reorderEquipesFn({ data: { orderedIds: reordered.map(i => i.id) } })
    } catch (e: any) {
      toast.error(e.message)
      setItems(items)
    }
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
          <Label>Catégorie</Label>
          <Select
            value={form.watch('category')}
            onValueChange={v => form.setValue('category', v, { shouldValidate: true })}
          >
            <SelectTrigger><SelectValue placeholder="Choisir une catégorie" /></SelectTrigger>
            <SelectContent>
              {categories.map((c: CategorieEquipe) => (
                <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.category && <p className="text-sm text-destructive mt-1">{errors.category.message}</p>}
        </div>
        <div className="col-span-2"><Label>Coach</Label><Input {...form.register('coach')} /></div>
        <div className="col-span-2"><Label>Lieu principal</Label><Input {...form.register('location')} placeholder="Gymnase Pierre Comet" /></div>
      </div>
      <div><Label>Description</Label><Textarea {...form.register('description')} /></div>
      <div><Label>Lien calendrier (URL externe)</Label><Input {...form.register('calendar_url')} placeholder="https://..." /></div>

      <div>
        <Label className="mb-2 block">Créneaux d'entraînement</Label>
        <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 mb-1 px-1">
          <span className="text-xs text-muted-foreground font-medium">Jour</span>
          <span className="text-xs text-muted-foreground font-medium">Heure</span>
          <span className="text-xs text-muted-foreground font-medium">Lieu</span>
        </div>
        <div className="space-y-2">
          {fields.map((field, index) => (
            <div key={field.id} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 items-center">
              <Input {...form.register(`horaires.${index}.jour`)} placeholder="Lundi" />
              <Input {...form.register(`horaires.${index}.heure`)} placeholder="18h-20h" />
              <Input {...form.register(`horaires.${index}.lieu`)} placeholder="Gymnase Pierre Comet" />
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

      <div className="mb-2 hidden sm:grid grid-cols-[36px_1fr_auto_auto] gap-3 px-4 text-xs text-muted-foreground font-medium">
        <span />
        <div className="grid grid-cols-3 gap-2">
          <span>Nom</span><span>Catégorie</span><span>Coach</span>
        </div>
        <span>Créneaux</span>
        <span className="w-20" />
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={items.map(i => i.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {items.length === 0 && (
              <p className="text-center text-muted-foreground py-8">Aucune équipe</p>
            )}
            {items.map(item => (
              <SortableRow key={item.id} item={item} onEdit={openEdit} onDelete={setDeleteTarget} />
            ))}
          </div>
        </SortableContext>
      </DndContext>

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
