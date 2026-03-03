'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { FiSend, FiVideo, FiLoader, FiAlertCircle, FiCheckCircle } from 'react-icons/fi'

interface SubmitIdeaProps {
  onSubmit: (topic: string, notes: string) => Promise<void>
  isGenerating: boolean
  generationStage: string
  error: string | null
}

const PROGRESS_STAGES = [
  'Analyzing your idea...',
  'Writing script...',
  'Generating scenes...',
  'Creating visuals...',
  'Rendering video...',
  'Finalizing...',
]

export default function SubmitIdeaSection({
  onSubmit,
  isGenerating,
  generationStage,
  error,
}: SubmitIdeaProps) {
  const [topic, setTopic] = useState('')
  const [notes, setNotes] = useState('')

  const handleSubmit = async () => {
    if (!topic.trim()) return
    await onSubmit(topic.trim(), notes.trim())
  }

  const currentStageIndex = PROGRESS_STAGES.indexOf(generationStage)

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-serif font-bold tracking-tight text-foreground">Submit Your Idea</h2>
        <p className="text-sm text-muted-foreground mt-2">
          Enter a topic or concept and our AI will generate a complete video with script, visuals, and more.
        </p>
      </div>

      <Card className="shadow-xl border-2">
        <CardHeader>
          <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
            <FiVideo className="w-4 h-4 text-accent" />
            Video Topic
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="topic" className="text-sm font-medium">Topic / Idea *</Label>
            <Input
              id="topic"
              placeholder="e.g. The Future of AI in Healthcare"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              disabled={isGenerating}
              className="rounded-xl bg-input border-border text-foreground placeholder:text-muted-foreground h-12 text-base"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes" className="text-sm font-medium">Additional Notes (optional)</Label>
            <Textarea
              id="notes"
              placeholder="Any specific angles, key points, or style preferences..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isGenerating}
              rows={4}
              className="rounded-xl bg-input border-border text-foreground placeholder:text-muted-foreground resize-none"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-xl">
              <FiAlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          <Button
            onClick={handleSubmit}
            disabled={isGenerating || !topic.trim()}
            className="w-full h-12 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 text-base font-semibold shadow-lg shadow-accent/20"
          >
            {isGenerating ? (
              <>
                <FiLoader className="w-4 h-4 animate-spin mr-2" />
                Generating...
              </>
            ) : (
              <>
                <FiSend className="w-4 h-4 mr-2" />
                Generate Video
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Generation Progress */}
      {isGenerating && (
        <Card className="shadow-xl border-2 border-accent/20">
          <CardContent className="p-6">
            <h3 className="text-sm font-semibold tracking-tight mb-4 text-foreground">Generation Progress</h3>
            <div className="space-y-3">
              {PROGRESS_STAGES.map((stage, i) => {
                const isActive = stage === generationStage
                const isDone = currentStageIndex > i
                return (
                  <div key={stage} className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 ${isDone ? 'bg-green-500/20 text-green-500' : isActive ? 'bg-accent/20 text-accent' : 'bg-muted text-muted-foreground'}`}>
                      {isDone ? (
                        <FiCheckCircle className="w-3.5 h-3.5" />
                      ) : isActive ? (
                        <FiLoader className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <span className="text-xs">{i + 1}</span>
                      )}
                    </div>
                    <span className={`text-sm ${isActive ? 'text-accent font-medium' : isDone ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {stage}
                    </span>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tips */}
      {!isGenerating && (
        <Card className="shadow-lg bg-muted/30">
          <CardContent className="p-5">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Tips for Great Videos</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="w-1 h-1 rounded-full bg-accent mt-2 flex-shrink-0" />
                Be specific about your topic - "AI in radiology diagnostics" works better than just "AI"
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1 h-1 rounded-full bg-accent mt-2 flex-shrink-0" />
                Add notes about tone, audience, or key points you want covered
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1 h-1 rounded-full bg-accent mt-2 flex-shrink-0" />
                Videos are generated daily and published at 8 PM IST automatically
              </li>
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
