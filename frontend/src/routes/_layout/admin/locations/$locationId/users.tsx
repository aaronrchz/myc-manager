import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/_layout/admin/locations/$locationId/users")({
  component: LocationUsersPlaceholder,
})

function LocationUsersPlaceholder() {
  const { locationId } = Route.useParams()
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Asignar / Revocar Usuarios</h1>
      <p className="text-muted-foreground">Locación ID: {locationId}</p>
    </div>
  )
}