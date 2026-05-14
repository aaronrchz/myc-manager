import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/_layout/dashboard")({
  component: () => (
    <div className="p-4">
      <h1 className="text-2xl font-bold">Módulo de Dashboard</h1>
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
      const canAccess = user.is_superuser || user.permissions?.includes("Monitoreo")
      
      if(!canAccess){
        throw redirect ({
          to: "/"
        })
      }
    },
})