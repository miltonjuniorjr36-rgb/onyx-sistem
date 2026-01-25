import { useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Edit, Trash2, Paperclip, Download } from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import { useExpenseStore } from '@/stores/expenseStore'
import { useLanguage } from '@/contexts/LanguageContext'
import { useAuth } from '@/contexts/AuthContext'
import { format } from 'date-fns'

export default function ExpensesList() {
  const { expenses, deleteExpense } = useExpenseStore()
  const { t } = useLanguage()
  const { can } = useAuth()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')

  const filteredExpenses = useMemo(() => {
    return expenses.filter(
      (e) =>
        e.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.category.toLowerCase().includes(searchQuery.toLowerCase()),
    )
  }, [expenses, searchQuery])

  const handleDelete = (id: string) => {
    if (confirm(t('expenses.delete_confirm'))) {
      deleteExpense(id)
    }
  }

  // Assuming expenses permissions map to reports or a specific one.
  // User story mentions permissions for "Reports" and "Admin", but expenses are "Reports" view basically.
  // There is no specific "Expenses" permission in the acceptance criteria, but generally Finance/Admin handle expenses.
  // I'll assume 'reports.view' allows viewing, but maybe only Admin/Finance can edit.
  // The acceptance criteria says: Finance Role -> Manage orders, payments and reports.
  // So likely Finance can manage expenses.

  // Since 'reports.view' is assigned to Finance and Admin, I will use that for visibility,
  // but strictly speaking, expenses management might need a finer permission if we want to restrict viewing only.
  // For now I use `reports.view` as the gate.

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t('expenses.title')}
          </h1>
          <p className="text-muted-foreground mt-1">{t('expenses.subtitle')}</p>
        </div>
        <div className="flex items-center gap-3">
          {can('reports.view') && (
            <Link to="/expenses/new">
              <Button className="gap-2">
                <Plus className="h-4 w-4" /> {t('expenses.new_expense')}
              </Button>
            </Link>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t('common.search')}
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="border rounded-lg bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('common.date')}</TableHead>
              <TableHead>{t('expenses.category')}</TableHead>
              <TableHead>{t('common.description')}</TableHead>
              <TableHead>{t('common.amount')}</TableHead>
              <TableHead>{t('common.currency')}</TableHead>
              <TableHead>{t('common.exchange_rate')}</TableHead>
              <TableHead className="text-right">
                {t('common.actions')}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredExpenses.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center py-8 text-muted-foreground"
                >
                  {t('expenses.no_expenses')}
                </TableCell>
              </TableRow>
            ) : (
              filteredExpenses.map((expense) => (
                <TableRow key={expense.id} className="hover:bg-muted/50">
                  <TableCell>
                    {format(new Date(expense.date), 'yyyy-MM-dd')}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{expense.category}</Badge>
                  </TableCell>
                  <TableCell
                    className="max-w-[250px] truncate"
                    title={expense.description}
                  >
                    {expense.description || '-'}
                  </TableCell>
                  <TableCell className="font-mono font-medium">
                    {expense.amount.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        expense.currency === 'USD' ? 'default' : 'secondary'
                      }
                    >
                      {expense.currency}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {expense.currency === 'USD' && expense.exchange_rate
                      ? expense.exchange_rate
                      : '-'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {expense.attachment_url && (
                        <a
                          href={expense.attachment_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Attachment"
                          >
                            <Paperclip className="h-4 w-4" />
                          </Button>
                        </a>
                      )}
                      {can('reports.view') && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              navigate(`/expenses/${expense.id}/edit`)
                            }
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => handleDelete(expense.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
