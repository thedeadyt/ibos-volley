import { useRef, useState } from 'react'
import { uploadImageFn } from '@/server/fns/upload'
import { ImageIcon, X } from 'lucide-react'
import { toast } from 'sonner'

interface Props {
  value?: string | null
  onChange: (url: string | null) => void
  label?: string
}

export function ImageUpload({ value, onChange, label = 'Image' }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { toast.error('Image trop lourde (max 5 Mo)'); return }
    setUploading(true)
    try {
      const data: string = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      const { url } = await uploadImageFn({ data: { filename: file.name, data } })
      onChange(url)
    } catch {
      toast.error("Erreur lors de l'upload")
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div>
      <p className="text-sm font-medium mb-1">{label}</p>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      <div
        onClick={() => !uploading && inputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-lg overflow-hidden transition-colors ${uploading ? 'opacity-60 cursor-wait border-gray-200' : 'cursor-pointer hover:border-brand border-gray-200'}`}
      >
        {value ? (
          <div className="relative group">
            <img src={value} alt="" className="w-full h-36 object-cover" />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <span className="text-white text-sm font-medium">Changer l'image</span>
            </div>
            <button
              type="button"
              onClick={e => { e.stopPropagation(); onChange(null) }}
              className="absolute top-1 right-1 bg-black/60 rounded-full p-1 text-white hover:bg-red-500 transition-colors"
            >
              <X size={12} />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-28 gap-2 text-gray-400">
            {uploading
              ? <div className="animate-spin h-6 w-6 border-2 border-brand border-t-transparent rounded-full" />
              : <ImageIcon size={24} />}
            <span className="text-xs">{uploading ? 'Upload en cours...' : 'Cliquer pour ajouter une image'}</span>
          </div>
        )}
      </div>
    </div>
  )
}
