import { createFileRoute, redirect } from "@tanstack/react-router"
import AddStockForm from "@/components/Common/AddStockForm"

export const Route = createFileRoute("/_layout/restock")({
  component: RestockComponent,
   beforeLoad:({context, location}) => {
    const user = context.auth.user

    if (!user){
      throw redirect({
        to:"/login",
        search: { redirect: location.href},
      })
    }
    const canAccess = user.is_superuser || user.permissions?.includes("Restock")
    
    if(!canAccess){
      throw redirect ({
        to: "/"
      })
    }
  },
})

function RestockComponent (){
  return(
    <div className="p-4">
      <AddStockForm/>
    </div>
  )
}