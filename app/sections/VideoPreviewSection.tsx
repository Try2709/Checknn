'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FiPlay, FiVideo, FiTag, FiEdit3, FiRefreshCw, FiLoader, FiChevronDown, FiChevronRight, FiX, FiClock, FiCheckCircle, FiAlertCircle, FiExternalLink } from 'react-icons/fi'
import { RiYoutubeFill } from 'react-icons/ri'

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

interface VideoPreviewProps {
  videoData: VideoData | null
  publishData: PublishData | null
  onRegenerate: () => void
  onPublish: (title: string, description: string, tags: string[]) => Promise<void>
  isRegenerating: boolean
  isPublishing: boolean
  publishError: string | null
}

export default function VideoPreviewSection({
  videoData,
  publishData,
  onRegenerate,
  onPublish,
  isRegenerating,
  isPublishing,
  publishError,
}: VideoPreviewProps) {
  const [editTitle, setEditTitle] = useState(videoData?.title ?? '')
  const [editDesc, setEditDesc] = useState(videoData?.description ?? '')
  const [editTags, setEditTags] = useState<string[]>(Array.isArray(videoData?.tags) ? videoData.tags : [])
  const [newTag, setNewTag] = useState('')
  const [scriptExpanded, setScriptExpanded] = useState(false)

  React.useEffect(() => {
    if (videoData) {
      setEditTitle(videoData.title ?? '')
      setEditDesc(videoData.description ?? '')
      setEditTags(Array.isArray(videoData.tags) ? videoData.tags : [])
    }
  }, [videoData])

  const addTag = () => {
    if (newTag.trim() && !editTags.includes(newTag.trim())) {
      setEditTags(prev => [...prev, newTag.trim()])
      setNewTag('')
    }
  }

  const removeTag = (tag: string) => {
    setEditTags(prev => prev.filter(t => t !== tag))
  }

  if (!videoData) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
          <FiVideo className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold tracking-tight mb-2">No Video Generated Yet</h3>
        <p className="text-sm text-muted-foreground max-w-sm">
          Submit an idea first to generate a video. Your video preview will appear here.
        </p>
      </div>
    )
  }

  const scenes = Array.isArray(videoData?.script) ? videoData.script : []

  return (
    <div className="space-y-6">
      {/* Publish Status Banner */}
      {publishData?.youtube_url && (
        <Card className="border-2 border-green-500/30 bg-green-500/5 shadow-lg">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FiCheckCircle className="w-5 h-5 text-green-500" />
              <div>
                <p className="text-sm font-semibold text-green-400">Published to YouTube</p>
                <p className="text-xs text-muted-foreground">
                  {publishData.channel_name ? `Channel: ${publishData.channel_name}` : ''}
                  {publishData.published_at ? ` | ${publishData.published_at}` : ''}
                </p>
              </div>
            </div>
            <a
              href={publishData.youtube_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 text-white rounded-xl text-xs font-semibold hover:bg-red-700 transition-colors"
            >
              <RiYoutubeFill className="w-4 h-4" />
              Watch on YouTube
              <FiExternalLink className="w-3 h-3" />
            </a>
          </CardContent>
        </Card>
      )}

      {publishData && Array.isArray(publishData?.warnings) && publishData.warnings.length > 0 && (
        <div className="flex items-start gap-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
          <FiAlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-amber-400">
            {publishData.warnings.map((w, i) => (
              <p key={i}>{w}</p>
            ))}
          </div>
        </div>
      )}

      {/* Video Preview + Info */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Video Player Area */}
        <div className="lg:col-span-3">
          <Card className="shadow-xl border-2 overflow-hidden">
            <div className="relative aspect-video bg-gradient-to-br from-muted to-secondary flex items-center justify-center">
              {videoData.video_url && videoData.video_url !== 'sample string' ? (
                <video
                  src={videoData.video_url}
                  controls
                  className="w-full h-full object-cover"
                  poster=""
                />
              ) : (
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center mx-auto mb-3">
                    <FiPlay className="w-7 h-7 text-accent ml-1" />
                  </div>
                  <p className="text-sm text-muted-foreground">Video Preview</p>
                  {videoData.thumbnail_suggestion && (
                    <p className="text-xs text-muted-foreground mt-2 max-w-xs mx-auto">
                      Thumbnail: {videoData.thumbnail_suggestion}
                    </p>
                  )}
                </div>
              )}
              {videoData.duration_estimate && (
                <Badge className="absolute bottom-3 right-3 bg-black/70 text-white border-0 rounded-lg">
                  <FiClock className="w-3 h-3 mr-1" />
                  {videoData.duration_estimate}
                </Badge>
              )}
            </div>
          </Card>
        </div>

        {/* Editable Metadata */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="shadow-lg border-2">
            <CardContent className="p-5 space-y-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1">
                  <FiEdit3 className="w-3 h-3" /> Title
                </Label>
                <Input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="rounded-xl bg-input border-border"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Description</Label>
                <Textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows={4}
                  className="rounded-xl bg-input border-border resize-none text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1">
                  <FiTag className="w-3 h-3" /> Tags
                </Label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {editTags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="rounded-lg px-2 py-0.5 text-xs flex items-center gap-1">
                      {tag}
                      <button onClick={() => removeTag(tag)} className="hover:text-destructive">
                        <FiX className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addTag()}
                    placeholder="Add tag..."
                    className="rounded-xl bg-input border-border text-sm h-8"
                  />
                  <Button variant="outline" size="sm" onClick={addTag} className="rounded-xl h-8 text-xs">
                    Add
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={onRegenerate}
              disabled={isRegenerating || isPublishing}
              className="flex-1 rounded-xl"
            >
              {isRegenerating ? (
                <FiLoader className="w-4 h-4 animate-spin mr-1.5" />
              ) : (
                <FiRefreshCw className="w-4 h-4 mr-1.5" />
              )}
              Regenerate
            </Button>
            <Button
              onClick={() => onPublish(editTitle, editDesc, editTags)}
              disabled={isPublishing || isRegenerating}
              className="flex-1 rounded-xl bg-red-600 text-white hover:bg-red-700"
            >
              {isPublishing ? (
                <FiLoader className="w-4 h-4 animate-spin mr-1.5" />
              ) : (
                <RiYoutubeFill className="w-4 h-4 mr-1.5" />
              )}
              Publish Now
            </Button>
          </div>

          {publishError && (
            <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-xl">
              <FiAlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
              <p className="text-sm text-destructive">{publishError}</p>
            </div>
          )}

          {!publishData && (
            <div className="flex items-center gap-2 p-3 bg-accent/5 border border-accent/20 rounded-xl">
              <FiClock className="w-4 h-4 text-accent" />
              <p className="text-xs text-muted-foreground">Scheduled for 8:00 PM IST auto-publish</p>
            </div>
          )}
        </div>
      </div>

      {/* Script Viewer */}
      <Card className="shadow-lg border-2">
        <CardHeader className="pb-0">
          <button
            onClick={() => setScriptExpanded(!scriptExpanded)}
            className="flex items-center justify-between w-full"
          >
            <CardTitle className="text-base font-semibold tracking-tight">
              Video Script ({scenes.length} scenes)
            </CardTitle>
            {scriptExpanded ? (
              <FiChevronDown className="w-5 h-5 text-muted-foreground" />
            ) : (
              <FiChevronRight className="w-5 h-5 text-muted-foreground" />
            )}
          </button>
        </CardHeader>
        {scriptExpanded && (
          <CardContent className="pt-4">
            <ScrollArea className="max-h-96">
              <div className="space-y-4">
                {scenes.map((scene) => (
                  <div key={scene.scene_number} className="p-4 bg-muted/30 rounded-xl border border-border/50">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="secondary" className="rounded-lg text-xs">
                        Scene {scene.scene_number}
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Narration</p>
                        <p className="text-sm text-foreground">{scene.narration}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Visual</p>
                        <p className="text-sm text-muted-foreground">{scene.visual_description}</p>
                      </div>
                    </div>
                  </div>
                ))}
                {scenes.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">No script scenes available.</p>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        )}
      </Card>
    </div>
  )
}
