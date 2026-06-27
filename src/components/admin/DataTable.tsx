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
