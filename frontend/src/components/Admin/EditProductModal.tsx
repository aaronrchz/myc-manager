import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Product, ProductUpdate, ProductsService } from "../../client"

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

const UNIT_OPTIONS = [
  { value: "Pz", label: "Pieza (Pz)" },
  { value: "Kg", label: "Kilogramo (Kg)" },
  { value: "L", label: "Litro (L)" },
  { value: "M", label: "Metro (M)" },
]

interface EditProductModalProps {
  isOpen: boolean
  product: Product | null
  onClose: () => void
  onProductUpdated: () => void
}

export default function EditProductModal({ isOpen, product, onClose, onProductUpdated }: EditProductModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { register, handleSubmit, reset } = useForm<ProductUpdate>()

  useEffect(() => {
    if (product) {
      reset({
        name: product.name,
        // Al registrar el objeto completo en el reset, aseguramos que el valor persista
        barcode: product.barcode || "",
        brand: product.brand || "Generic",
        unit_price: product.unit_price,
        unit: product.unit,
        minimum_stock: product.minimum_stock,
      })
    }
  }, [product, reset])

  const onSubmit = async (data: ProductUpdate) => {
    if (!product?.id) return
    try {
      setIsSubmitting(true)
      const payload: ProductUpdate = {
        ...data,
        unit_price: Number(data.unit_price),
        minimum_stock: Number(data.minimum_stock),
      }

      await ProductsService.updateProductCatalog({ id: product.id, requestBody: payload })
      onClose()
      onProductUpdated()
    } catch (err) {
      console.error("Error editando producto:", err)
      alert("Error al actualizar el producto.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Editar Producto</DialogTitle>
          <DialogDescription>
            Modifica los parámetros del producto. El SKU no es modificable.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <div className="space-y-1">
            <Label htmlFor="edit-name">Nombre del Producto *</Label>
            <Input id="edit-name" required minLength={8} maxLength={128} {...register("name")} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="edit-sku">SKU</Label>
              {/* CORRECCIÓN: Pasamos el valor directamente al value controlado por el estado del product */}
              <Input 
                id="edit-sku"
                value={product?.sku || ""} 
                disabled 
                className="bg-muted text-muted-foreground cursor-not-allowed opacity-80" 
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-barcode">Código de Barras</Label>
              <Input id="edit-barcode" maxLength={43} {...register("barcode")} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="edit-brand">Marca</Label>
              <Input id="edit-brand" {...register("brand")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-unit">Unidad de Medida *</Label>
              {/* CORRECCIÓN: Dropdown dinámico para el Enum */}
              <select
                id="edit-unit"
                required
                {...register("unit")}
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
              <Label htmlFor="edit-price">Precio Unitario ($) *</Label>
              <Input id="edit-price" type="number" step="0.01" required {...register("unit_price")} onKeyDown={blockInvalidChar}/>
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-stock">Stock Mínimo *</Label>
              <Input id="edit-stock" type="number" step="0.01" required {...register("minimum_stock")} onKeyDown={blockInvalidChar}/>
            </div>
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Guardando..." : "Guardar Cambios"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}