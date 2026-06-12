import { useState, useEffect } from "react"
import { Product, ProductsService } from "../../client"
import { type ColumnDef } from "@tanstack/react-table"
import { MoreVertical, Edit, Trash2 } from "lucide-react"

import { DataTable } from "../Common/DataTable"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// Componentes modales independientes (Deberás crearlos/adaptarlos igual que tus locaciones)
import CreateProductModal from "@/components/Admin/CreateProductModal"
import EditProductModal from "@/components/Admin/EditProductModal"
import DeleteProductDialog from "@/components/Admin/DeleteProductDialog"

interface ColumnProps {
  onEdit: (product: Product) => void
  onDelete: (id: string, name: string) => void
}

export const getColumns = ({ onEdit, onDelete }: ColumnProps): ColumnDef<Product>[] => [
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
    header: "Código de Barras",
    cell: ({ row }) => <span className="text-muted-foreground">{row.getValue("barcode") || "—"}</span>,
  },
  {
    accessorKey: "unit_price",
    header: "Precio",
    cell: ({ row }) => {
      const val = row.getValue("unit_price")
      const price = val ? Number(val) : 0
      return <span className="text-muted-foreground">${price.toFixed(2)}</span>
    },
  },
  {
    accessorKey: "unit",
    header: "Unidad",
    cell: ({ row }) => <span className="text-muted-foreground capitalize">{row.getValue("unit")}</span>,
  },
  {
    id: "actions",
    header: "Acciones",
    cell: ({ row }) => {
      const product = row.original

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Abrir menú</span>
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>Operaciones</DropdownMenuLabel>
            <DropdownMenuSeparator />
            
            <DropdownMenuItem 
              onClick={() => onEdit(product)} 
              className="gap-2 cursor-pointer"
            >
              <Edit className="h-4 w-4 text-muted-foreground" />
              Editar producto
            </DropdownMenuItem>
            
            <DropdownMenuItem 
              onClick={() => {
                if (product.id) onDelete(product.id, product.name)
              }} 
              className="gap-2 text-destructive focus:text-destructive cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              Eliminar producto
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )
    },
  },
]

export default function ProductTableAdmin() {
  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  // Estados para controlar diálogos/modales independientes
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null)
  const [selectedProductName, setSelectedProductName] = useState<string | null>(null)

  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [productToEdit, setProductToEdit] = useState<Product | null>(null)

  // Nota: Dejé el skip y limit altos por defecto como tu backend para acoplarlo temporalmente
  const fetchProducts = async () => {
    try {
      setIsLoading(true)
      const data = await ProductsService.readProductList({ skip: 0, limit: 100 })
      setProducts(data)
    } catch (err) {
      setError("No se pueden cargar los productos:")
      console.error("Error cargando productos", err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  const handleOpenEdit = (product: Product) => {
    setProductToEdit(product) 
    setIsEditModalOpen(true)    
  }

  const handleOpenDelete = (id: string, name: string) => {
    setSelectedProductId(id)
    setSelectedProductName(name)
    setIsDeleteDialogOpen(true)
  } 

  const columns = getColumns({
    onEdit: (product) => handleOpenEdit(product), 
    onDelete: (id, name) => handleOpenDelete(id, name)
  })

  if (isLoading) {
    return <div className="text-center p-4 text-slate-500">Cargando catálogo...</div>
  }

  if (error) {
    return <div className="text-center p-4 text-red-500 bg-red-50 rounded-md">{error}</div>
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Gestión de Catálogo</h2>
          <p className="text-sm text-muted-foreground">
            Administración centralizada de productos, códigos SKU y precios del sistema.
          </p>
        </div>
        {/* Componente de alta que usa los estilos de Shadcn */}
        <CreateProductModal onProductCreated={fetchProducts} />
      </div>

      <div>
        <DataTable columns={columns} data={products} />

        {/* Modal de confirmación de borrado */}
        <DeleteProductDialog
          isOpen={isDeleteDialogOpen}
          productId={selectedProductId}
          productName={selectedProductName}
          onClose={() => setIsDeleteDialogOpen(false)}
          onDeleted={fetchProducts}
        />

        {/* Modal de edición */}
        <EditProductModal
          isOpen={isEditModalOpen}
          product={productToEdit}
          onClose={() => {
            setIsEditModalOpen(false)
            setProductToEdit(null) 
          }}
          onProductUpdated={fetchProducts}
        />
      </div>
    </div>
  )
}