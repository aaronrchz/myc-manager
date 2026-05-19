import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Plus } from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { LocationCreate, LocationsService } from "@/client"

const locationSchema = z.object({
    name: z.string().min(3, "El nombre debe de terner al menos 3 caracteres").max(50),
    addr: z.string().max(150)
})

type LocationFormValues = z.infer<typeof locationSchema> & LocationCreate

interface CreateLocationModalProps {
    onLocationCreated: () => void
}

export default function CreateLocationModal({ onLocationCreated }: CreateLocationModalProps){
    const [isOpen,  setIsOpen] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [errorMessage, setErrorMessage] = useState<string | null >(null)

    const{
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<LocationFormValues>({
            resolver: zodResolver(locationSchema),
            defaultValues: { name: "", addr: ""},
        })
    const onSubmit = async (data: LocationFormValues) => {
        try{
        setIsSubmitting(true)
        setErrorMessage(null)
        await LocationsService.createLocationEndpoint({requestBody: data})
        reset()
        setIsOpen(false)
        onLocationCreated()
        } catch(err){
            console.error("Error al creal locacion", err)
            setErrorMessage("Hubo un error al guardar la locacion. Intenta de nuevo mas tarde")
        } finally {
            setIsSubmitting(false)
        }
    }
    return (<Dialog open={isOpen} onOpenChange={setIsOpen}>
          
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> Nueva Localización
            </Button>
          </DialogTrigger>

          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Crear Nueva Locacion</DialogTitle>
              <DialogDescription>
                Añade una nueva área de acceso al sistema para los usuarios.
              </DialogDescription>
            </DialogHeader>

            {errorMessage && (
              <div className="p-3 text-xs bg-destructive/10 text-destructive rounded-md">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="text-sm font-medium leading-none">Nombre</label>
                <input
                  {...register("name")}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring mt-1.5"
                  placeholder="Ej. Almacén Componentes"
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
                  placeholder="Especifica la ubicación física o detalles..."
                />
                {errors.addr && (
                  <p className="text-xs text-destructive mt-1">{errors.addr.message}</p>
                )}
              </div>

              <DialogFooter className="pt-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => { setIsOpen(false); reset(); }}
                  disabled={isSubmitting}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Guardando..." : "Guardar"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
    )
}