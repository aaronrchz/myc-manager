import { useState } from "react"
import { useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { MovementsService, MovementCreate, MovementType, InventoryPublicWithRelations } from "@/client"

interface ModifyStockModalProps {
  item: InventoryPublicWithRelations | null
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export default function ModifyStockModal({ item, isOpen, onClose, onSuccess }: ModifyStockModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  
  const { register, handleSubmit, watch, reset } = useForm<MovementCreate>()
  
  // Monitoreamos el tipo elegido (Entrada / Salida) para cambiar las razones dinámicamente
  const selectedType = watch("movement_type", "Salida" as MovementType)

  if (!item) return null

  const blockInvalidChar = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (["Backspace", "Tab", "Delete", "ArrowLeft", "ArrowRight", "."].includes(e.key) || /^[0-9]$/.test(e.key)) {
      if (e.key === "." && e.currentTarget.value.includes(".")) e.preventDefault()
      return
    }
    e.preventDefault()
  }

  const onSubmit = async (data: any) => {
    try {
      setIsSubmitting(true)
      setErrorMsg(null)

      const payload: MovementCreate = {
        sku: item.product_sku,
        location_id: item.location_id,
        quantity: data.quantity,
        invoice: item.lot, // Mantenemos el lote original o lo dejamos opcional
        observations: data.observations, // Obligatorio por auditoría en la UI
        movement_type: data.movement_type,
        movement_subtype: data.movement_subtype,
      }

      await MovementsService.createInventoryMovement({ requestBody: payload })
      
      reset()
      onSuccess()
      onClose()
    } catch (err: any) {
      console.error("Error al modificar inventario:", err)
      setErrorMsg(err.body?.detail || "Error al procesar el ajuste de inventario.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {!open && onClose()}}>
      <DialogContent className="sm:max-w-[500px] dark:bg-slate-950 border-slate-800">
        <DialogHeader>
          <DialogTitle>Modificar Existencias Manualmente</DialogTitle>
          <DialogDescription>
            Estás alterando el stock de <strong>{item.product_name}</strong> en <strong>{item.location_name}</strong>.
          </DialogDescription>
        </DialogHeader>

        {errorMsg && (
          <div className="p-3 rounded text-sm font-medium bg-destructive/10 text-destructive border border-destructive/20">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          {/* Fila de Contexto Bloqueada */}
          <div className="grid grid-cols-2 gap-4 p-3 bg-slate-900/50 rounded-md border border-slate-800/60 text-xs text-muted-foreground">
            <div> SKU: <span className="text-foreground font-mono block">{item.product_sku}</span></div>
            <div> Stock Actual: <span className="text-foreground font-bold block">{Number(item.quantity).toFixed(2)}</span></div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Tipo de Ajuste */}
            <div className="space-y-1">
              <Label htmlFor="movement_type">Tipo de Ajuste</Label>
              <select
                id="movement_type"
                {...register("movement_type")}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring dark:bg-background"
              >
                <option value="Salida" className="dark:bg-slate-900">Salida (Resta)</option>
                <option value="Entrada" className="dark:bg-slate-900">Entrada (Suma)</option>
              </select>
            </div>

            {/* Razón / Subtipo según el Tipo */}
            <div className="space-y-1">
              <Label htmlFor="movement_subtype">Razón del Ajuste</Label>
              <select
                id="movement_subtype"
                required
                {...register("movement_subtype")}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring dark:bg-background"
              >
                {selectedType === ("Salida" as MovementType) ? (
                  <>
                    <option value="Mermas/Daños" className="dark:bg-slate-900">
                      Mermas / Daños
                    </option>
                    <option value="Ajuste de Inventario (Salida)" className="dark:bg-slate-900">
                      Ajuste de Inventario (Salida)
                    </option>
                    <option value="Retiro de Proveedor" className="dark:bg-slate-900">
                      Retiro de Proveedor
                    </option>
                  </>
                ) : (
                  <>
                    <option value="Ajuste de Inventario (Entrada)" className="dark:bg-slate-900">
                      Ajuste de Inventario (Entrada)
                    </option>
                    <option value="Devolución de Cliente" className="dark:bg-slate-900">
                      Devolución de Cliente
                    </option>
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Cantidad a alterar */}
          <div className="space-y-1">
            <Label htmlFor="quantity">Cantidad a afectar *</Label>
            <Input
              id="quantity"
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="0.00"
              {...register("quantity")}
              onKeyDown={blockInvalidChar}
            />
          </div>

          {/* Justificación obligatoria */}
          <div className="space-y-1">
            <Label htmlFor="observations">Justificación del Ajuste *</Label>
            <Textarea
              id="observations"
              required
              placeholder="Escribe la razón detallada (Ej: Se rompió empaque en traslado o error de conteo inicial)"
              maxLength={255}
              {...register("observations")}
              className="resize-none h-20"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting} className="bg-amber-600 hover:bg-amber-700 text-white">
              {isSubmitting ? "Procesando..." : "Aplicar Ajuste"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}