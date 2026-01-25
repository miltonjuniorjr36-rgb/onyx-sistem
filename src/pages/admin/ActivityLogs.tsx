import { useState, useMemo } from 'react'
import { useLogStore } from '@/stores/logStore'
import { useAuth } from '@/contexts/AuthContext'
import { LogEntry } from '@/types'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { useNavigate } from 'react-router-dom'
import { format, isWithinInterval, startOfDay, endOfDay } from 'date-fns'
import {
  Trash2,
  Search,
  Filter,
  Eye,
  Download,
  Calendar as CalendarIcon,
  X,
} from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import { cn } from '@/lib/utils'
import { exportLogsToExcel } from '@/lib/export'
import { Badge } from '@/components/ui/badge'

export default function ActivityLogs() {
  const { logs, clearLogs } = useLogStore()
  const { can } = useAuth()
  const { t, locale } = useLanguage()
  const navigate = useNavigate()

  // Filters
  const [selectedUser, setSelectedUser] = useState<string>('all')
  const [selectedModule, setSelectedModule] = useState<string>('all')
  const [selectedAction, setSelectedAction] = useState<string>('all')
  const [searchId, setSearchId] = useState('')
  const [dateRange, setDateRange] = useState<
    { from?: Date; to?: Date } | undefined
  >()

  // Modal
  const [inspectLog, setInspectLog] = useState<LogEntry | null>(null)

  // Extract unique values for filters
  const modules = useMemo(
    () => Array.from(new Set(logs.map((l) => l.module))),
    [logs],
  )
  const actions = useMemo(
    () => Array.from(new Set(logs.map((l) => l.action))),
    [logs],
  )
  const userNames = useMemo(
    () => Array.from(new Set(logs.map((l) => l.userName))),
    [logs],
  )

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      // User Filter (by Name for simplicity as ID might not be available in dropdown easily)
      if (selectedUser !== 'all' && log.userName !== selectedUser) return false

      // Module Filter
      if (selectedModule !== 'all' && log.module !== selectedModule)
        return false

      // Action Filter
      if (selectedAction !== 'all' && log.action !== selectedAction)
        return false

      // ID Search
      if (searchId) {
        if (!log.targetId.toLowerCase().includes(searchId.toLowerCase()))
          return false
      }

      // Date Range
      if (dateRange?.from) {
        const logDate = new Date(log.timestamp)
        const start = startOfDay(dateRange.from)
        const end = endOfDay(dateRange.to || dateRange.from)
        if (!isWithinInterval(logDate, { start, end })) return false
      }

      return true
    })
  }, [logs, selectedUser, selectedModule, selectedAction, searchId, dateRange])

  const handleExport = () => {
    exportLogsToExcel(filteredLogs)
  }

  const clearFilters = () => {
    setSelectedUser('all')
    setSelectedModule('all')
    setSelectedAction('all')
    setSearchId('')
    setDateRange(undefined)
  }

  // Security Check
  if (!can('admin.logs')) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
        <h2 className="text-2xl font-bold">{t('users.access_denied')}</h2>
        <Button onClick={() => navigate('/orders-amount')}>
          {t('common.back')}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {t('logs.title')}
            </h1>
            <p className="text-muted-foreground">{t('logs.subtitle')}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleExport} className="gap-2">
              <Download className="h-4 w-4" /> Export
            </Button>
            {/* Clear Logs is destructive and usually shouldn't be easy, maybe hide it or restrict further? */}
            <Button
              variant="outline"
              onClick={clearLogs}
              className="gap-2 text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-4 w-4" /> {t('logs.clear_logs')}
            </Button>
          </div>
        </div>

        {/* Filters Bar */}
        <div className="bg-card border rounded-lg p-4 grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 items-end">
          <div className="space-y-2">
            <label className="text-xs font-medium uppercase text-muted-foreground">
              {t('logs.user')}
            </label>
            <Select value={selectedUser} onValueChange={setSelectedUser}>
              <SelectTrigger>
                <SelectValue placeholder="All Users" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                {userNames.map((u) => (
                  <SelectItem key={u} value={u}>
                    {u}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium uppercase text-muted-foreground">
              {t('logs.module')}
            </label>
            <Select value={selectedModule} onValueChange={setSelectedModule}>
              <SelectTrigger>
                <SelectValue placeholder="All Modules" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Modules</SelectItem>
                {modules.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium uppercase text-muted-foreground">
              {t('logs.action')}
            </label>
            <Select value={selectedAction} onValueChange={setSelectedAction}>
              <SelectTrigger>
                <SelectValue placeholder="All Actions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                {actions.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium uppercase text-muted-foreground">
              {t('common.date')}
            </label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'w-full justify-start text-left font-normal',
                    !dateRange && 'text-muted-foreground',
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateRange?.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, 'LLL dd')} -{' '}
                        {format(dateRange.to, 'LLL dd')}
                      </>
                    ) : (
                      format(dateRange.from, 'LLL dd')
                    )
                  ) : (
                    <span>Pick a date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange?.from}
                  selected={dateRange as any}
                  onSelect={(range: any) => setDateRange(range)}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2 relative">
            <label className="text-xs font-medium uppercase text-muted-foreground">
              Search ID
            </label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Record ID..."
                className="pl-9"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Active Filter Badges */}
        {(selectedUser !== 'all' ||
          selectedModule !== 'all' ||
          selectedAction !== 'all' ||
          searchId ||
          dateRange) && (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="h-6 text-xs px-2 gap-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3 w-3" /> Clear Filters
            </Button>
            <span className="text-xs text-muted-foreground">
              {filteredLogs.length} logs found
            </span>
          </div>
        )}
      </div>

      <div className="border rounded-lg bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[160px]">{t('logs.timestamp')}</TableHead>
              <TableHead className="w-[140px]">{t('logs.user')}</TableHead>
              <TableHead className="w-[120px]">{t('logs.module')}</TableHead>
              <TableHead className="w-[120px]">{t('logs.action')}</TableHead>
              <TableHead className="w-[200px]">{t('logs.target')}</TableHead>
              <TableHead>{t('common.description')}</TableHead>
              <TableHead className="w-[80px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLogs.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center py-12 text-muted-foreground"
                >
                  <div className="flex flex-col items-center gap-2">
                    <Filter className="h-8 w-8 opacity-20" />
                    <p>{t('logs.no_logs')}</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredLogs.map((log) => (
                <TableRow key={log.id} className="group hover:bg-muted/50">
                  <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                    {format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss', {
                      locale,
                    })}
                  </TableCell>
                  <TableCell className="font-medium">
                    <div className="flex flex-col">
                      <span>{log.userName}</span>
                      <span className="text-[10px] text-muted-foreground font-normal">
                        {log.userRole}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal">
                      {log.module}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        'inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset',
                        log.action === 'Create'
                          ? 'bg-green-50 text-green-700 ring-green-600/20'
                          : log.action === 'Delete'
                            ? 'bg-red-50 text-red-700 ring-red-600/20'
                            : log.action === 'Edit'
                              ? 'bg-blue-50 text-blue-700 ring-blue-700/20'
                              : 'bg-gray-50 text-gray-600 ring-gray-500/10',
                      )}
                    >
                      {log.action}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm">
                    <div className="flex flex-col max-w-[180px]">
                      <span
                        className="truncate font-medium"
                        title={log.targetName}
                      >
                        {log.targetName}
                      </span>
                      <span
                        className="text-[10px] text-muted-foreground truncate"
                        title={log.targetId}
                      >
                        ID: {log.targetId}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell
                    className="text-sm text-muted-foreground max-w-[300px] truncate"
                    title={log.summary}
                  >
                    {log.summary}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setInspectLog(log)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Inspect Dialog */}
      <Dialog
        open={!!inspectLog}
        onOpenChange={(open) => !open && setInspectLog(null)}
      >
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Audit Log Detail</DialogTitle>
            <DialogDescription>
              Transaction ID: {inspectLog?.id}
            </DialogDescription>
          </DialogHeader>

          {inspectLog && (
            <div className="space-y-6">
              {/* Header Info */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/30 rounded-lg border text-sm">
                <div>
                  <span className="text-xs text-muted-foreground uppercase block mb-1">
                    Timestamp
                  </span>
                  <span className="font-medium">
                    {format(new Date(inspectLog.timestamp), 'PP pp')}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground uppercase block mb-1">
                    User
                  </span>
                  <span className="font-medium">
                    {inspectLog.userName} ({inspectLog.userRole})
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground uppercase block mb-1">
                    Action
                  </span>
                  <Badge>{inspectLog.action}</Badge>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground uppercase block mb-1">
                    Module
                  </span>
                  <span className="font-medium">{inspectLog.module}</span>
                </div>
              </div>

              {/* Target Info */}
              <div>
                <h3 className="text-sm font-semibold mb-2">Affected Entity</h3>
                <div className="p-3 border rounded-md bg-card">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">
                      {inspectLog.targetName}
                    </span>
                    <code className="text-xs bg-muted px-2 py-1 rounded">
                      {inspectLog.targetId}
                    </code>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    {inspectLog.summary}
                  </p>
                </div>
              </div>

              {/* Changes Diff */}
              {inspectLog.changes && inspectLog.changes.length > 0 ? (
                <div>
                  <h3 className="text-sm font-semibold mb-2">
                    Changes Detected
                  </h3>
                  <div className="border rounded-md overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead>Field</TableHead>
                          <TableHead className="text-red-600">Before</TableHead>
                          <TableHead className="text-green-600">
                            After
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {inspectLog.changes.map((change, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="font-medium font-mono text-xs">
                              {change.field}
                            </TableCell>
                            <TableCell className="text-xs break-all bg-red-50/30">
                              {change.oldValue === undefined ? (
                                <span className="text-muted-foreground italic">
                                  undefined
                                </span>
                              ) : change.oldValue === null ? (
                                <span className="text-muted-foreground italic">
                                  null
                                </span>
                              ) : (
                                String(change.oldValue)
                              )}
                            </TableCell>
                            <TableCell className="text-xs break-all bg-green-50/30">
                              {change.newValue === undefined ? (
                                <span className="text-muted-foreground italic">
                                  undefined
                                </span>
                              ) : change.newValue === null ? (
                                <span className="text-muted-foreground italic">
                                  null
                                </span>
                              ) : (
                                String(change.newValue)
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center border border-dashed rounded-lg text-muted-foreground">
                  No specific field changes recorded for this action.
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
