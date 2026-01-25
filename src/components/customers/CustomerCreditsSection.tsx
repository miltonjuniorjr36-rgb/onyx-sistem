import { useState } from 'react'
import { Customer, CustomerCredit } from '@/types'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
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
  DialogTrigger,
} from '@/components/ui/dialog'
import { Plus, Trash2, Calendar, Edit, Paperclip } from 'lucide-react'
import { useCustomerStore } from '@/stores/customerStore'
import { useUserStore } from '@/stores/userStore'
import { useLanguage } from '@/contexts/LanguageContext'
import { toast } from 'sonner'
import { CustomerCreditForm } from './CustomerCreditForm'

interface CustomerCreditsSectionProps {
  customer: Customer
  credits: CustomerCredit[]
}

export function CustomerCreditsSection({
  customer,
  credits,
}: CustomerCreditsSectionProps) {
  const { deleteCredit } = useCustomerStore()
  const { currentUser } = useUserStore()
  const { t } = useLanguage()
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [editingCredit, setEditingCredit] = useState<CustomerCredit | null>(
    null,
  )

  const canManage =
    currentUser?.role === 'Admin' || currentUser?.role === 'Manager'

  const handleDelete = (id: string) => {
    if (confirm(t('common.warning'))) {
      deleteCredit(id)
      toast.success(t('common.delete'))
    }
  }

  const totalUSD = credits
    .filter((c) => c.currency === 'USD')
    .reduce((sum, c) => sum + c.amount, 0)
  const totalRMB = credits
    .filter((c) => c.currency === 'RMB')
    .reduce((sum, c) => sum + c.amount, 0)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <div>
          <CardTitle className="text-lg">
            Customer Credits / Unlinked Payments
          </CardTitle>
          <CardDescription>
            Manage advance payments not linked to specific orders.
          </CardDescription>
        </div>
        {canManage && (
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1">
                <Plus className="h-4 w-4" /> {t('common.add')}
              </Button>
            </DialogTrigger>
            <DialogContent
              onInteractOutside={(e) => {
                // Prevent closing on click outside to avoid accidental data loss
                e.preventDefault()
              }}
              className="sm:max-w-[500px]"
            >
              <DialogHeader>
                <DialogTitle>Add Customer Credit</DialogTitle>
              </DialogHeader>
              <CustomerCreditForm
                customerId={customer.id}
                onSuccess={() => setIsAddOpen(false)}
                onCancel={() => setIsAddOpen(false)}
              />
            </DialogContent>
          </Dialog>
        )}
      </CardHeader>

      {/* Summary Strip */}
      <div className="flex border-b bg-muted/20 divide-x">
        <div className="flex-1 p-3 text-center">
          <span className="text-xs text-muted-foreground uppercase">
            Total USD Credits
          </span>
          <div className="font-bold text-lg text-green-700">
            $ {totalUSD.toLocaleString()}
          </div>
        </div>
        <div className="flex-1 p-3 text-center">
          <span className="text-xs text-muted-foreground uppercase">
            Total RMB Credits
          </span>
          <div className="font-bold text-lg text-blue-700">
            ¥ {totalRMB.toLocaleString()}
          </div>
        </div>
      </div>

      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead className="w-[100px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {credits.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-center py-8 text-muted-foreground"
                >
                  <div className="flex flex-col items-center gap-2">
                    <Calendar className="h-8 w-8 opacity-20" />
                    <p>No unlinked payments recorded.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              credits.map((credit) => (
                <TableRow key={credit.id}>
                  <TableCell>{credit.date}</TableCell>
                  <TableCell className="font-mono font-medium">
                    {credit.currency === 'USD' ? '$' : '¥'}{' '}
                    {credit.amount.toLocaleString()}
                  </TableCell>
                  <TableCell>{credit.payment_method}</TableCell>
                  <TableCell className="max-w-[200px] truncate text-muted-foreground text-xs">
                    {credit.notes}
                    {credit.attachment_url && (
                      <a
                        href={credit.attachment_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-2 inline-flex items-center text-blue-600 hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Paperclip className="h-3 w-3 mr-1" /> Att.
                      </a>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {canManage && (
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setEditingCredit(credit)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => handleDelete(credit.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>

      {/* Edit Dialog */}
      {canManage && (
        <Dialog
          open={!!editingCredit}
          onOpenChange={(open) => !open && setEditingCredit(null)}
        >
          <DialogContent
            onInteractOutside={(e) => e.preventDefault()}
            className="sm:max-w-[500px]"
          >
            <DialogHeader>
              <DialogTitle>Edit Customer Credit</DialogTitle>
            </DialogHeader>
            {editingCredit && (
              <CustomerCreditForm
                customerId={customer.id}
                creditToEdit={editingCredit}
                onSuccess={() => setEditingCredit(null)}
                onCancel={() => setEditingCredit(null)}
              />
            )}
          </DialogContent>
        </Dialog>
      )}
    </Card>
  )
}
