import { useState, useEffect } from "react"
import { type ColumnDef } from "@tanstack/react-table"
import { Edit3 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DataTable } from "../Common/DataTable"
import ModifyStockModal from "./ModifyStockModal"
import { InventoryService, InventoryPublicWithRelations } from "@/client"

export default function InventoryModifyPage() {
  const [inventory, setInventory] = useState<InventoryPublicWithRelations[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  // Estados para controlar el Modal flotante
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState<InventoryPublicWithRelations | null>(null)

  const fetchInventoryData = async () => {
    try {
      setIsLoading(true)
      setError(null)
      const data = await InventoryService.readInventoryWithRelations({ skip: 0, limit: 150 })
      setInventory(data)
    } catch (err) {
      setError("No se pudieron cargar las existencias para modificaciones.")
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchInventoryData()
  }, [])

  // Definición de columnas locales para poder abrir el modal desde la celda de acción
  const columns: ColumnDef<InventoryPublicWithRelations>[] = [
    {
      accessorKey: "product_sku",
      header: "SKU",
      cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground">{row.getValue("product_sku")}</span>,
    },
    {
      accessorKey: "product_name",
      header: "Producto",
      cell: ({ row }) => <span className="font-medium">{row.getValue("product_name")}</span>,
    },
    {
      accessorKey: "location_name",
      header: "Locación / Zona",
      cell: ({ row }) => <span className="text-muted-foreground">{row.getValue("location_name")}</span>,
    },
    {
      accessorKey: "lot",
      header: "Lote",
      cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground">{row.getValue("lot") || "—"}</span>,
    },
    {
      accessorKey: "quantity",
      header: "Existencia",
      cell: ({ row }) => {
        const qty = Number(row.getValue("quantity"))
        return (
          <span className={`font-bold ${qty <= 0 ? "text-destructive" : "text-emerald-500"}`}>
            {qty.toFixed(2)}
          </span>
        )
      },
    },
    {
      id: "actions",
      header: "Acción",
      cell: ({ row }) => {
        const currentRecord = row.original
        return (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 text-amber-500 hover:text-amber-600 hover:bg-amber-500/10"
            onClick={() => {
              setSelectedItem(currentRecord)
              setIsModalOpen(true)
            }}
          >
            <Edit3 className="h-4 w-4" />
            <span className="sr-only">Ajustar stock</span>
          </Button>
        )
      },
    },
  ]

  if (isLoading) return <div className="text-center p-4 text-slate-500">Cargando inventario modificable...</div>
  if (error) return <div className="text-center p-4 text-red-500">{error}</div>

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Modificar Inventario (Mermas / Ajustes)</h2>
        <p className="text-sm text-muted-foreground">
          Selecciona un producto de la lista para declarar piezas dañadas, pérdidas o correcciones de auditoría de zona.
        </p>
      </div>

      <div>
        <DataTable columns={columns} data={inventory} />
      </div>

      {/* Modal flotante inyectado de forma segura */}
      <ModifyStockModal
        isOpen={isModalOpen}
        item={selectedItem}
        onClose={() => {
          setIsModalOpen(false)
          setSelectedItem(null)
        }}
        onSuccess={fetchInventoryData} // Si es exitoso, re-consulta la BD para refrescar las cantidades en la tabla al instante
      />
    </div>
  )
}