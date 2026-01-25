import React, { createContext, useContext, useState, useEffect } from 'react'
import { LogEntry, LogChange, User } from '@/types'
import { generateLogId } from '@/lib/utils'
import { logService } from '@/services/logService'
import { toast } from 'sonner'

interface LogContextType {
  logs: LogEntry[]
  addLog: (params: {
    user: User
    action: string
    module: string
    targetId: string
    targetName: string
    summary: string
    changes?: LogChange[]
  }) => void
  clearLogs: () => void
}

const LogContext = createContext<LogContextType | undefined>(undefined)

export const LogProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [logs, setLogs] = useState<LogEntry[]>([])

  useEffect(() => {
    loadLogs()
  }, [])

  const loadLogs = async () => {
    try {
      const data = await logService.fetchLogs()
      setLogs(data)
    } catch (error) {
      console.error('Failed to load logs', error)
    }
  }

  const addLog = async (params: {
    user: User
    action: string
    module: string
    targetId: string
    targetName: string
    summary: string
    changes?: LogChange[]
  }) => {
    // Optimistic update
    const newLog: LogEntry = {
      id: generateLogId(),
      userId: params.user.id,
      userName: params.user.name,
      userRole: params.user.role,
      action: params.action,
      module: params.module,
      targetId: params.targetId,
      targetName: params.targetName,
      summary: params.summary,
      changes: params.changes,
      timestamp: new Date().toISOString(),
    }
    setLogs((prev) => [newLog, ...prev])

    // Save to DB
    try {
      await logService.addLog(newLog)
    } catch (error) {
      console.error('Failed to save log', error)
      toast.error('Failed to audit log action')
    }
  }

  const clearLogs = () => {
    setLogs([])
  }

  return (
    <LogContext.Provider value={{ logs, addLog, clearLogs }}>
      {children}
    </LogContext.Provider>
  )
}

export const useLogStore = () => {
  const context = useContext(LogContext)
  if (!context) {
    throw new Error('useLogStore must be used within a LogProvider')
  }
  return context
}
