import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { LocationUpdate, LocationsService, Location } from "@/client"

const locationSchema = z.object({
  name: z.string().min(3, "El nombre debe de tener al menos 3 caracteres").max(50),
  addr: z.string().max(150),
})

type LocationFormValues = z.infer<typeof locationSchema> & LocationUpdate

interface EditLocationModalProps {
  location: Location | null // La locación seleccionada desde la tabla
  isOpen: boolean
  onClose: () => void
  onLocationUpdated: () => void // Para refrescar la tabla al terminar
}

export default function EditLocationModal({
  location,
  isOpen,
  onClose,
  onLocationUpdated,
}: EditLocationModalProps){
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LocationFormValues>({
    resolver: zodResolver(locationSchema),
    defaultValues: { name: "", addr: "" },
  })
  useEffect(() => {
    if (location) {
      reset({
        name: location.name,
        addr: location.addr,
      })
    }
  }, [location, reset])
  const onSubmit = async (data: LocationFormValues) => {
    if (!location?.id) return

    try {
      setIsSubmitting(true)
      setErrorMessage(null)

      await LocationsService.updateLocationEndpoint({
        id: location.id,
        requestBody: data,
      })

      onLocationUpdated() // Refrescamos la tabla principal
      onClose() // Cerramos el modal
    } catch (err) {
      console.error("Error al actualizar la locación:", err)
      setErrorMessage("Hubo un error al actualizar la locación. Intenta de nuevo.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar Localización</DialogTitle>
          <DialogDescription>
            Modifica los detalles de la zona de acceso seleccionada.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div className="p-3 text-xs bg-destructive/10 text-destructive rounded-md">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="text-sm font-medium leading-none">Nombre de la Zona</label>
            <input
              {...register("name")}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring mt-1.5"
            />
            {errors.name && (
              <p className="text-xs text-destructive mt-1">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="text-sm font-medium leading-none">Dirección</label>
            <textarea
              {...register("addr")}
              className="flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring mt-1.5"
            />
            {errors.addr && (
              <p className="text-xs text-destructive mt-1">{errors.addr.message}</p>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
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