import { useState } from "react"
import { useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ProductCreate, ProductsService } from "../../client"

const UNIT_OPTIONS = [
  { value: "Pz", label: "Pieza (Pz)" },
  { value: "Kg", label: "Kilogramo (Kg)" },
  { value: "L", label: "Litro (L)" },
  { value: "M", label: "Metro (M)" },
]

const blockInvalidChar = (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (
    ["Backspace", "Tab", "Delete", "ArrowLeft", "ArrowRight", "End", "Home", "."].includes(e.key) ||
    /^[0-9]$/.test(e.key)
  ) {
    if (e.key === "." && e.currentTarget.value.includes(".")) {
      e.preventDefault()
    }
    return
  }
  e.preventDefault()
}

interface CreateProductModalProps {
  onProductCreated: () => void
}

export default function CreateProductModal({ onProductCreated }: CreateProductModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { register, handleSubmit, reset } = useForm<ProductCreate>()

  const onSubmit = async (data: ProductCreate) => {
    try {
      setIsSubmitting(true)
      // Ajuste para Typescript: si envían strings vacíos en campos opcionales, pasamos undefined
      const payload: ProductCreate = {
        ...data,
        sku: data.sku || undefined,
        barcode: data.barcode || undefined,
        unit_price: Number(data.unit_price),
        minimum_stock: Number(data.minimum_stock),
      }

      await ProductsService.registerSingleProduct({ requestBody: payload })
      reset()
      setIsOpen(false)
      onProductCreated()
    } catch (err) {
      console.error("Error creando producto:", err)
      alert("Error al registrar el producto.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="bg-emerald-600 hover:bg-emerald-700 text-white">
          + Nuevo Producto
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Registrar Producto</DialogTitle>
          <DialogDescription>
            Agrega un nuevo producto al catálogo técnico. El SKU se autogenerará si se deja vacío.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <div className="space-y-1">
            <Label htmlFor="name">Nombre del Producto *</Label>
            <Input id="name" required minLength={8} maxLength={128} {...register("name")} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="sku">SKU (Opcional)</Label>
              <Input id="sku" placeholder="PROD-00000" {...register("sku")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="barcode">Código de Barras</Label>
              <Input id="barcode" maxLength={43} {...register("barcode")} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="brand">Marca</Label>
              <Input id="brand" defaultValue="Generic" {...register("brand")} />
            </div>
           <div className="space-y-1">
            <Label htmlFor="unit">Unidad de Medida *</Label>
            <select
                id="unit"
                required
                {...register("unit")}
                defaultValue="Pz"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring dark:bg-background dark:text-foreground"
            >
                {UNIT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="dark:bg-slate-900">
                    {opt.label}
                </option>
                ))}
            </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="unit_price">Precio Unitario ($) *</Label>
              <Input id="unit_price" type="number" step="0.01" required {...register("unit_price")} onKeyDown={blockInvalidChar} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="minimum_stock">Stock Mínimo Alerta *</Label>
              <Input id="minimum_stock" type="number" step="0.01" required {...register("minimum_stock")} onKeyDown={blockInvalidChar} />
            </div>
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Guardando..." : "Dar de Alta"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}