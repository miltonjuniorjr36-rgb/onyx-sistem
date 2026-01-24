import { useLogStore } from '@/stores/logStore'
import { useUserStore } from '@/stores/userStore'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { Trash2 } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'

export default function ActivityLogs() {
  const { logs, clearLogs } = useLogStore()
  const { currentUser } = useUserStore()
  const { t, locale } = useLanguage()
  const navigate = useNavigate()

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

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t('logs.title')}
          </h1>
          <p className="text-muted-foreground">{t('logs.subtitle')}</p>
        </div>
        <Button
          variant="outline"
          onClick={clearLogs}
          className="gap-2 text-destructive hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" /> {t('logs.clear_logs')}
        </Button>
      </div>

      <div className="border rounded-lg bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[180px]">{t('logs.timestamp')}</TableHead>
              <TableHead>{t('logs.user')}</TableHead>
              <TableHead>{t('logs.action')}</TableHead>
              <TableHead>{t('logs.target')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="text-center py-8 text-muted-foreground"
                >
                  {t('logs.no_logs')}
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-muted-foreground text-xs">
                    {format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss', {
                      locale,
                    })}
                  </TableCell>
                  <TableCell className="font-medium">{log.userName}</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">
                      {log.action}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm">{log.target}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
