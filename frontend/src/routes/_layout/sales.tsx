import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/_layout/sales")({
  component: () => ( // TODO: CREATE COMPONENT
    <div className="p-4">
      <h1 className="text-2xl font-bold">Módulo de Ventas</h1>
      <p>Esta es una ruta placeholder.</p>
    </div>
  ),
  beforeLoad:({context, location}) => {
    const user = context.auth.user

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