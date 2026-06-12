import { createFileRoute, redirect } from "@tanstack/react-router"
import ProductsTableAdmin from "@/components/Admin/ProductsTableAdmin"

export const Route = createFileRoute("/_layout/products/admin")({
  component: ProductsAdmin,
  beforeLoad:async ({ context, location}) => {
    const user = context.auth.user
    const isLoading = context.auth.isLoading

    if(isLoading) return

    if (!user){
      throw redirect({
        to:"/login",
        search: { redirect: location.href},
      })
    }
    const canAccess = user.is_superuser || user.permissions?.includes("Administrar Catalogos")
    
    if(!canAccess){
      throw redirect ({
        to: "/"
      })
    }
  },
})

function ProductsAdmin(){
    return(
    <div className="p-4">
      <ProductsTableAdmin/>
    </div>
    )
}