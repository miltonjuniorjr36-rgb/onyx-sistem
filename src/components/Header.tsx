import { Search, Bell, User, Plus } from 'lucide-react'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'

export function Header() {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    // Implementation of global search could go here
    // For now, it just navigates to the list with a query param mock
    console.log('Searching for:', searchQuery)
  }

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background px-4 shadow-sm">
      <SidebarTrigger />

      <div className="flex flex-1 items-center justify-center">
        <form
          onSubmit={handleSearch}
          className="flex w-full max-w-lg items-center gap-0"
        >
          <Input
            placeholder="Pesquisar fatura ou cliente..."
            className="rounded-l-full rounded-r-none border-r-0 focus-visible:ring-0 focus-visible:ring-offset-0"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <Button
            type="submit"
            variant="secondary"
            className="rounded-l-none rounded-r-full border border-l-0 px-4 hover:bg-muted"
          >
            <Search className="h-4 w-4 text-muted-foreground" />
            <span className="sr-only">Pesquisar</span>
          </Button>
        </form>
      </div>

      <div className="flex items-center gap-2">
        <Link to="/orders-amount/new">
          <Button
            size="icon"
            variant="ghost"
            className="text-primary hover:text-primary hover:bg-red-50"
            title="Novo Pedido"
          >
            <Plus className="h-6 w-6" />
          </Button>
        </Link>
        <Button size="icon" variant="ghost">
          <Bell className="h-5 w-5" />
          <span className="sr-only">Notificações</span>
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="rounded-full bg-secondary"
        >
          <User className="h-5 w-5" />
          <span className="sr-only">Perfil</span>
        </Button>
      </div>
    </header>
  )
}
