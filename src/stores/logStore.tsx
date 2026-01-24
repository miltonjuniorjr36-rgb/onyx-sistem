import React, { createContext, useContext, useState } from 'react'
import { LogEntry } from '@/types'

interface LogContextType {
  logs: LogEntry[]
  addLog: (
    userName: string,
    userId: string,
    action: string,
    target: string,
  ) => void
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
      action: 'System Init',
      target: 'Application',
      timestamp: new Date().toISOString(),
    },
  ])

  const addLog = (
    userName: string,
    userId: string,
    action: string,
    target: string,
  ) => {
    const newLog: LogEntry = {
      id: Math.random().toString(36).substring(7),
      userId,
      userName,
      action,
      target,
      timestamp: new Date().toISOString(),
    }
    setLogs((prev) => [newLog, ...prev])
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
