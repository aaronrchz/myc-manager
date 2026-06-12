import { useState, useEffect } from "react"
import { Trash2, Plus, Minus, ShoppingCart, CreditCard } from "lucide-react"
import { Button } from "@/components/ui/button"
// import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {ProductSearchSelect} from "./ProductCombo" // Reutilizamos tu combobox interactivo
import { 
  ProductsService, 
  SalesService, 
  Location, 
  ProductSaleInput, 
  POSSaleCreate, 
  PaymentType 
} from "@/client"

interface POSFormProps {
  location: Location
}

interface CartItem {
  product_id: string
  name: string
  sku: string
  quantity: number
  unit_price: number // Viene del catálogo base
}

export default function POSForm({ location }: POSFormProps) {
  const [productsCatalog, setProductsCatalog] = useState<{ sku: string; name: string; barcode: string; price: number }[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [selectedProductId, setSelectedProductId] = useState<string>("")
  const [paymentType, setPaymentType] = useState<PaymentType>("Efectivo" as PaymentType)
  
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  // 1. Cargar el catálogo completo de productos al iniciar para el buscador masivo
  useEffect(() => {
    const loadProducts = async () => {
      try {
        const data = await ProductsService.readPublicProductList({ limit: 500 })
        const mapped = data
          .filter(p => p.sku !== undefined)
          .map(p => ({
            sku: p.sku as string,
            barcode: p.barcode || "S/S",
            name: `${p.sku || "S/S"} - ${p.name}`,
            price: Number(p.unit_price || 0) // Asume que tienes un campo price o aproximado en tu modelo Product
          }))
        setProductsCatalog(mapped)
      } catch (err) {
        console.error("Error cargando productos en el POS:", err)
      }
    }
    loadProducts()
  }, [])

  // 2. Manejador cuando el usuario selecciona un producto en el buscador interactivo
  const handleAddProduct = (productSKU: string) => {
    if (!productSKU) return

    const productInfo = productsCatalog.find(p => p.sku === productSKU)
    if (!productInfo) return

    setCart(prevCart => {
      const existingIndex = prevCart.findIndex(item => item.product_id === productSKU)
      
      if (existingIndex > -1) {
        // Si ya está en el carrito, le sumamos 1 pieza
        const newCart = [...prevCart]
        newCart[existingIndex].quantity += 1
        return newCart
      } else {
        // Si es nuevo, lo agregamos al arreglo
        return [
          ...prevCart,
          {
            product_id: productInfo.sku,
            name: productInfo.name,
            sku: productInfo.sku,
            quantity: 1,
            unit_price: productInfo.price
          }
        ]
      }
    })

    // Limpiamos el buscador para la siguiente lectura
    setSelectedProductId("")
  }

  // 3. Funciones auxiliares para controlar el carrito
  const updateQuantity = (productId: string, amount: number) => {
    setCart(prevCart => 
      prevCart.map(item => {
        if (item.product_id === productId) {
          const newQty = item.quantity + amount
          return { ...item, quantity: newQty < 1 ? 1 : newQty }
        }
        return item
      })
    )
  }

  const removeFromCart = (productId: string) => {
    setCart(prevCart => prevCart.filter(item => item.product_id !== productId))
  }

  // 4. Cálculos financieros en caliente basados en el estado actual del carrito
  const subtotal = cart.reduce((acc, item) => acc + (item.unit_price * item.quantity), 0)
  const iva = subtotal * 0.16
  const total = subtotal + iva

  // 5. Envío de la transacción al backend maestro
  const handleCheckout = async () => {
  if (cart.length === 0) return

  try {
    setIsSubmitting(true)
    setMessage(null)

    // 1. Mapeamos directamente usando el SKU público, tal como lo pide el nuevo Backend
    const itemsPayload: ProductSaleInput[] = cart.map(item => ({
      sku: item.sku,           // <-- CORRECCIÓN: Ahora pasamos 'sku' directamente
      quantity: item.quantity,
      unit_price: item.unit_price
    }))

    // 2. Construimos el objeto maestro de la venta
    const salePayload: POSSaleCreate = {
      location_id: location.id as string,
      payment_type: paymentType,
      items: itemsPayload
    }

    // 3. Enviamos la petición al servicio de ventas
    const response = await SalesService.createPosSale({ requestBody: salePayload })

    setMessage({ type: "success", text: "¡Venta procesada con éxito! El inventario ha sido descontado." })
  
    // 4. ABRIR EL TICKET: Si el backend nos regresa el ID de la venta, mandamos a imprimir
    if (response && response.id) {
        // Construimos la ruta apuntando a la carpeta de estáticos de tu backend
        // Ajusta la URL base (http://localhost:8000 o tu variable de entorno) según tu configuración
        const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:8000"
        const ticketUrl = `${backendUrl}/static/tickets/ticket_${response.id}.pdf`
        
        setTimeout(()=>{
            // Abre el PDF en una pestaña nueva limpia lista para mandar a la ticketera/impresora
            window.open(ticketUrl, "_blank")
        }, 2000)
        
    }
    setCart([]) // Vaciamos el carrito tras el cobro exitoso
  } catch (err: any) {
    console.error("Error al procesar venta en el POS:", err)
    setMessage({ 
      type: "error", 
      text: err.body?.detail || "Ocurrió un error inesperado al procesar la transacción." 
    })
  } finally {
    setIsSubmitting(false)
  }
}

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      
      {/* COLUMNA IZQUIERDA: Búsqueda y selección de artículos (7 slots de ancho) */}
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-slate-900/40 p-6 rounded-lg border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
            <ShoppingCart className="h-4 w-4 text-emerald-400" />
            <span>Agregar Artículos al Ticket</span>
          </div>
          
          <div className="space-y-1">
            <Label>Buscar por SKU o Nombre Técnico</Label>
            {/* Inyectamos nuestro combo buscador */}
            <ProductSearchSelect 
              products={productsCatalog}
              value={selectedProductId}
              onChange={(id) => {
                setSelectedProductId(id)
                handleAddProduct(id) // Agrega en automático al seleccionar
              }}
            />
          </div>
        </div>

        {/* Notificaciones del sistema */}
        {message && (
          <div className={`p-4 rounded-lg text-sm font-medium ${
            message.type === "success" 
              ? "bg-emerald-950/30 text-emerald-400 border border-emerald-800" 
              : "bg-destructive/10 text-destructive border border-destructive/20"
          }`}>
            {message.text}
          </div>
        )}
      </div>

      {/* COLUMNA DERECHA: El Carrito y Caja de cobro (5 slots de ancho) */}
      <div className="lg:col-span-5 bg-slate-900/40 border border-slate-800 rounded-lg overflow-hidden flex flex-col h-[calc(100vh-220px)] max-h-[650px]">
        
        {/* Cabecera de la orden */}
        <div className="p-4 bg-slate-900 border-b border-slate-800 flex justify-between items-center">
          <span className="font-bold text-sm text-slate-300">Resumen del Ticket</span>
          <span className="text-xs bg-slate-800 px-2 py-1 rounded text-muted-foreground font-mono">
            {cart.length} {cart.length === 1 ? "Articulo" : "Articulos"}
          </span>
        </div>

        {/* Cuerpo: Lista de artículos en el carrito (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[200px]">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-sm space-y-2 pt-12">
              <ShoppingCart className="h-8 w-8 opacity-20" />
              <span>El carrito está vacío.</span>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.product_id} className="flex items-center justify-between p-3 bg-slate-950/50 rounded-md border border-slate-850 gap-4">
                <div className="space-y-1 min-w-0 flex-1">
                  <h4 className="text-sm font-medium truncate text-slate-200">{item.name}</h4>
                  <p className="text-xs text-muted-foreground font-mono">${item.unit_price.toFixed(2)} c/u</p>
                </div>
                
                {/* Controladores de cantidad */}
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="outline" size="sm" className="h-7 w-7 p-0 border-slate-800" onClick={() => updateQuantity(item.product_id, -1)}>
                    <Minus className="h-3 w-3" />
                  </Button>
                  <span className="text-sm font-mono font-bold w-8 text-center text-slate-300">{item.quantity}</span>
                  <Button variant="outline" size="sm" className="h-7 w-7 p-0 border-slate-800" onClick={() => updateQuantity(item.product_id, 1)}>
                    <Plus className="h-3 w-3" />
                  </Button>
                  
                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10 ml-2" onClick={() => removeFromCart(item.product_id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pie: Métodos de Pago y Desglose Financiero */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 space-y-4">
          
          {/* Selector de tipo de pago */}
          <div className="space-y-1.5">
            <Label htmlFor="payment_type" className="text-xs text-muted-foreground flex items-center gap-1">
              <CreditCard className="h-3 w-3" /> Método de Pago
            </Label>
            <select
              id="payment_type"
              value={paymentType}
              onChange={(e) => setPaymentType(e.target.value as PaymentType)}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring dark:bg-background"
            >
              <option value="Efectivo" className="dark:bg-slate-900">Efectivo</option>
              <option value="Tarjeta" className="dark:bg-slate-900">Tarjeta de Débito / Crédito</option>
              <option value="Transferencia" className="dark:bg-slate-900">Transferencia Electrónica</option>
            </select>
          </div>

          {/* Bloque de Totales */}
          <div className="space-y-1.5 border-t border-slate-800/60 pt-3 text-sm font-mono text-slate-400">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>IVA (16%):</span>
              <span>${iva.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-emerald-400 pt-1 border-t border-dashed border-slate-800">
              <span>TOTAL M.N.</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </div>

          {/* Botón de Cobro definitivo */}
          <Button 
            onClick={handleCheckout} 
            disabled={cart.length === 0 || isSubmitting} 
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-11"
          >
            {isSubmitting ? "Procesando Transacción..." : "Cobrar e Imprimir Ticket"}
          </Button>
        </div>

      </div>
    </div>
  )
}