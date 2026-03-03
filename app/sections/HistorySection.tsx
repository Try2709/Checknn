'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FiVideo, FiCalendar, FiExternalLink, FiSearch, FiFilter, FiTrash2 } from 'react-icons/fi'
import { RiYoutubeFill } from 'react-icons/ri'

interface HistoryItem {
  id: string
  date: string
  topic: string
  notes?: string
  status: 'pending' | 'generating' | 'ready' | 'published' | 'failed'
  videoData?: {
    title: string
    description: string
    tags: string[]
    video_url: string
    duration_estimate: string
    thumbnail_suggestion: string
    script: any[]
  }
  publishData?: {
    youtube_url: string
    upload_status: string
    published_at: string
    video_id: string
  }
  createdAt: string
  updatedAt: string
}

interface HistoryProps {
  history: HistoryItem[]
  onClearHistory: () => void
  onViewVideo: (item: HistoryItem) => void
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
  generating: { label: 'Generating', className: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  ready: { label: 'Ready', className: 'bg-green-500/20 text-green-400 border-green-500/30' },
  published: { label: 'Published', className: 'bg-green-600/20 text-green-400 border-green-600/30' },
  failed: { label: 'Failed', className: 'bg-red-500/20 text-red-400 border-red-500/30' },
}

export default function HistorySection({
  history,
  onClearHistory,
  onViewVideo,
}: HistoryProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const filteredHistory = history.filter((item) => {
    const matchesSearch = !searchQuery || (item.topic ?? '').toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const filterButtons = [
    { key: 'all', label: 'All' },
    { key: 'published', label: 'Published' },
    { key: 'ready', label: 'Ready' },
    { key: 'pending', label: 'Pending' },
    { key: 'failed', label: 'Failed' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-serif font-bold tracking-tight">History</h2>
          <p className="text-sm text-muted-foreground mt-1">{history.length} total submissions</p>
        </div>
        {history.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={onClearHistory}
            className="rounded-xl text-xs text-destructive hover:text-destructive"
          >
            <FiTrash2 className="w-3 h-3 mr-1" />
            Clear All
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search topics..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 rounded-xl bg-input border-border"
          />
        </div>
        <div className="flex gap-1.5">
          {filterButtons.map((fb) => (
            <Button
              key={fb.key}
              variant={statusFilter === fb.key ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter(fb.key)}
              className={`rounded-xl text-xs ${statusFilter === fb.key ? 'bg-accent text-accent-foreground' : ''}`}
            >
              {fb.label}
            </Button>
          ))}
        </div>
      </div>

      {/* History List */}
      {filteredHistory.length === 0 ? (
        <Card className="shadow-lg">
          <CardContent className="py-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
              <FiVideo className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold tracking-tight mb-2">
              {history.length === 0 ? 'No Videos Yet' : 'No Matching Results'}
            </h3>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              {history.length === 0
                ? 'Submit your first idea to get started! Your video history will appear here.'
                : 'Try adjusting your search or filter criteria.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="max-h-[600px]">
          <div className="space-y-3">
            {filteredHistory.map((item) => {
              const statusConf = STATUS_CONFIG[item.status] ?? STATUS_CONFIG.pending
              return (
                <Card key={item.id} className="shadow-md hover:shadow-lg transition-shadow cursor-pointer border-2" onClick={() => onViewVideo(item)}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge className={`rounded-lg text-xs border ${statusConf.className}`}>
                            {statusConf.label}
                          </Badge>
                          <span className="text-xs text-muted-foreground font-mono flex items-center gap-1">
                            <FiCalendar className="w-3 h-3" />
                            {item.date || item.createdAt?.split('T')[0] || 'Unknown'}
                          </span>
                        </div>
                        <h4 className="font-semibold tracking-tight text-foreground truncate">
                          {item.videoData?.title ?? item.topic}
                        </h4>
                        <p className="text-xs text-muted-foreground mt-1 truncate">
                          {item.topic}
                        </p>
                        {item.videoData?.duration_estimate && (
                          <span className="text-xs text-muted-foreground">Duration: {item.videoData.duration_estimate}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {item.publishData?.youtube_url && (
                          <a
                            href={item.publishData.youtube_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1 px-2 py-1 bg-red-600/20 text-red-400 rounded-lg text-xs hover:bg-red-600/30 transition-colors"
                          >
                            <RiYoutubeFill className="w-3.5 h-3.5" />
                            <FiExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </ScrollArea>
      )}
    </div>
  )
}
