import { createFileRoute, redirect } from "@tanstack/react-router"
import UserLocationAccessTable from "@/components/Admin/UserLocationAccessTable"
import { Warehouse } from "lucide-react"
import { useState, useEffect } from "react"
import { LocationPublic, LocationsService } from "@/client"

export const Route = createFileRoute("/_layout/admin/locations/$locationId/users")({
  component: LocationUserAdmin,
  beforeLoad: async ({context, location})  => {
      const user  = context.auth.user

       if (!user){
      throw redirect({
        to:"/login",
        search: { redirect: location.href},
      })
    }
    
      if (!user.is_superuser) {
        throw redirect({
          to: "/",
        })
      }
    },
    head: () => ({
    meta: [
      {
        title: "Location Access - FastAPI Template",
      },
    ],
  }),
})

function LocationUserAdmin() {
  const { locationId } = Route.useParams()
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [locationPublicData, setLocationPublicData] = useState<LocationPublic | null>(null)


  const retriveLocationPublicData = async() => {
    try{
      setIsLoading(true)
      const data = await LocationsService.readPublicLocation({id: locationId})

      setLocationPublicData(data)
    }catch (err){
      console.error("Error while trying to fetch location data: ", err)
      setError("No se pudo obtener la infromacion de la locacion")
    }finally{
      setIsLoading(false)
    }
  }
  useEffect(() => {
      retriveLocationPublicData()
    }, [])

  if (isLoading) {
    return <div className="text-center p-4 text-slate-500">Cargando localizaciones...</div>
  }

  if (error) {
    return <div className="text-center p-4 text-red-500 bg-red-50 rounded-md">{error}</div>
  }
  return (
    <div className="p-6">
      <div className="flex items-center gap-2 pb-4">
      <Warehouse className="h-6 w-6 text-primary" /> {/* El icono */}
      <h1 className="text-2xl font-bold">
        {locationPublicData?.name || "Sin Nombre"}
      </h1>
    </div>
      <p className="text-muted-foreground">Ubicada en: {locationPublicData?.addr || "El vacio" }</p>
      <p className="text-muted-foreground">Locación ID: {locationId}</p>
      <h2 className="text-2xl font-bold py-4 ">Asignar / Revocar Usuarios: </h2>
      <UserLocationAccessTable managedLocationId={locationId}/>
    </div>
  )
}