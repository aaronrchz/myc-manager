import { useState, useEffect } from "react"
import { Plus, Search, UserCheck } from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { UsersService, LocationsAccessService } from "@/client"
import { type UserPublic } from "@/client"

interface GiveAccessModalProps {
  locationId: string
  onAccessGranted: () => void 
}

export default function GiveAccessModal({ locationId, onAccessGranted }: GiveAccessModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [allUsers, setAllUsers] = useState<UserPublic[]>([])
  const [selectedUser, setSelectedUser] = useState<UserPublic | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // 1. Cargamos todos los usuarios cuando se abre el modal
  useEffect(() => {
    if (isOpen) {
      const loadUsers = async () => {
        try {
          const response = await UsersService.readUsers()
          setAllUsers(response.data || [])
        } catch (err) {
          console.error("Error al cargar usuarios para el buscador", err)
        }
      }
      loadUsers()
    } else {
      // Limpiamos el estado al cerrar el modal
      setSearchTerm("")
      setSelectedUser(null)
    }
  }, [isOpen])

  // 2. Lógica de Filtrado: Buscamos coincidencia en ID, Nombre o Email
  const filteredUsers = allUsers.filter((user) => {
    const term = searchTerm.toLowerCase()
    const matchId = user.id.toLowerCase().includes(term)
    const matchName = (user.full_name || "").toLowerCase().includes(term)
    const matchEmail = user.email.toLowerCase().includes(term)

    return matchId || matchName || matchEmail
  })

  // 3. Envío de datos a la API
  const handleGrantAccess = async () => {
    if (!selectedUser) return

    try {
      setIsSubmitting(true)
      // Ajusta este método según el nombre exacto en tu LocationsAccessService
      await LocationsAccessService.giveUserLocationAccess({
        requestBody: {
          user_id: selectedUser.id,
          location_id: locationId
        }
      })
      
      onAccessGranted() // Avisamos a la tabla de afuera que se actualice
      setIsOpen(false)  // Cerramos el modal
    } catch (err) {
      console.error("Error al asignar acceso", err)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          Conceder Acceso
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Asignar Acceso a Locación</DialogTitle>
          <DialogDescription>
            Busca un usuario por su nombre, correo electrónico o ID para otorgarle acceso a esta instalación.
          </DialogDescription>
        </DialogHeader>

        <div className="relative my-2">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Escribe el nombre, correo o ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="max-h-[200px] overflow-y-auto border rounded-md divide-y bg-background">
          {searchTerm === "" ? (
            <div className="p-4 text-center text-xs text-muted-foreground">
              Comienza a escribir para buscar...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-4 text-center text-xs text-muted-foreground">
              No se encontraron usuarios coincidentes.
            </div>
          ) : (
            filteredUsers.map((user) => (
              <div
                key={user.id}
                onClick={() => setSelectedUser(user)}
                className={`p-3 flex justify-between items-center cursor-pointer text-sm transition-colors ${
                  selectedUser?.id === user.id
                    ? "bg-primary/10 text-primary font-medium"
                    : "hover:bg-muted"
                }`}
              >
                <div className="flex flex-col min-w-0">
                  <span className="truncate font-medium">{user.full_name || "Sin nombre"}</span>
                  <span className="text-xs text-muted-foreground truncate">{user.email}</span>
                </div>
                <span className="text-[10px] font-mono text-muted-foreground ml-2 bg-muted px-1.5 py-0.5 rounded">
                  {user.id.substring(0, 8)}...
                </span>
              </div>
            ))
          )}
        </div>
        {selectedUser && (
          <div className="mt-4 p-3 bg-muted rounded-lg flex items-center justify-between animate-in fade-in-50 duration-200">
            <div className="text-xs">
              <p className="text-muted-foreground">Usuario seleccionado:</p>
              <p className="font-semibold text-foreground">{selectedUser.full_name || selectedUser.email}</p>
            </div>
            <Button 
              onClick={handleGrantAccess} 
              disabled={isSubmitting}
              size="sm"
              className="gap-1"
            >
              <UserCheck className="h-3.5 w-3.5" />
              {isSubmitting ? "Asignando..." : "Confirmar Acceso"}
            </Button>
          </div> // <-- Aquí cerramos el div contenedor normlamente
        )} 
      </DialogContent>
    </Dialog>
  )
}