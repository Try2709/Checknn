'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  FiLink,
  FiLock,
  FiUser,
  FiCheckCircle,
  FiAlertCircle,
  FiSave,
  FiEye,
  FiEyeOff,
  FiExternalLink,
  FiTrash2,
  FiShield,
  FiInfo,
} from 'react-icons/fi'
import { RiYoutubeFill } from 'react-icons/ri'

const LS_YOUTUBE_CHANNEL = 'videoCreator_youtubeChannel'

export interface YouTubeChannelConfig {
  channelUrl: string
  channelName: string
  email: string
  apiKey: string
  isConnected: boolean
  connectedAt: string
}

interface YouTubeChannelProps {
  onChannelSaved?: (config: YouTubeChannelConfig) => void
}

function lsGet<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const v = localStorage.getItem(key)
    return v ? JSON.parse(v) : fallback
  } catch {
    return fallback
  }
}

function lsSet(key: string, value: unknown) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

export default function YouTubeChannelSection({ onChannelSaved }: YouTubeChannelProps) {
  const [channelUrl, setChannelUrl] = useState('')
  const [channelName, setChannelName] = useState('')
  const [email, setEmail] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [showApiKey, setShowApiKey] = useState(false)
  const [savedConfig, setSavedConfig] = useState<YouTubeChannelConfig | null>(null)
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    const saved = lsGet<YouTubeChannelConfig | null>(LS_YOUTUBE_CHANNEL, null)
    if (saved) {
      setSavedConfig(saved)
      setChannelUrl(saved.channelUrl)
      setChannelName(saved.channelName)
      setEmail(saved.email)
      setApiKey(saved.apiKey)
    }
  }, [])

  const validateUrl = (url: string): boolean => {
    if (!url.trim()) return false
    const patterns = [
      /^https?:\/\/(www\.)?youtube\.com\/(channel|c|@)/i,
      /^https?:\/\/(www\.)?youtube\.com\/user\//i,
      /^@[\w.-]+$/,
      /^https?:\/\/youtube\.com\/@/i,
    ]
    return patterns.some((p) => p.test(url.trim()))
  }

  const handleSave = () => {
    setStatusMsg(null)

    if (!channelUrl.trim()) {
      setStatusMsg({ type: 'error', text: 'Channel URL or handle is required.' })
      return
    }

    if (!channelName.trim()) {
      setStatusMsg({ type: 'error', text: 'Channel name is required.' })
      return
    }

    if (!email.trim()) {
      setStatusMsg({ type: 'error', text: 'Email address is required.' })
      return
    }

    if (!validateUrl(channelUrl) && !channelUrl.startsWith('@')) {
      setStatusMsg({
        type: 'error',
        text: 'Please enter a valid YouTube channel URL (e.g. https://youtube.com/@yourchannel) or handle (e.g. @yourchannel).',
      })
      return
    }

    const config: YouTubeChannelConfig = {
      channelUrl: channelUrl.trim(),
      channelName: channelName.trim(),
      email: email.trim(),
      apiKey: apiKey.trim(),
      isConnected: true,
      connectedAt: new Date().toISOString(),
    }

    lsSet(LS_YOUTUBE_CHANNEL, config)
    setSavedConfig(config)
    setIsEditing(false)
    setStatusMsg({ type: 'success', text: 'YouTube channel configuration saved successfully.' })
    onChannelSaved?.(config)
  }

  const handleDisconnect = () => {
    localStorage.removeItem(LS_YOUTUBE_CHANNEL)
    setSavedConfig(null)
    setChannelUrl('')
    setChannelName('')
    setEmail('')
    setApiKey('')
    setIsEditing(false)
    setStatusMsg({ type: 'success', text: 'YouTube channel disconnected.' })
  }

  const isConfigured = savedConfig?.isConnected && !isEditing

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h2 className="text-2xl font-serif font-bold tracking-tight text-foreground">YouTube Channel</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Connect your YouTube channel to enable automatic video publishing.
        </p>
      </div>

      {/* Status Messages */}
      {statusMsg && (
        <div
          className={`flex items-start gap-2 p-3 rounded-xl border ${
            statusMsg.type === 'success'
              ? 'bg-green-500/10 border-green-500/20'
              : 'bg-destructive/10 border-destructive/20'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <FiCheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
          ) : (
            <FiAlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
          )}
          <p className={`text-sm ${statusMsg.type === 'success' ? 'text-green-400' : 'text-destructive'}`}>
            {statusMsg.text}
          </p>
        </div>
      )}

      {/* Connected Channel Card */}
      {isConfigured && savedConfig && (
        <Card className="shadow-xl border-2 border-red-500/20 bg-gradient-to-br from-red-500/5 to-transparent">
          <CardContent className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-red-600/20 flex items-center justify-center flex-shrink-0">
                  <RiYoutubeFill className="w-7 h-7 text-red-500" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold tracking-tight text-foreground text-lg">{savedConfig.channelName}</h3>
                    <Badge className="bg-green-500/20 text-green-400 border-green-500/30 rounded-lg text-xs">
                      <FiCheckCircle className="w-3 h-3 mr-1" />
                      Connected
                    </Badge>
                  </div>
                  <a
                    href={savedConfig.channelUrl.startsWith('http') ? savedConfig.channelUrl : `https://youtube.com/${savedConfig.channelUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-muted-foreground hover:text-accent transition-colors flex items-center gap-1"
                  >
                    {savedConfig.channelUrl}
                    <FiExternalLink className="w-3 h-3" />
                  </a>
                  <p className="text-xs text-muted-foreground mt-1">
                    {savedConfig.email}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Connected on {new Date(savedConfig.connectedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditing(true)}
                  className="rounded-xl text-xs"
                >
                  Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDisconnect}
                  className="rounded-xl text-xs text-destructive hover:text-destructive"
                >
                  <FiTrash2 className="w-3 h-3 mr-1" />
                  Disconnect
                </Button>
              </div>
            </div>

            <Separator className="my-4" />

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-muted/30 rounded-xl">
                <p className="text-xs text-muted-foreground mb-0.5">API Key</p>
                <p className="text-sm text-foreground font-mono">
                  {savedConfig.apiKey ? '****' + savedConfig.apiKey.slice(-4) : 'Not set'}
                </p>
              </div>
              <div className="p-3 bg-muted/30 rounded-xl">
                <p className="text-xs text-muted-foreground mb-0.5">Auto-Publish</p>
                <p className="text-sm text-foreground">Daily at 8:00 PM IST</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Configuration Form */}
      {(!isConfigured || isEditing) && (
        <Card className="shadow-xl border-2">
          <CardHeader>
            <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
              <RiYoutubeFill className="w-5 h-5 text-red-500" />
              {isEditing ? 'Edit Channel Configuration' : 'Connect Your YouTube Channel'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Channel URL */}
            <div className="space-y-2">
              <Label htmlFor="channelUrl" className="text-sm font-medium flex items-center gap-1.5">
                <FiLink className="w-3.5 h-3.5 text-muted-foreground" />
                Channel URL or Handle *
              </Label>
              <Input
                id="channelUrl"
                placeholder="https://youtube.com/@yourchannel or @yourchannel"
                value={channelUrl}
                onChange={(e) => setChannelUrl(e.target.value)}
                className="rounded-xl bg-input border-border text-foreground placeholder:text-muted-foreground h-11"
              />
              <p className="text-xs text-muted-foreground">
                Enter your full YouTube channel URL or channel handle (e.g. @yourchannel)
              </p>
            </div>

            {/* Channel Name */}
            <div className="space-y-2">
              <Label htmlFor="channelName" className="text-sm font-medium flex items-center gap-1.5">
                <RiYoutubeFill className="w-3.5 h-3.5 text-muted-foreground" />
                Channel Name *
              </Label>
              <Input
                id="channelName"
                placeholder="My Awesome Channel"
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                className="rounded-xl bg-input border-border text-foreground placeholder:text-muted-foreground h-11"
              />
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium flex items-center gap-1.5">
                <FiUser className="w-3.5 h-3.5 text-muted-foreground" />
                Google Account Email *
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="your.email@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-xl bg-input border-border text-foreground placeholder:text-muted-foreground h-11"
              />
              <p className="text-xs text-muted-foreground">
                The Google account email associated with your YouTube channel
              </p>
            </div>

            <Separator />

            {/* API Key */}
            <div className="space-y-2">
              <Label htmlFor="apiKey" className="text-sm font-medium flex items-center gap-1.5">
                <FiLock className="w-3.5 h-3.5 text-muted-foreground" />
                YouTube Data API Key (optional)
              </Label>
              <div className="relative">
                <Input
                  id="apiKey"
                  type={showApiKey ? 'text' : 'password'}
                  placeholder="AIzaSy..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="rounded-xl bg-input border-border text-foreground placeholder:text-muted-foreground h-11 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showApiKey ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Optional: Provide your YouTube Data API v3 key for direct publishing. The agent handles OAuth authentication separately.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-2">
              {isEditing && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsEditing(false)
                    if (savedConfig) {
                      setChannelUrl(savedConfig.channelUrl)
                      setChannelName(savedConfig.channelName)
                      setEmail(savedConfig.email)
                      setApiKey(savedConfig.apiKey)
                    }
                  }}
                  className="rounded-xl"
                >
                  Cancel
                </Button>
              )}
              <Button
                onClick={handleSave}
                className="flex-1 h-11 rounded-xl bg-red-600 text-white hover:bg-red-700 font-semibold shadow-lg shadow-red-600/20"
              >
                <FiSave className="w-4 h-4 mr-2" />
                {isEditing ? 'Update Channel' : 'Connect Channel'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="shadow-lg">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-accent/20 flex items-center justify-center flex-shrink-0">
                <FiShield className="w-4 h-4 text-accent" />
              </div>
              <div>
                <h4 className="text-sm font-semibold tracking-tight mb-1">Security</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Your credentials are stored locally on your device. API keys are never sent to third parties. The publishing agent handles OAuth authentication securely.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-accent/20 flex items-center justify-center flex-shrink-0">
                <FiInfo className="w-4 h-4 text-accent" />
              </div>
              <div>
                <h4 className="text-sm font-semibold tracking-tight mb-1">How Publishing Works</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  The YouTube Publisher Agent uses your channel details to publish videos daily at 8 PM IST. Videos are uploaded with the title, description, and tags generated by the Video Generation Agent.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
