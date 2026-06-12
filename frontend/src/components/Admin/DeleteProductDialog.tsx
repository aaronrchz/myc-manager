import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ProductsService } from "@/client"
interface DeleteProductDialogProps {
  isOpen: boolean
  productId: string | null
  productName: string | null
  onClose: () => void
  onDeleted: () => void
}

export default function DeleteProductDialog({
  isOpen,
  productId,
  productName,
  onClose,
  onDeleted,
}: DeleteProductDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    if (!productId) return
    try {
      setIsDeleting(true)
      // Simulación de borrado o llamada al endpoint destructivo:
      console.log(`Petición de borrado para ID: ${productId}`)
      await ProductsService.deleteProductCatalog({ id: productId })

      onClose()
      onDeleted()
    } catch (err) {
      console.error("Error eliminando producto:", err)
      alert("No se pudo eliminar el producto.")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-destructive">¿Confirmar Eliminación?</DialogTitle>
          <DialogDescription>
            Esta acción no se puede deshacer. Removerás permanentemente el producto{" "}
            <span className="font-semibold text-foreground">"{productName}"</span> del catálogo de inventario.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0 pt-4">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isDeleting}>
            Cancelar
          </Button>
          <Button 
            type="button" 
            variant="destructive" 
            onClick={handleDelete} 
            disabled={isDeleting}
          >
            {isDeleting ? "Eliminando..." : "Eliminar de Catálogo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}