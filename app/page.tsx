'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import type { AIAgentResponse } from '@/lib/aiAgent'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FiHome, FiSend, FiVideo, FiList, FiCalendar, FiBell, FiActivity, FiLoader } from 'react-icons/fi'
import { RiYoutubeFill } from 'react-icons/ri'
import DashboardSection from './sections/DashboardSection'
import SubmitIdeaSection from './sections/SubmitIdeaSection'
import VideoPreviewSection from './sections/VideoPreviewSection'
import HistorySection from './sections/HistorySection'
import ScheduleSection from './sections/ScheduleSection'
import YouTubeChannelSection from './sections/YouTubeChannelSection'

// Agent IDs
const REMINDER_AGENT_ID = '69a7168b9c200ce9249ff614'
const VIDEO_GEN_AGENT_ID = '69a7168b9c200ce9249ff616'
const YOUTUBE_PUB_AGENT_ID = '69a7168bb0a89f2eb53b578c'

// localStorage keys
const LS_HISTORY = 'videoCreator_history'
const LS_ACTIVITIES = 'videoCreator_activities'
const LS_CURRENT_VIDEO = 'videoCreator_generatedVideo'
const LS_PUBLISH_RESULT = 'videoCreator_publishResult'
const LS_CURRENT_IDEA = 'videoCreator_currentIdea'
const LS_YOUTUBE_CHANNEL = 'videoCreator_youtubeChannel'

// Interfaces
interface ScriptScene {
  scene_number: number
  narration: string
  visual_description: string
}

interface VideoData {
  title: string
  description: string
  tags: string[]
  video_url: string
  duration_estimate: string
  thumbnail_suggestion: string
  script: ScriptScene[]
}

interface PublishData {
  youtube_url: string
  upload_status: string
  published_at: string
  visibility: string
  video_id: string
  channel_name: string
  warnings: string[]
}

interface HistoryItem {
  id: string
  date: string
  topic: string
  notes?: string
  status: 'pending' | 'generating' | 'ready' | 'published' | 'failed'
  videoData?: VideoData
  publishData?: PublishData
  createdAt: string
  updatedAt: string
}

interface ActivityItem {
  id: string
  action: string
  timestamp: string
  type: 'reminder' | 'generate' | 'publish' | 'schedule'
}

// Agent info
const AGENTS = [
  { id: REMINDER_AGENT_ID, name: 'Reminder Agent', purpose: 'Daily idea submission reminders' },
  { id: VIDEO_GEN_AGENT_ID, name: 'Video Generation', purpose: 'Script & video creation from ideas' },
  { id: YOUTUBE_PUB_AGENT_ID, name: 'YouTube Publisher', purpose: 'Publishes videos to YouTube' },
]

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: FiHome },
  { key: 'submit', label: 'Submit Idea', icon: FiSend },
  { key: 'preview', label: 'Video Preview', icon: FiVideo },
  { key: 'history', label: 'History', icon: FiList },
  { key: 'youtube', label: 'YouTube Channel', icon: RiYoutubeFill },
  { key: 'schedules', label: 'Schedules', icon: FiCalendar },
]

// JSON parse helper
function parseAgentResult(result: AIAgentResponse): any {
  const raw = result?.response?.result
  if (!raw) return {}
  if (typeof raw === 'string') {
    try { return JSON.parse(raw) } catch { return { text: raw } }
  }
  if (raw.text && typeof raw.text === 'string') {
    try { return JSON.parse(raw.text) } catch { return raw }
  }
  if (raw.message && typeof raw.message === 'string') {
    try { return JSON.parse(raw.message) } catch { return raw }
  }
  if (raw.response && typeof raw.response === 'string') {
    try { return JSON.parse(raw.response) } catch { return raw }
  }
  return raw
}

// Progress stages for video gen
const GENERATION_STAGES = [
  'Analyzing your idea...',
  'Writing script...',
  'Generating scenes...',
  'Creating visuals...',
  'Rendering video...',
  'Finalizing...',
]

// ErrorBoundary
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// Helper: safe localStorage
function lsGet<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const v = localStorage.getItem(key)
    return v ? JSON.parse(v) : fallback
  } catch { return fallback }
}
function lsSet(key: string, value: any) {
  if (typeof window === 'undefined') return
  try { localStorage.setItem(key, JSON.stringify(value)) } catch {}
}

export default function Page() {
  const [activeSection, setActiveSection] = useState('dashboard')
  const [sampleMode, setSampleMode] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [currentDate, setCurrentDate] = useState('')

  // Data state
  const [reminderData, setReminderData] = useState<{ reminder_title?: string; reminder_message?: string; date?: string } | null>(null)
  const [reminderLoading, setReminderLoading] = useState(false)
  const [videoData, setVideoData] = useState<VideoData | null>(null)
  const [publishData, setPublishData] = useState<PublishData | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationStage, setGenerationStage] = useState('')
  const [genError, setGenError] = useState<string | null>(null)
  const [isPublishing, setIsPublishing] = useState(false)
  const [publishError, setPublishError] = useState<string | null>(null)
  const [currentTopic, setCurrentTopic] = useState('')
  const [currentNotes, setCurrentNotes] = useState('')
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [pipelineStatus, setPipelineStatus] = useState<'awaiting' | 'generating' | 'ready' | 'published'>('awaiting')
  const [statsCount, setStatsCount] = useState({ week: 0, month: 0 })

  // Init from localStorage
  useEffect(() => {
    setCurrentDate(new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }))
    const savedHistory = lsGet<HistoryItem[]>(LS_HISTORY, [])
    setHistory(savedHistory)
    setActivities(lsGet<ActivityItem[]>(LS_ACTIVITIES, []))
    const savedVideo = lsGet<VideoData | null>(LS_CURRENT_VIDEO, null)
    if (savedVideo) { setVideoData(savedVideo); setPipelineStatus('ready') }
    const savedPublish = lsGet<PublishData | null>(LS_PUBLISH_RESULT, null)
    if (savedPublish) { setPublishData(savedPublish); setPipelineStatus('published') }
    const savedIdea = lsGet<{ topic: string; notes: string } | null>(LS_CURRENT_IDEA, null)
    if (savedIdea) { setCurrentTopic(savedIdea.topic); setCurrentNotes(savedIdea.notes) }
    // Compute stats
    const now = new Date()
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const weekCount = savedHistory.filter(h => h.status === 'published' && new Date(h.updatedAt) >= weekAgo).length
    const monthCount = savedHistory.filter(h => h.status === 'published' && new Date(h.updatedAt) >= monthAgo).length
    setStatsCount({ week: weekCount, month: monthCount })
  }, [])

  // Sample data
  useEffect(() => {
    if (sampleMode) {
      setReminderData({ reminder_title: 'Daily Video Reminder', reminder_message: 'Time to submit your video idea! Trending topics: AI trends, space exploration, sustainable tech.', date: new Date().toISOString().split('T')[0] })
      setVideoData({ title: '10 Mind-Blowing AI Trends in 2025', description: 'Discover the most exciting artificial intelligence trends that are reshaping industries in 2025. From generative AI to autonomous systems, we cover the innovations that matter.', tags: ['AI', 'Technology', '2025', 'Machine Learning', 'Innovation'], video_url: '', duration_estimate: '8:30', thumbnail_suggestion: 'Futuristic AI brain with glowing neural connections on a dark blue background', script: [{ scene_number: 1, narration: 'Welcome to our deep dive into the most groundbreaking AI trends of 2025.', visual_description: 'Animated intro with flying data particles forming the title text' }, { scene_number: 2, narration: 'First up, generative AI has evolved beyond text and images into full video production.', visual_description: 'Split screen showing AI-generated content examples' }, { scene_number: 3, narration: 'Next, autonomous AI agents are revolutionizing how businesses operate day to day.', visual_description: 'Animated workflow diagram showing AI agents collaborating' }] })
      setPipelineStatus('ready')
      setActivities([{ id: 's1', action: 'Reminder received: Daily Video Reminder', timestamp: '5:58 PM', type: 'reminder' }, { id: 's2', action: 'Video generated: 10 Mind-Blowing AI Trends', timestamp: '6:15 PM', type: 'generate' }, { id: 's3', action: 'Published to YouTube successfully', timestamp: '8:00 PM', type: 'publish' }])
      setHistory([{ id: 'sh1', date: new Date().toISOString().split('T')[0], topic: '10 Mind-Blowing AI Trends in 2025', status: 'published', videoData: { title: '10 Mind-Blowing AI Trends in 2025', description: 'Sample description', tags: ['AI'], video_url: '', duration_estimate: '8:30', thumbnail_suggestion: '', script: [] }, publishData: { youtube_url: 'https://youtube.com/watch?v=sample', upload_status: 'complete', published_at: new Date().toISOString(), video_id: 'sample123' }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, { id: 'sh2', date: new Date(Date.now() - 86400000).toISOString().split('T')[0], topic: 'The Future of Space Tourism', status: 'published', createdAt: new Date(Date.now() - 86400000).toISOString(), updatedAt: new Date(Date.now() - 86400000).toISOString() }, { id: 'sh3', date: new Date(Date.now() - 172800000).toISOString().split('T')[0], topic: 'Quantum Computing Explained Simply', status: 'ready', createdAt: new Date(Date.now() - 172800000).toISOString(), updatedAt: new Date(Date.now() - 172800000).toISOString() }])
      setStatsCount({ week: 2, month: 5 })
    } else {
      // Reload real data from localStorage
      setReminderData(null)
      const savedVideo = lsGet<VideoData | null>(LS_CURRENT_VIDEO, null)
      setVideoData(savedVideo)
      const savedPublish = lsGet<PublishData | null>(LS_PUBLISH_RESULT, null)
      setPublishData(savedPublish)
      setHistory(lsGet<HistoryItem[]>(LS_HISTORY, []))
      setActivities(lsGet<ActivityItem[]>(LS_ACTIVITIES, []))
      if (savedPublish) setPipelineStatus('published')
      else if (savedVideo) setPipelineStatus('ready')
      else setPipelineStatus('awaiting')
    }
  }, [sampleMode])

  // Add activity helper
  const addActivity = useCallback((action: string, type: ActivityItem['type']) => {
    const item: ActivityItem = {
      id: Date.now().toString(),
      action,
      timestamp: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      type,
    }
    setActivities(prev => {
      const next = [item, ...prev].slice(0, 20)
      lsSet(LS_ACTIVITIES, next)
      return next
    })
  }, [])

  // Trigger Reminder
  const handleTriggerReminder = useCallback(async () => {
    setReminderLoading(true)
    setActiveAgentId(REMINDER_AGENT_ID)
    const result = await callAIAgent('Send me a daily reminder to submit my video idea for today.', REMINDER_AGENT_ID)
    if (result.success) {
      const data = parseAgentResult(result)
      setReminderData({
        reminder_title: data?.reminder_title ?? 'Daily Reminder',
        reminder_message: data?.reminder_message ?? 'Time to submit your video idea!',
        date: data?.date ?? new Date().toISOString().split('T')[0],
      })
      addActivity(`Reminder: ${data?.reminder_title ?? 'Daily Reminder'}`, 'reminder')
    }
    setReminderLoading(false)
    setActiveAgentId(null)
  }, [addActivity])

  // Generate Video
  const handleGenerateVideo = useCallback(async (topic: string, notes: string) => {
    setIsGenerating(true)
    setGenError(null)
    setPipelineStatus('generating')
    setActiveAgentId(VIDEO_GEN_AGENT_ID)
    setCurrentTopic(topic)
    setCurrentNotes(notes)
    lsSet(LS_CURRENT_IDEA, { topic, notes })
    setPublishData(null)
    lsSet(LS_PUBLISH_RESULT, null)

    // Create history item
    const historyItem: HistoryItem = {
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      topic,
      notes,
      status: 'generating',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    // Simulate progress stages
    let stageIdx = 0
    setGenerationStage(GENERATION_STAGES[0])
    const stageInterval = setInterval(() => {
      stageIdx++
      if (stageIdx < GENERATION_STAGES.length) {
        setGenerationStage(GENERATION_STAGES[stageIdx])
      }
    }, 4000)

    const message = notes
      ? `Create a video about: ${topic}\n\nAdditional notes: ${notes}`
      : `Create a video about: ${topic}`
    const result = await callAIAgent(message, VIDEO_GEN_AGENT_ID)
    clearInterval(stageInterval)

    if (result.success) {
      const data = parseAgentResult(result)
      const vd: VideoData = {
        title: data?.title ?? topic,
        description: data?.description ?? '',
        tags: Array.isArray(data?.tags) ? data.tags : [],
        video_url: data?.video_url ?? '',
        duration_estimate: data?.duration_estimate ?? '',
        thumbnail_suggestion: data?.thumbnail_suggestion ?? '',
        script: Array.isArray(data?.script) ? data.script : [],
      }
      setVideoData(vd)
      lsSet(LS_CURRENT_VIDEO, vd)
      setPipelineStatus('ready')
      historyItem.status = 'ready'
      historyItem.videoData = vd
      historyItem.updatedAt = new Date().toISOString()
      addActivity(`Video generated: ${vd.title}`, 'generate')
      setActiveSection('preview')
    } else {
      setGenError(result.error ?? 'Failed to generate video. Please try again.')
      setPipelineStatus('awaiting')
      historyItem.status = 'failed'
      historyItem.updatedAt = new Date().toISOString()
      addActivity(`Generation failed for: ${topic}`, 'generate')
    }

    setHistory(prev => {
      const next = [historyItem, ...prev]
      lsSet(LS_HISTORY, next)
      return next
    })
    setIsGenerating(false)
    setGenerationStage('')
    setActiveAgentId(null)
  }, [addActivity])

  // Regenerate
  const handleRegenerate = useCallback(() => {
    if (currentTopic) {
      handleGenerateVideo(currentTopic, currentNotes)
    }
  }, [currentTopic, currentNotes, handleGenerateVideo])

  // Publish
  const handlePublish = useCallback(async (title: string, description: string, tags: string[]) => {
    setIsPublishing(true)
    setPublishError(null)
    setActiveAgentId(YOUTUBE_PUB_AGENT_ID)
    const channelConfig = lsGet<{ channelUrl?: string; channelName?: string; email?: string } | null>(LS_YOUTUBE_CHANNEL, null)
    const channelInfo = channelConfig
      ? `, channel_url: "${channelConfig.channelUrl}", channel_name: "${channelConfig.channelName}", account_email: "${channelConfig.email}"`
      : ''
    const message = `Publish video to YouTube with title: "${title}", description: "${description}", tags: ${JSON.stringify(tags)}${videoData?.video_url ? `, video_url: ${videoData.video_url}` : ''}${channelInfo}`
    const result = await callAIAgent(message, YOUTUBE_PUB_AGENT_ID)
    if (result.success) {
      const data = parseAgentResult(result)
      const pd: PublishData = {
        youtube_url: data?.youtube_url ?? '',
        upload_status: data?.upload_status ?? 'complete',
        published_at: data?.published_at ?? new Date().toISOString(),
        visibility: data?.visibility ?? 'public',
        video_id: data?.video_id ?? '',
        channel_name: data?.channel_name ?? '',
        warnings: Array.isArray(data?.warnings) ? data.warnings : [],
      }
      setPublishData(pd)
      lsSet(LS_PUBLISH_RESULT, pd)
      setPipelineStatus('published')
      addActivity(`Published: ${title}`, 'publish')
      // Update history
      setHistory(prev => {
        const updated = prev.map((h, i) => {
          if (i === 0 && (h.status === 'ready' || h.status === 'generating')) {
            return { ...h, status: 'published' as const, publishData: { youtube_url: pd.youtube_url, upload_status: pd.upload_status, published_at: pd.published_at, video_id: pd.video_id }, updatedAt: new Date().toISOString() }
          }
          return h
        })
        lsSet(LS_HISTORY, updated)
        return updated
      })
      // Update stats
      setStatsCount(prev => ({ week: prev.week + 1, month: prev.month + 1 }))
    } else {
      setPublishError(result.error ?? 'Failed to publish. Please try again.')
      addActivity(`Publish failed for: ${title}`, 'publish')
    }
    setIsPublishing(false)
    setActiveAgentId(null)
  }, [videoData, addActivity])

  // History actions
  const handleClearHistory = useCallback(() => {
    setHistory([])
    lsSet(LS_HISTORY, [])
    setStatsCount({ week: 0, month: 0 })
  }, [])

  const handleViewHistoryItem = useCallback((item: HistoryItem) => {
    if (item.videoData) {
      setVideoData(item.videoData)
      if (item.publishData) {
        setPublishData({
          youtube_url: item.publishData.youtube_url ?? '',
          upload_status: item.publishData.upload_status ?? '',
          published_at: item.publishData.published_at ?? '',
          visibility: '',
          video_id: item.publishData.video_id ?? '',
          channel_name: '',
          warnings: [],
        })
      } else {
        setPublishData(null)
      }
      setActiveSection('preview')
    }
  }, [])

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar */}
        <aside className="w-64 bg-card border-r-2 border-border flex flex-col flex-shrink-0 h-screen sticky top-0">
          <div className="p-6 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center">
                <FiVideo className="w-5 h-5 text-accent-foreground" />
              </div>
              <div>
                <h1 className="font-serif font-bold text-foreground tracking-tight text-lg leading-tight">Video Creator</h1>
                <p className="text-xs text-muted-foreground">AI-Powered Studio</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const isActive = activeSection === item.key
              return (
                <button
                  key={item.key}
                  onClick={() => setActiveSection(item.key)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all ${isActive ? 'bg-accent text-accent-foreground font-semibold shadow-md shadow-accent/20' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {item.label}
                </button>
              )
            })}
          </nav>

          {/* Agent Status */}
          <div className="p-4 border-t border-border">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Agents</p>
            <div className="space-y-2">
              {AGENTS.map((agent) => (
                <div key={agent.id} className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-accent animate-pulse' : 'bg-muted-foreground/30'}`} />
                  <div className="min-w-0">
                    <p className="text-xs text-foreground truncate">{agent.name}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{agent.purpose}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-h-screen">
          {/* Header */}
          <header className="h-16 border-b-2 border-border flex items-center justify-between px-6 bg-card/50 backdrop-blur-sm sticky top-0 z-10 flex-shrink-0">
            <div className="flex items-center gap-3">
              <h2 className="text-base font-semibold tracking-tight">
                {NAV_ITEMS.find(n => n.key === activeSection)?.label ?? 'Dashboard'}
              </h2>
              {activeAgentId && (
                <Badge variant="secondary" className="rounded-lg text-xs flex items-center gap-1">
                  <FiLoader className="w-3 h-3 animate-spin" />
                  Processing
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-4">
              <span className="text-xs text-muted-foreground hidden md:block">{currentDate}</span>
              <Separator orientation="vertical" className="h-6" />
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Sample Data</span>
                <Switch checked={sampleMode} onCheckedChange={setSampleMode} />
              </div>
            </div>
          </header>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-6 lg:p-8 max-w-6xl mx-auto w-full">
              {activeSection === 'dashboard' && (
                <DashboardSection
                  onNavigate={setActiveSection}
                  reminderData={reminderData}
                  pipelineStatus={pipelineStatus}
                  onTriggerReminder={handleTriggerReminder}
                  reminderLoading={reminderLoading}
                  activities={activities}
                  statsCount={statsCount}
                />
              )}
              {activeSection === 'submit' && (
                <SubmitIdeaSection
                  onSubmit={handleGenerateVideo}
                  isGenerating={isGenerating}
                  generationStage={generationStage}
                  error={genError}
                />
              )}
              {activeSection === 'preview' && (
                <VideoPreviewSection
                  videoData={videoData}
                  publishData={publishData}
                  onRegenerate={handleRegenerate}
                  onPublish={handlePublish}
                  isRegenerating={isGenerating}
                  isPublishing={isPublishing}
                  publishError={publishError}
                />
              )}
              {activeSection === 'history' && (
                <HistorySection
                  history={history}
                  onClearHistory={handleClearHistory}
                  onViewVideo={handleViewHistoryItem}
                />
              )}
              {activeSection === 'youtube' && (
                <YouTubeChannelSection />
              )}
              {activeSection === 'schedules' && (
                <ScheduleSection />
              )}
            </div>
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
