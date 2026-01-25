import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { authService } from '@/services/authService'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Plus, Edit, Power, PowerOff, Loader2 } from 'lucide-react'
import { Role, Profile } from '@/types'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '@/contexts/LanguageContext'
import { supabase } from '@/lib/supabase/client'

export default function UserManagement() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const { t } = useLanguage()

  const [users, setUsers] = useState<Profile[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isOpen, setIsOpen] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [editingUser, setEditingUser] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'Staff' as Role,
    password: '',
    status: 'active',
  })

  // Fetch users
  const fetchUsers = async () => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at')
      if (error) throw error
      setUsers(data as any)
    } catch (error) {
      console.error(error)
      toast.error('Failed to load users')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  if (profile?.role !== 'Admin') {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
        <h2 className="text-2xl font-bold">{t('users.access_denied')}</h2>
        <Button onClick={() => navigate('/')}>{t('common.back')}</Button>
      </div>
    )
  }

  const handleOpen = (userId?: string) => {
    if (userId) {
      const user = users.find((u) => u.id === userId)
      if (user) {
        setEditingUser(userId)
        setFormData({
          name: user.full_name,
          email: user.email,
          role: user.role,
          password: '', // Blank implies no change
          status: user.status,
        })
      }
    } else {
      setEditingUser(null)
      setFormData({
        name: '',
        email: '',
        role: 'Staff',
        password: '',
        status: 'active',
      })
    }
    setIsOpen(true)
  }

  const handleSave = async () => {
    if (!formData.name || !formData.email) {
      toast.error(t('validation.required'))
      return
    }

    if (!editingUser && !formData.password) {
      toast.error('Password is required for new users')
      return
    }

    setIsProcessing(true)
    try {
      if (editingUser) {
        await authService.manageUser('update', formData, editingUser)
        toast.success(t('common.save'))
      } else {
        await authService.manageUser('create', formData)
        toast.success(t('common.save'))
      }
      setIsOpen(false)
      fetchUsers()
    } catch (error: any) {
      console.error(error)
      toast.error(error.message || 'Failed to save user')
    } finally {
      setIsProcessing(false)
    }
  }

  const toggleStatus = async (user: Profile) => {
    if (
      confirm(
        `Are you sure you want to ${user.status === 'active' ? 'disable' : 'activate'} this user?`,
      )
    ) {
      try {
        const newStatus = user.status === 'active' ? 'disabled' : 'active'
        await authService.manageUser(
          'toggle_status',
          { status: newStatus },
          user.id,
        )
        toast.success('Status updated')
        fetchUsers()
      } catch (error) {
        toast.error('Failed to update status')
      }
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t('users.title')}
          </h1>
          <p className="text-muted-foreground">{t('users.subtitle')}</p>
        </div>
        <Button onClick={() => handleOpen()} className="gap-2">
          <Plus className="h-4 w-4" /> {t('users.new_user')}
        </Button>
      </div>

      <div className="border rounded-lg bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('users.user')}</TableHead>
              <TableHead>{t('users.email')}</TableHead>
              <TableHead>{t('users.role')}</TableHead>
              <TableHead>{t('common.status')}</TableHead>
              <TableHead className="text-right">
                {t('common.actions')}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center h-24">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                      {user.full_name?.charAt(0) || 'U'}
                    </div>
                    {user.full_name}
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{user.role}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={
                        user.status === 'active'
                          ? 'bg-green-500'
                          : 'bg-gray-400'
                      }
                    >
                      {user.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleOpen(user.id)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    {user.id !== profile?.id && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className={
                          user.status === 'active'
                            ? 'text-destructive'
                            : 'text-green-600'
                        }
                        onClick={() => toggleStatus(user)}
                        title={
                          user.status === 'active' ? 'Disable' : 'Activate'
                        }
                      >
                        {user.status === 'active' ? (
                          <PowerOff className="h-4 w-4" />
                        ) : (
                          <Power className="h-4 w-4" />
                        )}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingUser ? t('users.edit_user') : t('users.new_user')}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>{t('users.user')}</Label>
              <Input
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>{t('users.email')}</Label>
              <Input
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>{t('users.role')}</Label>
              <Select
                value={formData.role}
                onValueChange={(v) =>
                  setFormData({ ...formData, role: v as Role })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Admin">Admin</SelectItem>
                  <SelectItem value="Manager">Manager</SelectItem>
                  <SelectItem value="Finance">Finance</SelectItem>
                  <SelectItem value="Staff">Staff</SelectItem>
                  <SelectItem value="Products Only">Products Only</SelectItem>
                  <SelectItem value="Viewer">Viewer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('users.password')}</Label>
              <Input
                type="password"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                placeholder={
                  editingUser
                    ? 'Leave blank to keep unchanged'
                    : 'Required for new user'
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsOpen(false)}
              disabled={isProcessing}
            >
              {t('common.cancel')}
            </Button>
            <Button onClick={handleSave} disabled={isProcessing}>
              {isProcessing && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {t('users.save_user')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
