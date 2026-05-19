import { useNavigate } from "@tanstack/react-router"
import { useState, useEffect } from "react"
import { Location, LocationsService } from "../../client"
import { type ColumnDef } from "@tanstack/react-table"
import { MoreHorizontal, Edit, Trash2, UserCheck2 } from "lucide-react"

import { DataTable } from "../Common/DataTable"
import CreateLocationModal from "@/components/Admin/CreateLocationModal"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import DeleteLocationDialog from "./DeleteLocationDialog"
import EditLocationModal from "./EditLocationModal"

interface ColumnProps{
  onEdit: (location: Location) => void
  onDelete: (id: string, name:string) => void
}

export const getColumns = ({ onEdit, onDelete }: ColumnProps): ColumnDef<Location>[] =>[
  {
    accessorKey: "id",
    header: "ID",
    cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground">{row.getValue("id")}</span>,
  },
  {
    accessorKey: "name",
    header: "Nombre",
    cell: ({ row }) => <span className="font-medium text-foreground">{row.getValue("name")}</span>,
  },
  {
    accessorKey: "addr",
    header: "Direccion",
    cell: ({ row }) => <span className="text-muted-foreground">{row.getValue("addr") || "Sin Direccion"}</span>,
  },
   {
    accessorKey: "created_by",
    header: "Creado por",
    cell: ({ row }) => <span className="text-muted-foreground">{row.getValue("created_by") }</span>,
  },
  {
    id: "actions",
    header: "Acciones",
    cell: ({ row }) => {
      const location = row.original
      const navigate = useNavigate()

      return (
        <DropdownMenu>
          {/* El botón de los tres puntos (...) */}
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Abrir menú</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>Operaciones</DropdownMenuLabel>
            <DropdownMenuSeparator />
            
            <DropdownMenuItem 
              onClick={() => onEdit(location)} 
              className="gap-2 cursor-pointer"
            >
              <Edit className="h-4 w-4 text-muted-foreground" />
              Editar localización
            </DropdownMenuItem>
            
            <DropdownMenuItem 
              onClick={() => {
                if (location.id) onDelete(location.id, location.name)
              }} 
              className="gap-2 text-destructive focus:text-destructive cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              Eliminar localicion
            </DropdownMenuItem>

            <DropdownMenuItem 
              onClick={() => {
                if (location.id) navigate({ to: `/admin/locations/${location.id}/users` })
              }} 
              className="gap-2 cursor-pointer"
            >
              <UserCheck2 className="h-4 w-4 text-muted-foreground" />
              Asignar / Revocar Usuarios
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        
      )
    },
  },
]

export default function LocationTable() {
  const [locations, setLocations] = useState<Location[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null)
  const [selectedLocationName, setSelectedLocationName] = useState<string | null>(null)

  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [locationToEdit, setLocationToEdit] = useState<Location | null>(null)

  const fetchLocations = async () => {
        try{
            setIsLoading(true)
            const data = await LocationsService.readLocatios()
            setLocations(data)
        }catch(err){
            setError("No se pueden cargar locaciones:")
            console.error("Error cargando locaciones", err)
        } finally{
            setIsLoading(false)
        }
    }
  useEffect(() => {
    fetchLocations()
  }, [])

  const handleOpenEdit = (location: Location) => {
    setLocationToEdit(location) 
    setIsEditModalOpen(true)    
  }

  const handleOpenDelte = async (id: string, name: string) =>{
      setSelectedLocationId(id)
      setSelectedLocationName(name)
      setIsDeleteDialogOpen(true)
    } 

  const columns = getColumns({onEdit: (location) => handleOpenEdit(location), onDelete:(id, name) => handleOpenDelte(id, name)})

  if (isLoading) {
    return <div className="text-center p-4 text-slate-500">Cargando localizaciones...</div>
  }

  if (error) {
    return <div className="text-center p-4 text-red-500 bg-red-50 rounded-md">{error}</div>
  }
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Gestión de Locaciones</h2>
          <p className="text-sm text-muted-foreground">
            Zonas de acceso administradas para los usuarios del sistema.
          </p>
        </div>
        <CreateLocationModal onLocationCreated={fetchLocations} />
      </div>

      <div className="rounded-md border bg-card text-card-foreground shadow-sm p-4">
        <DataTable columns={columns} data={locations} />

        <DeleteLocationDialog
        isOpen={isDeleteDialogOpen}
        locationId={selectedLocationId}
        locationName={selectedLocationName}
        onClose={() => setIsDeleteDialogOpen(false)}
        onDeleted={fetchLocations}
      />

      <EditLocationModal
        isOpen={isEditModalOpen}
        location={locationToEdit}
        onClose={() => {
          setIsEditModalOpen(false)
          setLocationToEdit(null) 
        }}
        onLocationUpdated={fetchLocations}
      />
      </div>
    </div>
  )
}