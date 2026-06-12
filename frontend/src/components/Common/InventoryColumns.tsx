import { type ColumnDef } from "@tanstack/react-table"
import { InventoryPublicWithRelations } from "@/client" // Ajusta la ruta a tus tipos

export const inventoryColumns: ColumnDef<InventoryPublicWithRelations>[] = [
  {
    accessorKey: "product_sku",
    header: "SKU",
    cell: ({ row }) => (
      <span className="font-mono text-xs text-muted-foreground">
        {row.getValue("product_sku")}
      </span>
    ),
  },
  {
    accessorKey: "product_name",
    header: "Producto",
    cell: ({ row }) => (
      <span className="font-medium text-foreground">
        {row.getValue("product_name")}
      </span>
    ),
  },
  {
    accessorKey: "location_name",
    header: "Locación / Zona",
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {row.getValue("location_name")}
      </span>
    ),
  },
  {
    accessorKey: "lot",
    header: "Lote / Factura",
    cell: ({ row }) => (
      <span className="font-mono text-xs text-muted-foreground">
        {row.getValue("lot") || "—"}
      </span>
    ),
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
]