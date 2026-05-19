import { useState } from "react"
import { LocationsService } from "@/client"

// Importamos los componentes del archivo Dialog nativo que encontraste
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

interface DeleteLocationDialogProps {
  locationId: string | null
  locationName: string | null
  isOpen: boolean
  onClose: () => void
  onDeleted: () => void
}

export default function DeleteLocationDialog({
  locationId,
  locationName,
  isOpen,
  onClose,
  onDeleted,
}: DeleteLocationDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const handleDelete = async () => {
    if (!locationId) return

    try {
      setIsDeleting(true)
      setError(null)
      
      await LocationsService.deleteLocationEndpoint({ id: locationId }) 
      
      onDeleted()
      onClose()   
    } catch (err) {
      console.error("Error al eliminar localización:", err)
      setError("No se pudo eliminar la locacion. Verifica si hay usuarios vinculados a ella.")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-destructive">¿Confirmar eliminación?</DialogTitle>
          <DialogDescription className="pt-2">
            Esta acción no se puede deshacer. Se eliminará permanentemente la locacion y todos los elementos de inventario y movimiento relacionads{" "}
            <span className="font-semibold text-foreground">"{locationName}"</span> y se revocará
            el acceso a todos los usuarios vinculados a ella.
            <span className="font-semibold text-foreground">***Esto puede provocar una perdida enorme de datos, solo hacer en caso de estar cien porciento seguro de lo que se esta haciendo***</span>
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="p-3 text-xs bg-destructive/10 text-destructive rounded-md">
            {error}
          </div>
        )}

        <DialogFooter className="mt-2">
          <Button variant="outline" onClick={onClose} disabled={isDeleting}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
            {isDeleting ? "Eliminando..." : "Eliminar Location"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}