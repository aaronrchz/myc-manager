import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/_layout/products/admin")({
  component: () => (
    <div className="p-4">
      <h1 className="text-2xl font-bold">Módulo de administracion de productos</h1>
      <p>Esta es una ruta placeholder.</p>
    </div>
  ),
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
    const canAccess = user.is_superuser || user.permissions?.includes("Ventas")
    
    if(!canAccess){
      throw redirect ({
        to: "/"
      })
    }
  },
})