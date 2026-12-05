/**
 * Grok Bot adapter — setup pitch: repo/link + API key + connections.
 *
 * Live path calls GROK_BOT_BASE_URL (your bridge or Bot management endpoint)
 * with GROK_BOT_API_KEY. Optional GROK_SETUP_REPO + GROK_CONNECTIONS mirror
 * the original campus setup flow (repo link + connectors).
 *
 * There is no single public “list my Grok Bots” API for third-party UIs yet;
 * point GROK_BOT_BASE_URL at an endpoint that returns { bots: [...] }.
 */
import type { Agent, AgentStatus, Team } from '../types'
import type { LiveEnv } from './env'
import { layoutMaps } from './usage'
import type { AdapterResult } from './types'

type GrokBotRow = {
  id?: string
  name?: string
  role?: string
  status?: string
  task?: string
  updatedAt?: string
  pendingApproval?: {
    id: string
    summary: string
    risk?: 'low' | 'medium' | 'high'
    createdAt?: string
  }
  tokensWeek?: number
  connections?: string[]
}

function mapStatus(raw?: string): AgentStatus {
  const s = (raw ?? '').toLowerCase()
  if (s.includes('work') || s.includes('run') || s.includes('active')) return 'working'
  if (s.includes('wait')) return 'waiting'
  if (s.includes('block') || s.includes('error')) return 'blocked'
  if (s.includes('watch')) return 'watching'
  if (s.includes('idle')) return 'idle'
  return 'working'
}

export async function fetchGrokFeed(env: LiveEnv): Promise<AdapterResult> {
  const missing: string[] = []
  if (!env.grokBotApiKey) missing.push('GROK_BOT_API_KEY')
  if (!env.grokBotBaseUrl) missing.push('GROK_BOT_BASE_URL')

  if (missing.length) {
    return {
      teams: [],
      usageParts: [],
      health: 'missing_config',
      detail: `Set ${missing.join(' + ')} (setup: repo/link → key → connections)`,
    }
  }

  const base = env.grokBotBaseUrl!
  const headers = {
    Authorization: `Bearer ${env.grokBotApiKey}`,
    Accept: 'application/json',
    'Content-Type': 'application/json',
  }

  try {
    const qs = new URLSearchParams()
    if (env.grokSetupRepo) qs.set('repo', env.grokSetupRepo)
    if (env.grokConnections) qs.set('connections', env.grokConnections)
    const url = `${base}/bots${qs.toString() ? `?${qs}` : ''}`

    const res = await fetch(url, { headers })
    if (!res.ok) {
      return {
        teams: [],
        usageParts: [],
        health: 'error',
        detail: `${url} → HTTP ${res.status}`,
      }
    }

    const body = (await res.json()) as { bots?: GrokBotRow[]; items?: GrokBotRow[] } | GrokBotRow[]
    const rows = Array.isArray(body) ? body : body.bots ?? body.items ?? []

    if (rows.length === 0) {
      return {
        teams: [],
        usageParts: [],
        health: 'live',
        detail: `Grok connected${env.grokSetupRepo ? ` · repo ${env.grokSetupRepo}` : ''} — no bots returned`,
      }
    }

    const maps = layoutMaps(2)
    const agents: Agent[] = rows.slice(0, 12).map((row, i) => ({
      id: row.id ?? `grok-${i}`,
      name: row.name ?? `Bot ${i + 1}`,
      role: row.role ?? 'Grok Bot',
      status: mapStatus(row.status),
      task: row.task ?? 'Routine running',
      updatedAt: row.updatedAt ?? 'just now',
      source: 'grok' as const,
      tokensWeek: row.tokensWeek ?? 10_000 + (rows.length - i) * 2_000,
      pendingApproval: row.pendingApproval
        ? {
            id: row.pendingApproval.id,
            summary: row.pendingApproval.summary,
            risk: row.pendingApproval.risk ?? 'medium',
            createdAt: row.pendingApproval.createdAt ?? 'just now',
          }
        : undefined,
    }))

    const connHint = env.grokConnections
      ? ` · connections configured`
      : ''
    const team: Team = {
      id: 'grok-live',
      name: 'Grok Bots',
      wing: 'Grok · Live',
      tagline: env.grokSetupRepo
        ? `Repo ${env.grokSetupRepo}${connHint}`
        : `Key + connections${connHint}`,
      hue: '#2a2f1a',
      accent: '#F0B45A',
      source: 'grok',
      map: maps[1] ?? maps[0]!,
      agents,
    }

    const used = agents.reduce((s, a) => s + (a.tokensWeek ?? 0), 0)
    return {
      teams: [team],
      usageParts: [
        {
          teamId: team.id,
          teamLabel: team.name,
          used,
          bots: agents.map((a) => ({
            id: a.id,
            label: a.name,
            used: a.tokensWeek ?? 0,
          })),
        },
      ],
      health: 'live',
      detail: `Loaded ${agents.length} Grok bots`,
    }
  } catch (err) {
    return {
      teams: [],
      usageParts: [],
      health: 'error',
      detail: err instanceof Error ? err.message : 'Grok fetch failed',
    }
  }
}
