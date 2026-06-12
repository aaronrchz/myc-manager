import { useState, useEffect } from "react"
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Store, ShieldCheck } from "lucide-react" // Iconos descriptivos
import { LocationsService, Location } from "@/client"
import POSForm from "./POSForm" // El formulario del carrito que haremos después

export default function POSPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const checkContext = async () => {
      try {
        setIsLoading(true)
        const allowedLocations = await LocationsService.readAccsesibleLocations()
        setLocations(allowedLocations)

        // CASO A: Si solo tiene una locación, la asignamos directo
        if (allowedLocations.length === 1) {
          setSelectedLocation(allowedLocations[0])
        }
      } catch (err) {
        console.error("Error validando locaciones autorizadas:", err)
      } finally {
        setIsLoading(false)
      }
    }

    checkContext()
  }, [])

  if (isLoading) {
    return <div className="text-center p-8 text-muted-foreground">Estableciendo entorno seguro...</div>
  }

  // CASO B: Si no hay locación seleccionada (porque tiene varias opciones), renderizamos las Cards
  if (!selectedLocation) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto pt-8">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">Estación del Punto de Venta</h2>
          <p className="text-muted-foreground text-sm">
            Detectamos múltiples zonas asignadas a tu cuenta. Selecciona en cuál estás operando físicamente hoy.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
          {locations.map((loc) => (
            <Card 
              key={loc.id} 
              className="cursor-pointer bg-slate-900/40 border-slate-800 hover:border-emerald-500/50 hover:bg-slate-900/80 transition-all group"
              onClick={() => setSelectedLocation(loc)}
            >
              <CardHeader className="flex flex-row items-center space-x-4 space-y-0">
                <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 group-hover:border-emerald-500/30 group-hover:text-emerald-400 text-muted-foreground transition-colors">
                  <Store className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <CardTitle className="text-lg">{loc.name}</CardTitle>
                  <CardDescription className="text-xs font-mono text-slate-500">
                    ID: {loc.id?.toString().substring(0, 8)}...
                  </CardDescription>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  // CASO FINAL: Si ya hay locación (fijada automática o por clic), abrimos el POS real
  return (
    <div className="space-y-4">
      {/* Banner superior informativo de contexto bloqueado */}
      <div className="flex items-center justify-between p-3 bg-emerald-950/20 border border-emerald-900/40 rounded-lg text-emerald-400 text-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4" />
          <span>Entorno transaccional activo para: <strong>{selectedLocation.name}</strong></span>
        </div>
        {/* Si tiene más de una, le damos chance de "Cerrar caja" y cambiar de sucursal */}
        {locations.length > 1 && (
          <button 
            onClick={() => setSelectedLocation(null)}
            className="underline hover:text-emerald-300 transition-colors"
          >
            Cambiar de locación
          </button>
        )}
      </div>

      {/* Renderizamos el Punto de venta interactivo pasándole la locación blindada */}
      <POSForm location={selectedLocation} />
    </div>
  )
}