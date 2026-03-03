'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { FiBell, FiSend, FiClock, FiVideo, FiActivity, FiChevronRight, FiCheckCircle, FiLoader } from 'react-icons/fi'

interface ActivityItem {
  id: string
  action: string
  timestamp: string
  type: 'reminder' | 'generate' | 'publish' | 'schedule'
}

interface DashboardProps {
  onNavigate: (section: string) => void
  reminderData: { reminder_title?: string; reminder_message?: string; date?: string } | null
  pipelineStatus: 'awaiting' | 'generating' | 'ready' | 'published'
  onTriggerReminder: () => void
  reminderLoading: boolean
  activities: ActivityItem[]
  statsCount: { week: number; month: number }
}

const PIPELINE_STEPS = [
  { key: 'awaiting', label: 'Awaiting Idea', icon: FiClock },
  { key: 'generating', label: 'Generating', icon: FiLoader },
  { key: 'ready', label: 'Ready to Publish', icon: FiVideo },
  { key: 'published', label: 'Published', icon: FiCheckCircle },
]

function getStepIndex(status: string): number {
  const idx = PIPELINE_STEPS.findIndex(s => s.key === status)
  return idx >= 0 ? idx : 0
}

function CountdownTimer({ targetHour, label }: { targetHour: number; label: string }) {
  const [timeLeft, setTimeLeft] = useState('')

  useEffect(() => {
    function calc() {
      const now = new Date()
      const istOffset = 5.5 * 60 * 60 * 1000
      const istNow = new Date(now.getTime() + istOffset + now.getTimezoneOffset() * 60000)
      const target = new Date(istNow)
      target.setHours(targetHour, 0, 0, 0)
      if (istNow >= target) {
        target.setDate(target.getDate() + 1)
      }
      const diff = target.getTime() - istNow.getTime()
      const hours = Math.floor(diff / (1000 * 60 * 60))
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
      const seconds = Math.floor((diff % (1000 * 60)) / 1000)
      setTimeLeft(`${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`)
    }
    calc()
    const interval = setInterval(calc, 1000)
    return () => clearInterval(interval)
  }, [targetHour])

  return (
    <div className="text-center">
      <p className="text-xs text-muted-foreground mb-1 tracking-tight">{label}</p>
      <p className="text-2xl font-mono font-bold tracking-tight text-foreground">{timeLeft}</p>
    </div>
  )
}

export default function DashboardSection({
  onNavigate,
  reminderData,
  pipelineStatus,
  onTriggerReminder,
  reminderLoading,
  activities,
  statsCount,
}: DashboardProps) {
  const currentStep = getStepIndex(pipelineStatus)

  return (
    <div className="space-y-6">
      {/* Reminder Banner */}
      <Card className="border-2 border-accent/30 bg-accent/5 shadow-lg shadow-accent/5">
        <CardContent className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <FiBell className="w-5 h-5 text-accent" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground tracking-tight">
                  {reminderData?.reminder_title ?? 'Daily Reminder'}
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {reminderData?.reminder_message ?? 'Time to submit your video idea for today! Click below to get started.'}
                </p>
                {reminderData?.date && (
                  <p className="text-xs text-muted-foreground mt-1 font-mono">{reminderData.date}</p>
                )}
              </div>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={onTriggerReminder}
                disabled={reminderLoading}
                className="rounded-xl text-xs"
              >
                {reminderLoading ? (
                  <FiLoader className="w-3 h-3 animate-spin mr-1" />
                ) : (
                  <FiBell className="w-3 h-3 mr-1" />
                )}
                Get Reminder
              </Button>
              <Button
                size="sm"
                onClick={() => onNavigate('submit')}
                className="rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 text-xs"
              >
                <FiSend className="w-3 h-3 mr-1" />
                Submit Idea
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pipeline Status */}
      <Card className="shadow-lg">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold tracking-tight">Today's Pipeline</CardTitle>
        </CardHeader>
        <CardContent className="pb-6">
          <div className="flex items-center justify-between">
            {PIPELINE_STEPS.map((step, i) => {
              const Icon = step.icon
              const isActive = i === currentStep
              const isDone = i < currentStep
              return (
                <React.Fragment key={step.key}>
                  <div className="flex flex-col items-center gap-1.5">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${isActive ? 'bg-accent text-accent-foreground shadow-md shadow-accent/30' : isDone ? 'bg-accent/20 text-accent' : 'bg-muted text-muted-foreground'}`}>
                      <Icon className={`w-4 h-4 ${isActive && step.key === 'generating' ? 'animate-spin' : ''}`} />
                    </div>
                    <span className={`text-xs tracking-tight ${isActive ? 'text-accent font-semibold' : isDone ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {step.label}
                    </span>
                  </div>
                  {i < PIPELINE_STEPS.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-2 rounded-full ${i < currentStep ? 'bg-accent' : 'bg-muted'}`} />
                  )}
                </React.Fragment>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Countdowns + Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="shadow-lg">
          <CardContent className="p-6">
            <CountdownTimer targetHour={18} label="Submission Deadline (6 PM IST)" />
          </CardContent>
        </Card>
        <Card className="shadow-lg">
          <CardContent className="p-6">
            <CountdownTimer targetHour={20} label="Publish Time (8 PM IST)" />
          </CardContent>
        </Card>
        <Card className="shadow-lg">
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-2 tracking-tight">Videos Published</p>
              <div className="flex justify-center gap-6">
                <div>
                  <p className="text-2xl font-bold text-accent">{statsCount.week}</p>
                  <p className="text-xs text-muted-foreground">This Week</p>
                </div>
                <Separator orientation="vertical" className="h-10" />
                <div>
                  <p className="text-2xl font-bold text-foreground">{statsCount.month}</p>
                  <p className="text-xs text-muted-foreground">This Month</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card className="shadow-lg">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
              <FiActivity className="w-4 h-4 text-accent" />
              Recent Activity
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {activities.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FiActivity className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No activity yet. Start by submitting an idea!</p>
            </div>
          ) : (
            <ScrollArea className="max-h-48">
              <div className="space-y-3">
                {activities.slice(0, 5).map((item) => (
                  <div key={item.id} className="flex items-center gap-3 py-1.5">
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${item.type === 'publish' ? 'bg-green-500' : item.type === 'generate' ? 'bg-blue-500' : item.type === 'reminder' ? 'bg-amber-500' : 'bg-muted-foreground'}`} />
                    <span className="text-sm text-foreground flex-1">{item.action}</span>
                    <span className="text-xs text-muted-foreground font-mono flex-shrink-0">
                      {item.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
