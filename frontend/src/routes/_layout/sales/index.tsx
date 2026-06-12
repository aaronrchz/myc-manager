import { createFileRoute, redirect } from "@tanstack/react-router"
import POSPage from "@/components/Common/POSPage"

export const Route = createFileRoute("/_layout/sales/")({
  component: SalesIndex,
  beforeLoad: async ({ context, location}) => {
    const user = context.auth.user
    const isLoading = context.auth.isLoading

    if(isLoading) return

    if (!user){
      throw redirect({
        to:"/login",
        search: { redirect: location.href},
      })
    }
    const canAccess = user.is_superuser || user.permissions?.includes("Ventas")
    
    if(!canAccess){
      throw redirect ({
        to: "/"
      })
    }
  },
})

/*function SalesIndex () {


  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [myLocations, setMyLocations] = useState<Location[]>([])

  const getAccesibleLocations = async() => {
    try{
      setIsLoading(true)
      const locations = await LocationsService.readAccsesibleLocations()
      
      setMyLocations(locations)
    }catch (err){
      setError("Error while fetching current user accesible locations")
      console.error("Error While fetching current user accesible locations: ", err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
      getAccesibleLocations()
    }, [])
  
  if (isLoading) {
    return <div className="text-center p-4 text-slate-500">Cargando localizaciones...</div>
  }

  if (error) {
    return <div className="text-center p-4 text-red-500 bg-red-50 rounded-md">{error}</div>
  }

  return(
    <div>
      <div className="p-4">
        <h1 className="text-2xl font-bold">Módulo de Ventas</h1>
        <p>Work in progress...</p>
      </div>
      <div className="p-4">
        { myLocations.map((item, index) =>  (
          <p key={index} className="text-sm text-muted-foreground"> 
          {item.name}: {item.addr}
          </p>
        ))
      }
      </div>
    </div>
  )

}*/

function SalesIndex () {
  return(
    <div>
      <POSPage/>
    </div>
  )
}