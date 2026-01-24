import React, { createContext, useContext, useState } from 'react'
import { LogEntry, LogChange, User } from '@/types'
import { generateLogId } from '@/lib/utils'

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
  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: '1',
      userId: '1',
      userName: 'Admin User',
      userRole: 'Admin',
      action: 'System Init',
      module: 'Admin',
      targetId: 'Application',
      targetName: 'Application',
      summary: 'System initialized',
      timestamp: new Date().toISOString(),
    },
  ])

  const addLog = (params: {
    user: User
    action: string
    module: string
    targetId: string
    targetName: string
    summary: string
    changes?: LogChange[]
  }) => {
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
  }

  const clearLogs = () => {
    // In a real system, clearing audit logs should be restricted or prohibited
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
