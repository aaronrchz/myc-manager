import { createFileRoute, redirect } from "@tanstack/react-router"
import ProductsPublicTable from "@/components/Common/PublicProductsTable"

export const Route = createFileRoute("/_layout/products/")({
  component: ProductsPublic,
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
  },
})

function ProductsPublic(){
    return(
        <div className="p-4">
        <h2 className="text-2xl font-bold tracking-tight">Catálogo de productos</h2>
        <p className="text-sm text-muted-foreground">
          Todos los productos existentes en el catálogo
        </p>
      <ProductsPublicTable/>
    </div>
    )
}