import { useState, useEffect } from "react"
import { ProductPublic, ProductsService } from "../../client"
import { type ColumnDef } from "@tanstack/react-table"
import { ArrowLeft, ArrowRight } from "lucide-react"

import { DataTable } from "../Common/DataTable"


export const getColumns = (): ColumnDef<ProductPublic>[] =>[
  {
    accessorKey: "sku",
    header: "SKU",
    cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground">{row.getValue("sku")}</span>,
  },
  {
    accessorKey: "name",
    header: "Nombre",
    cell: ({ row }) => <span className="font-medium text-foreground">{row.getValue("name")}</span>,
  },
  {
    accessorKey: "barcode",
    header: "Codigo de Barras",
    cell: ({ row }) => <span className="text-muted-foreground">{row.getValue("barcode") || "sin codigo de barras"}</span>,
  },
   {
    accessorKey: "brand",
    header: "Marca",
    cell: ({ row }) => <span className="text-muted-foreground">{row.getValue("brand") }</span>,
  },
  {
    accessorKey: "unit_price",
    header: "Precio Unitario",
    cell: ({ row }) => <span className="text-muted-foreground">{row.getValue("unit_price") }</span>,
  },
  {
    accessorKey: "unit",
    header: "Unidad",
    cell: ({ row }) => <span className="text-muted-foreground">{row.getValue("unit") }</span>,
  },
  {
    accessorKey: "minimum_stock",
    header: "Stock Minimo",
    cell: ({ row }) => <span className="text-muted-foreground">{row.getValue("minimum_stock") }</span>,
  },
]


export default function ProductsPublicTable() {
  const [products, setProducts] = useState<ProductPublic[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState<number>(0)
  const [pageSize, setPageSize] = useState<number>(10)


  const fetchProducts = async () => {
        try{
            setIsLoading(true)
            setError(null)

            const skip= page* pageSize
            const limit = pageSize

            const data = await ProductsService.readPublicProductList({skip: skip, limit: limit})
            setProducts(data)
        }catch(err){
            setError("No se puede cargar catalogo de productos:")
            console.error("Error cargando products", err)
        } finally{
            setIsLoading(false)
        }
    }
  useEffect(() => {
    fetchProducts()
  }, [page, pageSize])

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize)
    setPage(0) 
  }

  const columns = getColumns()

  if (isLoading) {
    return <div className="text-center p-4 text-slate-500">Cargando catalogo...</div>
  }

  if (error) {
    return <div className="text-center p-4 text-red-500 bg-red-50 rounded-md">{error}</div>
  }
  return (
    <div className="space-y-4">
      <div>
      </div>

        <div className="flex items-center space-x-2">
          <p className="text-sm font-medium">Filas por página</p>
          <select
            value={pageSize}
            onChange={(e) => handlePageSizeChange(Number(e.target.value))}
            className="h-8 w-[70px] rounded-md border bg-transparent p-1 text-sm"
          >
            {[10, 20, 30, 50].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      <div>
        <DataTable columns={columns} data={products} />
      </div>

      {/* 4. Controladores visuales de paginación (UI) */}
      <div className="flex items-center justify-end space-x-2 py-4">
        <button
          className="px-3 py-1 text-sm bg-secondary text-secondary-foreground rounded-md disabled:opacity-50"
          onClick={() => setPage((old) => Math.max(old - 1, 0))}
          disabled={page === 0 || isLoading}
        >
          <ArrowLeft/>
        </button>
        <span className="text-sm text-muted-foreground">
          Página {page + 1}
        </span>
        <button
          className="px-3 py-1 text-sm bg-secondary text-secondary-foreground rounded-md disabled:opacity-50"
          onClick={() => setPage((old) => old + 1)}
          disabled={products.length < pageSize || isLoading} 
        >
          <ArrowRight/>
        </button>
      </div>
    </div>
  )
}