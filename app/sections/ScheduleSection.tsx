'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  listSchedules,
  pauseSchedule,
  resumeSchedule,
  triggerScheduleNow,
  getScheduleLogs,
  cronToHuman,
} from '@/lib/scheduler'
import type { Schedule, ExecutionLog } from '@/lib/scheduler'
import { FiClock, FiPlay, FiPause, FiRefreshCw, FiLoader, FiCheckCircle, FiXCircle, FiAlertCircle, FiCalendar } from 'react-icons/fi'

const REMINDER_SCHEDULE_ID = '69a7169425d4d77f733096ed'
const PUBLISHER_SCHEDULE_ID = '69a7169525d4d77f733096ee'

const SCHEDULE_META: Record<string, { name: string; description: string }> = {
  [REMINDER_SCHEDULE_ID]: {
    name: 'Daily Reminder',
    description: 'Sends a reminder at 6 PM IST to submit your video idea',
  },
  [PUBLISHER_SCHEDULE_ID]: {
    name: 'Auto Publisher',
    description: 'Automatically publishes the generated video at 8 PM IST',
  },
}

export default function ScheduleSection() {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [logs, setLogs] = useState<ExecutionLog[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  const loadSchedules = useCallback(async () => {
    setLoading(true)
    setError(null)
    const result = await listSchedules()
    if (result.success) {
      const relevant = result.schedules.filter(
        (s) => s.id === REMINDER_SCHEDULE_ID || s.id === PUBLISHER_SCHEDULE_ID
      )
      setSchedules(relevant)
    } else {
      setError(result.error ?? 'Failed to load schedules')
    }
    setLoading(false)
  }, [])

  const loadLogs = useCallback(async () => {
    const [rLogs, pLogs] = await Promise.all([
      getScheduleLogs(REMINDER_SCHEDULE_ID, { limit: 5 }),
      getScheduleLogs(PUBLISHER_SCHEDULE_ID, { limit: 5 }),
    ])
    const allLogs = [
      ...(Array.isArray(rLogs?.executions) ? rLogs.executions : []),
      ...(Array.isArray(pLogs?.executions) ? pLogs.executions : []),
    ].sort((a, b) => new Date(b.executed_at).getTime() - new Date(a.executed_at).getTime())
    setLogs(allLogs.slice(0, 10))
  }, [])

  useEffect(() => {
    loadSchedules()
    loadLogs()
  }, [loadSchedules, loadLogs])

  const handleToggle = async (schedule: Schedule) => {
    setActionLoading(schedule.id)
    setStatusMsg(null)
    const result = schedule.is_active
      ? await pauseSchedule(schedule.id)
      : await resumeSchedule(schedule.id)
    if (result.success) {
      setStatusMsg(`${SCHEDULE_META[schedule.id]?.name ?? 'Schedule'} ${schedule.is_active ? 'paused' : 'resumed'} successfully`)
    } else {
      setError(result.error ?? 'Failed to toggle schedule')
    }
    await loadSchedules()
    setActionLoading(null)
  }

  const handleTrigger = async (scheduleId: string) => {
    setActionLoading(`trigger-${scheduleId}`)
    setStatusMsg(null)
    const result = await triggerScheduleNow(scheduleId)
    if (result.success) {
      setStatusMsg(`${SCHEDULE_META[scheduleId]?.name ?? 'Schedule'} triggered successfully`)
    } else {
      setError(result.error ?? 'Failed to trigger schedule')
    }
    await loadLogs()
    setActionLoading(null)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <FiLoader className="w-6 h-6 animate-spin text-accent" />
        <span className="ml-2 text-muted-foreground">Loading schedules...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-serif font-bold tracking-tight">Schedules</h2>
          <p className="text-sm text-muted-foreground mt-1">Manage automated reminder and publishing schedules</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => { loadSchedules(); loadLogs() }}
          className="rounded-xl text-xs"
        >
          <FiRefreshCw className="w-3 h-3 mr-1" />
          Refresh
        </Button>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-xl">
          <FiAlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      {statusMsg && (
        <div className="flex items-start gap-2 p-3 bg-green-500/10 border border-green-500/20 rounded-xl">
          <FiCheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-green-400">{statusMsg}</p>
        </div>
      )}

      {/* Schedule Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {schedules.length === 0 ? (
          <Card className="col-span-full shadow-lg">
            <CardContent className="py-12 text-center">
              <FiCalendar className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No schedules found. They may still be initializing.</p>
            </CardContent>
          </Card>
        ) : (
          schedules.map((schedule) => {
            const meta = SCHEDULE_META[schedule.id] ?? { name: 'Schedule', description: '' }
            const isToggling = actionLoading === schedule.id
            const isTriggering = actionLoading === `trigger-${schedule.id}`
            return (
              <Card key={schedule.id} className="shadow-lg border-2">
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold tracking-tight text-foreground">{meta.name}</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">{meta.description}</p>
                    </div>
                    <Badge className={`rounded-lg text-xs ${schedule.is_active ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-muted text-muted-foreground'}`}>
                      {schedule.is_active ? 'Active' : 'Paused'}
                    </Badge>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Schedule</span>
                      <span className="text-foreground font-mono text-xs">
                        {schedule.cron_expression ? cronToHuman(schedule.cron_expression) : 'N/A'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Timezone</span>
                      <span className="text-foreground text-xs">{schedule.timezone ?? 'N/A'}</span>
                    </div>
                    {schedule.next_run_time && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Next Run</span>
                        <span className="text-foreground text-xs font-mono">
                          {new Date(schedule.next_run_time).toLocaleString()}
                        </span>
                      </div>
                    )}
                    {schedule.last_run_at && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Last Run</span>
                        <span className="text-foreground text-xs font-mono">
                          {new Date(schedule.last_run_at).toLocaleString()}
                        </span>
                      </div>
                    )}
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={schedule.is_active}
                        onCheckedChange={() => handleToggle(schedule)}
                        disabled={isToggling}
                      />
                      <span className="text-xs text-muted-foreground">
                        {isToggling ? 'Updating...' : schedule.is_active ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleTrigger(schedule.id)}
                      disabled={isTriggering}
                      className="rounded-xl text-xs"
                    >
                      {isTriggering ? (
                        <FiLoader className="w-3 h-3 animate-spin mr-1" />
                      ) : (
                        <FiPlay className="w-3 h-3 mr-1" />
                      )}
                      Trigger Now
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      {/* Execution Logs */}
      <Card className="shadow-lg border-2">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
            <FiClock className="w-4 h-4 text-accent" />
            Recent Execution Logs
          </CardTitle>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No execution logs yet.</p>
          ) : (
            <ScrollArea className="max-h-72">
              <div className="space-y-2">
                {logs.map((log) => {
                  const scheduleName = SCHEDULE_META[log.schedule_id]?.name ?? 'Unknown'
                  return (
                    <div key={log.id} className="flex items-center gap-3 p-3 bg-muted/20 rounded-xl">
                      {log.success ? (
                        <FiCheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                      ) : (
                        <FiXCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-foreground font-medium truncate">{scheduleName}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {log.error_message ?? 'Completed successfully'}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground font-mono flex-shrink-0">
                        {new Date(log.executed_at).toLocaleString()}
                      </span>
                    </div>
                  )
                })}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
