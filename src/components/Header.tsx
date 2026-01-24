import { Search, Bell, User as UserIcon, LogOut } from 'lucide-react'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useUserStore } from '@/stores/userStore'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export function Header() {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const { currentUser, users, switchUser } = useUserStore()

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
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
            placeholder="Search invoice or customer..."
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
            <span className="sr-only">Search</span>
          </Button>
        </form>
      </div>

      <div className="flex items-center gap-2">
        <Button size="icon" variant="ghost">
          <Bell className="h-5 w-5" />
          <span className="sr-only">Notifications</span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 px-2">
              <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center overflow-hidden">
                {currentUser?.avatar ? (
                  <img src={currentUser.avatar} alt={currentUser.name} />
                ) : (
                  <UserIcon className="h-5 w-5" />
                )}
              </div>
              <div className="hidden md:flex flex-col items-start text-xs">
                <span className="font-medium">{currentUser?.name}</span>
                <span className="text-muted-foreground">
                  {currentUser?.role}
                </span>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="font-normal text-xs text-muted-foreground">
              Switch User (Dev Mode)
            </DropdownMenuLabel>
            {users.map((u) => (
              <DropdownMenuItem
                key={u.id}
                onClick={() => switchUser(u.id)}
                className={currentUser?.id === u.id ? 'bg-muted' : ''}
              >
                {u.name} - {u.role}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive">
              <LogOut className="mr-2 h-4 w-4" /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
