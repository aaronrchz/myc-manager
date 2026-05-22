import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { 
  Package, 
  BadgeDollarSign, 
  Warehouse, 
  ChartNoAxesCombined,
  ArrowRight,
  Blocks
} from "lucide-react"
import useAuth from "@/hooks/useAuth"

export const Route = createFileRoute("/_layout/")({
  component: Dashboard,
  head: () => ({
    meta: [
      {
        title: "Welcome - MyC Manager",
      },
    ],
  }),
})

function Dashboard() {
  const { user: currentUser } = useAuth()
  const navigate = useNavigate()

  // Temp
  // TODO: generalize this with a hook
  const hasPerm = (perm: string) => currentUser?.is_superuser || currentUser?.permissions?.includes(perm)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Bienvenido, {currentUser?.full_name || currentUser?.email} 👋</h1>
        <p className="text-muted-foreground">
          Panel central de gestión.
        </p>
      </div>


      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">

         <ActionCard
            title="Consultar Productos"
            description="Consulta el catalogo de productos"
            icon={Package}
            onAction={() => navigate({ to: "/products" })}
          />

        {hasPerm("Administrar Catalogos") && (
          <ActionCard
            title="Inventario"
            description="Consulta existencias y ubicación de productos en tiempo real."
            icon={Blocks}
            onAction={() => navigate({ to: "/products/admin" })}
          />
        )}

        {/* Card: Consulta de Inventario - Casi siempre pública o nivel básico */}
        {hasPerm("Consultar inventario") && (
          <ActionCard
            title="Inventario"
            description="Consulta existencias y ubicación de productos en tiempo real."
            icon={Blocks}
            onAction={() => navigate({ to: "/items" })}
          />
        )}

        {/* Card: Consulta de Inventario - Casi siempre pública o nivel básico */}
        {hasPerm("Restock") && (
          <ActionCard
            title="Registrar entrada de inventario"
            description="Registrar de manera rapida entrada de inventarios"
            icon={Package}
            onAction={() => navigate({ to: "/restock" })}
          />
        )}

        {/* Card: Ventas */}
        {hasPerm("Ventas") && (
          <ActionCard
            title="Punto de Venta"
            description="Registrar nuevas ventas y gestionar tickets actuales."
            icon={BadgeDollarSign}
            color="bg-green-500"
            onAction={() => navigate({ to: "/sales" })}
          />
        )}

        {/* Card: Modificar Stock */}
        {hasPerm("Modificar inventario") && (
          <ActionCard
            title="Ajustes de Almacén"
            description="Corregir discrepancias o mover productos entre ubicaciones."
            icon={Warehouse}
            onAction={() => navigate({ to: "/modstock" })}
          />
        )}

        {/* Card: Reportes (Solo Admin o Gerencia) */}
        {hasPerm("Generar Reportes") && (
          <ActionCard
            title="Reportes y Análisis"
            description="Visualiza el rendimiento mensual y tendencias de stock."
            icon={ChartNoAxesCombined}
            onAction={() => navigate({ to: "/reports" })}
          />
        )}
        
        {/* Card: Reportes (Solo Admin o Gerencia) */}
        {hasPerm("Monitoreo") && (
          <ActionCard
            title="Monitoreo"
            description="Consulta el dashboard de ventas y estatus de inventarios"
            icon={ChartNoAxesCombined}
            onAction={() => navigate({ to: "/dashboard" })}
          />
        )}

         {/* Card: Admin, solo superuser */}
        {currentUser?.is_superuser && (
          <ActionCard
            title="Admin"
            description="Añade o modifica usuarios y catalogos"
            icon={ChartNoAxesCombined}
            onAction={() => navigate({ to: "/admin" })}
          />
        )}

      </div>
    </div>
  )
}

// Sub-componente para las tarjetas (puedes moverlo a su propio archivo luego)
function ActionCard({ title, description, icon: Icon, onAction, color = "bg-primary" }: any) {
  return (
    <div 
      onClick={onAction}
      className="group relative flex flex-col justify-between overflow-hidden rounded-xl border bg-card p-6 hover:shadow-md transition-all cursor-pointer"
    >
      <div className="flex items-center gap-4">
        <div className={`rounded-lg p-2 text-white ${color}`}>
          <Icon size={24} />
        </div>
        <h3 className="font-semibold text-lg">{title}</h3>
      </div>
      <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
        {description}
      </p>
      <div className="mt-6 flex items-center text-sm font-medium text-primary">
        Ir al módulo
        <ArrowRight size={16} className="ml-2 transition-transform group-hover:translate-x-1" />
      </div>
    </div>
  )
}
