import { useState, useEffect } from "react"
import { DataTable } from "../Common/DataTable"
import { inventoryColumns } from "./InventoryColumns"
import { InventoryPublicWithRelations } from "@/client"
import { InventoryService } from "../../client" 

export default function InventoryConsult() {
  const [inventory, setInventory] = useState<InventoryPublicWithRelations[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchInventoryData = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      const data = await InventoryService.readInventoryWithRelations({
        skip: 0,
        limit: 100
      })
      setInventory(data)

    } catch (err) {
      setError("No se pudieron cargar las existencias de inventario.")
      console.error("Error cargando inventario:", err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchInventoryData()
  }, [])

  if (isLoading) {
    return <div className="text-center p-4 text-slate-500">Cargando existencias...</div>
  }

  if (error) {
    return <div className="text-center p-4 text-red-500 bg-red-50 dark:bg-red-950/20 rounded-md">{error}</div>
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Consulta de Inventario</h2>
        <p className="text-sm text-muted-foreground">
          Niveles de stock actuales filtrados por tus zonas de acceso asignadas.
        </p>
      </div>

      <div>
        {/* Renderiza tu tabla nativa que unifica los estilos oscuros */}
        <DataTable columns={inventoryColumns} data={inventory} />
      </div>
    </div>
  )
}