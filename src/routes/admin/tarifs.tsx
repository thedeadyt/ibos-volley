import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Pencil, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { getTarifsFn, updateEquipePriceFn, type EquipeTarif } from '@/server/fns/tarifs'

// Remplacer par l'URL réelle quand disponible
const FEDERATION_URL = 'https://alex2.dev'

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
  const [equipes, setEquipes] = useState<EquipeTarif[]>(initialData)
  const [editing, setEditing] = useState<EquipeTarif | null>(null)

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

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tarifs d'inscription</h1>
          <p className="text-sm text-muted-foreground mt-1">Prix d'inscription par équipe affiché sur la page Inscription du site</p>
        </div>
        {FEDERATION_URL && (
          <Button variant="outline" asChild>
            <a href={FEDERATION_URL} target="_blank" rel="noopener noreferrer">
              Site fédération <ExternalLink size={14} className="ml-2" />
            </a>
          </Button>
        )}
      </div>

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
                min="0.01"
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
