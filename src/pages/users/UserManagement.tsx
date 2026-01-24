import { useState } from 'react'
import { useUserStore } from '@/stores/userStore'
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
import { Plus, Edit, Power, PowerOff } from 'lucide-react'
import { Role } from '@/types'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '@/contexts/LanguageContext'

export default function UserManagement() {
  const { users, currentUser, addUser, updateUser, toggleUserStatus } =
    useUserStore()
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [isOpen, setIsOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'Staff' as Role,
    password: '',
  })

  // Security Check
  if (currentUser?.role !== 'Admin') {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
        <h2 className="text-2xl font-bold">{t('users.access_denied')}</h2>
        <p className="text-muted-foreground">{t('users.access_denied_msg')}</p>
        <Button onClick={() => navigate('/orders-amount')}>
          {t('common.back')}
        </Button>
      </div>
    )
  }

  const handleOpen = (userId?: string) => {
    if (userId) {
      const user = users.find((u) => u.id === userId)
      if (user) {
        setEditingUser(userId)
        setFormData({
          name: user.name,
          email: user.email,
          role: user.role,
          password: '', // Blank implies no change
        })
      }
    } else {
      setEditingUser(null)
      setFormData({ name: '', email: '', role: 'Staff', password: '' })
    }
    setIsOpen(true)
  }

  const handleSave = () => {
    if (!formData.name || !formData.email) {
      toast.error(t('validation.required'))
      return
    }

    if (editingUser) {
      const updates: any = {
        name: formData.name,
        email: formData.email,
        role: formData.role,
      }
      if (formData.password) {
        updates.password = formData.password
      }

      updateUser(editingUser, updates)
      toast.success(t('common.save'))
    } else {
      addUser({
        name: formData.name,
        email: formData.email,
        role: formData.role,
        active: true,
        password: formData.password || '123456',
        avatar: `https://img.usecurling.com/ppl/thumbnail?gender=male&seed=${Math.floor(Math.random() * 100)}`,
      })
      toast.success(t('common.save'))
    }
    setIsOpen(false)
  }

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'Admin':
        return t('users.roles.admin')
      case 'Manager':
        return t('users.roles.manager')
      case 'Staff':
        return t('users.roles.staff')
      case 'Products Only':
        return t('users.roles.products_only')
      default:
        return role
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
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium flex items-center gap-3">
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="h-8 w-8 rounded-full"
                  />
                  {user.name}
                </TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  <Badge variant="outline">{getRoleLabel(user.role)}</Badge>
                </TableCell>
                <TableCell>
                  <Badge
                    className={user.active ? 'bg-green-500' : 'bg-gray-400'}
                  >
                    {user.active ? t('status.active') : t('status.inactive')}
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
                  {user.id !== currentUser.id && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className={
                        user.active ? 'text-destructive' : 'text-green-600'
                      }
                      onClick={() => toggleUserStatus(user.id)}
                      title={user.active ? 'Deactivate' : 'Activate'}
                    >
                      {user.active ? (
                        <PowerOff className="h-4 w-4" />
                      ) : (
                        <Power className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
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
                  <SelectItem value="Admin">
                    {t('users.roles.admin')}
                  </SelectItem>
                  <SelectItem value="Manager">
                    {t('users.roles.manager')}
                  </SelectItem>
                  <SelectItem value="Staff">
                    {t('users.roles.staff')}
                  </SelectItem>
                  <SelectItem value="Products Only">
                    {t('users.roles.products_only')}
                  </SelectItem>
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
                    : t('users.default_pass')
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={handleSave}>{t('users.save_user')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
