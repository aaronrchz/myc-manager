import { BadgeDollarSign,
         Blocks,
         ChartNoAxesCombined,
         ClipboardPlus,
         Home,
         Package,
         Users,
         Warehouse,
         PackageSearch,
        PackagePlus} from "lucide-react"

import { SidebarAppearance } from "@/components/Common/Appearance"
import { Logo } from "@/components/Common/Logo"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar"
import useAuth from "@/hooks/useAuth"
import { type Item, Main } from "./Main"
import { User } from "./User"

const baseItems: Item[] = [
  { icon: Home, title: "Landing", path: "/" },
  { 
    icon: PackageSearch, 
    title: "Consultar Productos", 
    path: "/products/",
  },
  {
    icon: PackagePlus,
    title: "Administrar Catalogo de productos",
    path: "/products/admin",
    permission:"Administrar Catalogos"
  },
  { 
    icon: Blocks,
    title: "Consulta Inventario", 
    path: "/inventory/", 
    permission: "Consultar inventario" 
  },
  { 
    icon: ChartNoAxesCombined ,
    title: "Dashboard", 
    path: "/dashboard", 
    permission: "Monitoreo",
  },
  { 
    icon: Warehouse,
    title: "Modificar Inventario", 
    path: "/modstock", 
    permission: "Modificar inventario" 
  },
  { 
    icon: Package, 
    title: "Añadir Stock", 
    path: "/restock",
    permission: "Restock",
  },
  { 
    icon: BadgeDollarSign,
    title: "Ventas", 
    path: "/sales/",
    permission: "Ventas"
  },
  { 
    icon: ClipboardPlus, 
    title: "Reportes", 
    path: "/reports",
    permission: "Generar Reportes"
  },
  
]

export function AppSidebar() {
  const { user: currentUser } = useAuth()

  const AllAvailibleItems = currentUser?.is_superuser
    ? [...baseItems, { icon: Users, title: "Admin", path: "/admin/" }]
    : baseItems
  
    const finalItems = AllAvailibleItems.filter((item) => {
      if (currentUser?.is_superuser) return true

      if(!item.permission) return true

      return currentUser?.permissions?.includes(item.permission)
    })


  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-4 py-6 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:items-center">
        <Logo variant="responsive" />
      </SidebarHeader>
      <SidebarContent>
        <Main items={finalItems} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarAppearance />
        <User user={currentUser} />
      </SidebarFooter>
    </Sidebar>
  )
}

export default AppSidebar
