import { supabase } from '@/lib/supabase/client'
import { LogEntry } from '@/types'

export const logService = {
  async fetchLogs() {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(100)

    if (error) throw error

    return data.map((log: any) => ({
      id: log.id,
      userId: log.user_id,
      userName: log.user_name,
      userRole: log.user_role,
      action: log.action,
      module: log.module,
      targetId: log.target_id,
      targetName: log.target_name,
      summary: log.summary,
      changes: log.changes,
      timestamp: log.timestamp,
    })) as LogEntry[]
  },

  async addLog(entry: Omit<LogEntry, 'id'>) {
    const { error } = await supabase.from('audit_logs').insert({
      user_id: entry.userId,
      user_name: entry.userName,
      user_role: entry.userRole,
      action: entry.action,
      module: entry.module,
      target_id: entry.targetId,
      target_name: entry.targetName,
      summary: entry.summary,
      changes: entry.changes,
      timestamp: entry.timestamp,
    })

    if (error) console.error('Failed to log activity:', error)
  },

  async logAuthEvent(
    action: string,
    summary: string,
    email?: string,
    targetId?: string,
    targetName?: string,
  ) {
    const { error } = await supabase.rpc('log_auth_event', {
      p_action: action,
      p_summary: summary,
      p_target_id: targetId,
      p_target_name: targetName,
      p_user_email: email,
    })

    if (error) console.error('Failed to log auth event:', error)
  },
}
