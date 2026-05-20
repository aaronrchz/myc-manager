import { useState, useEffect } from "react"
import { type ColumnDef } from "@tanstack/react-table"
import { MoreVertical, Trash2 } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { DataTable } from "../Common/DataTable"

import { UserLocationAccess,
         LocationsAccessService,
        UsersService} from "@/client"
import GiveAccessModal from "./GiveAccessModal"


interface ColumnProps  {
    onRevoke: (userid: string) => void
}

type UserLocationAccessDescriptive = UserLocationAccess & {user_name: string, user_email: string}

export const getColumns = ({onRevoke}: ColumnProps): ColumnDef<UserLocationAccessDescriptive>[] => [
    {
    accessorKey: "user_id",
    header: "ID de usuario",
    cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground">{row.getValue("user_id")}</span>,
  },
  {
    accessorKey: "user_name",
    header: "Nombre",
    cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground">{row.getValue("user_name")}</span>,
  },
  {
    accessorKey: "user_email",
    header: "Correo",
    cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground">{row.getValue("user_email")}</span>,
  },
  {
    accessorKey: "assigned_by",
    header: "Assignado por",
    cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground">{row.getValue("assigned_by")}</span>,
  },
  {
    accessorKey: "assigned_at",
    header: "Fecha de assignacion",
    cell: ({ row }) => {
      const rawDate = row.getValue("assigned_at") as string
      
      if (!rawDate) return <span className="text-xs text-muted-foreground">-</span>

      const date = new Date(rawDate)

      const formattedDate = new Intl.DateTimeFormat("es-MX", {
        dateStyle: "medium",
        timeStyle: "short", 
      }).format(date)

      return <span className="text-xs text-muted-foreground">{formattedDate}</span>
    },
  },
  {
    id: "acctions",
    header: "Acciones",
    cell: ({ row }) => {
        const data = row.original
        return (
        <DropdownMenu>
          {/* El botón de los tres puntos (...) */}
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
              onClick={() => {
                if (data.user_id) onRevoke(data.user_id)
              }} 
              className="gap-2 text-destructive focus:text-destructive cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              Revocar accesso
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        
      )
    }
  },
]

interface UserLocationAccessTableProps {
    managedLocationId: string
}

export default function UserLocationAccessTable({managedLocationId}: UserLocationAccessTableProps) {

    const [accessList, setAccessList] = useState<UserLocationAccessDescriptive[]>([])
    const [isLoading, setIsLoading] = useState<boolean>(true)
    const [error, setError] = useState<string | null>(null)

    const handleRevokeAccess = async (user_id: string) => {
        try{
            setIsLoading(true)

           await LocationsAccessService.revokeUserLocationAccess({
                userId: user_id,
                locationId: managedLocationId,
            } )

            await fetchLocationsAccess()
        }catch (err){
            console.error("Error al revocar el accesso: ", err)
        } finally {
            setIsLoading(false)
        }
    }

    const fetchLocationsAccess = async () => {
            try{
                setIsLoading(true)
                const [data_access, data_users] = await Promise.all([
                    LocationsAccessService.fetchAllUserAccessSingleLocation({ locattionId: managedLocationId}),
                    UsersService.readUsers()
                    ])
                    const usersArray = data_users?.data || []
                    const userMap = new Map(usersArray.map((u) => [u.id, u]))
                    const descriptiveData: UserLocationAccessDescriptive[] = data_access.map((access) => {
                    const user = userMap.get(access.user_id)
                    return {
                        ...access,
                        user_name: user ? user.full_name || "Usuario sin nombre" : "Usuario no encontrado",
                        user_email: user ? user.email : "N/A"
                    }
                    })
                    setAccessList(descriptiveData)

            }catch(err){
                setError("No se pueden cargar locaciones:")
                console.error("Error cargando locaciones", err)
            } finally{
                setIsLoading(false)
            }
        }
        useEffect(() => {
        fetchLocationsAccess()
        }, [])
    const columns = getColumns({ onRevoke: handleRevokeAccess })

    if (isLoading) return <div className="text-center p-4 text-muted-foreground text-sm">Cargando accesos...</div>
    if (error) return <div className="text-center p-4 text-destructive bg-destructive/10 rounded-md text-sm">{error}</div>

    return (
        <div className="space-y-4">
        <div>
            <GiveAccessModal locationId={managedLocationId} onAccessGranted ={fetchLocationsAccess}/>
        </div>
        <div className="rounded-md border bg-card text-card-foreground shadow-sm p-4">
            <DataTable columns={columns} data={accessList} />
        </div>
        </div>
    )
}