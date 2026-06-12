import { useState, useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
// Importa tus servicios autogenerados por Bun
import { ProductsService, LocationsService, MovementsService, MovementCreate, MovementType, MovementReason } from "@/client"
import { ProductSearchSelect } from "./ProductCombo"

// 1. CORRECCIÓN: Separamos las interfaces para que cada catálogo tenga sus propiedades reales
interface ProductOption {
  sku: string  // <-- Cambiado de 'id' a 'sku' para alinearse con ProductCombo
  name: string
}

interface LocationOption {
  id: string
  name: string
}

export default function AddStockForm() {
  // 2. CORRECCIÓN: El estado ahora maneja la interfaz ProductOption con SKU
  const [products, setProducts] = useState<ProductOption[]>([])
  const [locations, setLocations] = useState<LocationOption[]>([])
  const [isLoadingLists, setIsLoadingLists] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const { control, register, handleSubmit, reset } = useForm<MovementCreate>()

  // Cargar catálogos para los Dropdowns al montar el componente
  useEffect(() => {
    const loadFormDependencies = async () => {
      try {
        setIsLoadingLists(true)
        const [productsData, locationsData] = await Promise.all([
          ProductsService.readProductList({ limit: 200 }),
          LocationsService.readAccsesibleLocations() 
        ])
        
        // 3. CORRECCIÓN: Mapeamos usando el SKU como identificador en la UI
        const mappedProducts = productsData
          .filter(p => p.sku !== undefined) // Validamos que tenga SKU disponible
          .map(p => ({
            sku: p.sku as string, // Usamos el sku como la llave/valor principal
            name: p.name || "Producto sin nombre"
          }))

        const mappedLocations = locationsData
          .filter(l => l.id !== undefined)
          .map(l => ({
            id: l.id as string,
            name: l.name
          }))
        
        setProducts(mappedProducts)
        setLocations(mappedLocations)
      } catch (err) {
        console.error("Error cargando dependencias del formulario:", err)
      } finally {
        setIsLoadingLists(false)
      }
    }

    loadFormDependencies()
  }, [])

  // Función de bloqueo de caracteres inválidos que implementamos antes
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

  const onSubmit = async (data: any) => {
    try {
      setIsSubmitting(true)
      setMessage(null)

      // 4. CORRECCIÓN: Como el formulario ahora captura el 'sku', lo enviamos al backend.
      // NOTA: Asegúrate de que el endpoint de 'createInventoryMovement' (Restock) también acepte 'sku' en el backend.
      // Si ese endpoint todavía requiere 'product_id', avísame y hacemos la traducción aquí.
      const payload: any = {
        sku: data.sku, // React Hook Form guardó el SKU aquí porque es lo que retorna el combo
        location_id: data.location_id,
        quantity: data.quantity, 
        invoice: data.invoice || null,
        observations: data.observations || null,
        movement_type: "Entrada" as MovementType,       
        movement_subtype: "Compra/Restock" as MovementReason, 
      }

      await MovementsService.createInventoryMovement({ requestBody: payload })
      
      setMessage({ type: "success", text: "¡Abastecimiento de stock procesado e indexado correctamente!" })
      reset() // Limpia el formulario tras el éxito
    } catch (err: any) {
      console.error("Error al registrar restock:", err)
      setMessage({ 
        type: "error", 
        text: err.body?.detail || "Error interno del servidor al afectar el inventario." 
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoadingLists) {
    return <div className="text-center p-6 text-muted-foreground">Cargando catálogos de almacén...</div>
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Añadir Stock (Restock)</h2>
        <p className="text-sm text-muted-foreground">
          Registra entradas de mercancía por compras o reabastecimiento técnico directo a una zona.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 bg-slate-900/40 p-6 rounded-lg border border-slate-800">
        
        {message && (
          <div className={`p-3 rounded text-sm font-medium ${
            message.type === "success" ? "bg-emerald-950/30 text-emerald-400 border border-emerald-800" : "bg-destructive/10 text-destructive border border-destructive/20"
          }`}>
            {message.text}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Selector de Producto */}
          <div className="space-y-1">
            <Label htmlFor="sku">Seleccionar Producto *</Label>
            <Controller
                control={control} 
                name="sku"
                rules={{ required: true }}
                render={({ field }) => (
                <ProductSearchSelect
                    products={products} // <-- Ahora 'products' contiene { sku, name }, rompiendo el error TS2322
                    value={field.value} 
                    onChange={field.onChange} 
                />
                )}
            />
          </div>

          {/* Selector de Locación */}
          <div className="space-y-1">
            <Label htmlFor="location_id">Locación / Destino *</Label>
            <select
              id="location_id"
              required
              {...register("location_id")}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring dark:bg-background"
            >
              <option value="" className="dark:bg-slate-900 text-muted-foreground">-- Elige una zona --</option>
              {locations.map(l => (
                <option key={l.id} value={l.id} className="dark:bg-slate-900">{l.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Cantidad de entrada */}
          <div className="space-y-1">
            <Label htmlFor="quantity">Cantidad a Ingresar *</Label>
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

          {/* Lote / Referencia de Factura */}
          <div className="space-y-1">
            <Label htmlFor="invoice">Número de Lote / Factura Compra</Label>
            <Input
              id="invoice"
              placeholder="Ej: FAC-5542 o LOT-A1"
              maxLength={64}
              {...register("invoice")}
            />
          </div>
        </div>

        {/* Observaciones de auditoría */}
        <div className="space-y-1">
          <Label htmlFor="observations">Observaciones / Notas del Movimiento</Label>
          <Textarea
            id="observations"
            placeholder="Detalles adicionales sobre el proveedor, estado del empaque, etc."
            maxLength={255}
            {...register("observations")}
            className="resize-none h-20"
          />
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={isSubmitting} className="w-full md:w-auto">
            {isSubmitting ? "Procesando..." : "Proceder con el Restock"}
          </Button>
        </div>
      </form>
    </div>
  )
}