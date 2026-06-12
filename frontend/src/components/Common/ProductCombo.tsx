import * as React from "react"
import { Check, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

export function ProductSearchSelect({ 
  products, 
  value, 
  onChange 
}: { 
  products: { sku: string; name: string }[]; 
  value: string; 
  onChange: (val: string) => void 
}) {
  const [open, setOpen] = React.useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between bg-transparent border-input text-left"
        >
          {value
            ? products.find((p) => p.sku === value)?.name
            : "Buscar producto por SKU o nombre..."}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[500px] p-0 dark:bg-slate-950 border-slate-850">
        <Command>
          <CommandInput placeholder="Escribe el SKU o nombre..." />
          <CommandList>
            <CommandEmpty>No se encontraron productos.</CommandEmpty>
            <CommandGroup>
              {products.map((product) => {
                // CORRECCIÓN: Creamos una cadena única combinada para que busque por ambos campos
                const searchCriteria = `${product.sku} ${product.name}`.toLowerCase()

                return (
                  <CommandItem
                    key={product.sku}
                    value={searchCriteria} // El buscador ahora filtrará si escriben el SKU o el Nombre
                    onSelect={() => {
                      // Seguimos exponiendo el SKU hacia el formulario padre
                      onChange(product.sku)
                      setOpen(false)
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4 shrink-0",
                        value === product.sku ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <div className="flex flex-col">
                      <span className="font-medium text-slate-200">{product.name}</span>
                      <span className="text-xs font-mono text-muted-foreground">{product.sku}</span>
                    </div>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}