import { createFileRoute, redirect } from "@tanstack/react-router"
import InventoryModifyPage from "@/components/Admin/InventoryModifyPage"

export const Route = createFileRoute("/_layout/modstock")({
  component: InventoryTable ,
   beforeLoad:({context, location}) => {
    const user = context.auth.user

    if (!user){
      throw redirect({
        to:"/login",
        search: { redirect: location.href},
      })
    }
    const canAccess = user.is_superuser || user.permissions?.includes("Generar Reportes")
    
    if(!canAccess){
      throw redirect ({
        to: "/"
      })
    }
  },
})

function InventoryTable () {
    return(
    <div className="p-4">
      <InventoryModifyPage/>
    </div>
    )
}