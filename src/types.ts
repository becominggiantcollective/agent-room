export type AgentStatus = 'working' | 'waiting' | 'blocked' | 'idle' | 'watching'

export type AgentSource = 'cursor' | 'grok' | 'sample'

export type PendingApproval = {
  id: string
  summary: string
  risk: 'low' | 'medium' | 'high'
  createdAt: string
}

export type Agent = {
  id: string
  name: string
  role: string
  status: AgentStatus
  task: string
  updatedAt: string
  source?: AgentSource
  tokensWeek?: number
  pendingApproval?: PendingApproval
}

export type Team = {
  id: string
  name: string
  wing: string
  tagline: string
  hue: string
  accent: string
  source: AgentSource
  map: { x: number; y: number; w: number; h: number }
  agents: Agent[]
}

export type UsageSlice = {
  id: string
  label: string
  used: number
  /** Share of the weekly total, 0–100 */
  sharePct?: number
  children?: UsageSlice[]
}

export type UsageWeek = {
  used: number
  limit: number
  /** Prefer "tokens"; fall back to "credits" when that is the only signal */
  unit: 'tokens' | 'credits' | string
  resetsAt: string
  byTeam: UsageSlice[]
}

export type FeedHealth = 'live' | 'mock' | 'missing_config' | 'error'

export type FeedStatus = {
  cursor: FeedHealth
  grok: FeedHealth
  detail?: {
    cursor?: string
    grok?: string
  }
}

export type CampusSnapshot = {
  campusName: string
  weekLabel: string
  /** True when any feed fell back to sample data */
  sampleMode: boolean
  feeds: FeedStatus
  teams: Team[]
  usage: UsageWeek
}

export type ApprovalDecision = 'approve' | 'reject'
