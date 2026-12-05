/**
 * Cursor cloud-agent adapter.
 * Docs: https://cursor.com/docs/cloud-agent/api/endpoints
 * Auth: CURSOR_API_KEY (Bearer or Basic) from Cursor Dashboard → API Keys.
 */
import type { Agent, AgentStatus, Team } from '../types'
import type { LiveEnv } from './env'
import { layoutMaps } from './usage'
import type { AdapterResult } from './types'

type CursorAgentRow = {
  id?: string
  name?: string
  status?: string
  summary?: string
  latestRun?: { status?: string; summary?: string; updatedAt?: string }
  createdAt?: string
  updatedAt?: string
  url?: string
}

function mapStatus(raw?: string): AgentStatus {
  const s = (raw ?? '').toLowerCase()
  if (s.includes('run') || s.includes('active') || s.includes('progress')) return 'working'
  if (s.includes('wait') || s.includes('idle') && s.includes('queue')) return 'waiting'
  if (s.includes('error') || s.includes('fail') || s.includes('block')) return 'blocked'
  if (s.includes('watch')) return 'watching'
  if (s.includes('idle') || s.includes('expired') || s.includes('archiv')) return 'idle'
  return 'working'
}

function relative(iso?: string): string {
  if (!iso) return 'just now'
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return iso
  const mins = Math.max(0, Math.round((Date.now() - t) / 60_000))
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.round(mins / 60)
  return `${hrs}h ago`
}

export async function fetchCursorFeed(env: LiveEnv): Promise<AdapterResult> {
  if (!env.cursorApiKey) {
    return {
      teams: [],
      usageParts: [],
      health: 'missing_config',
      detail: 'Set CURSOR_API_KEY (Cursor Dashboard → API Keys)',
    }
  }

  const headers = {
    Authorization: `Bearer ${env.cursorApiKey}`,
    Accept: 'application/json',
  }

  try {
    // Prefer v1 list; fall back to v0 agents list used by many integrations.
    const endpoints = [`${env.cursorApiBase}/v1/agents`, `${env.cursorApiBase}/v0/agents`]
    let rows: CursorAgentRow[] = []
    let lastError = 'No agents endpoint responded'

    for (const url of endpoints) {
      const res = await fetch(url, { headers })
      if (!res.ok) {
        lastError = `${url} → HTTP ${res.status}`
        continue
      }
      const body = (await res.json()) as
        | { agents?: CursorAgentRow[]; items?: CursorAgentRow[] }
        | CursorAgentRow[]
      const list = Array.isArray(body)
        ? body
        : body.agents ?? body.items ?? []
      rows = list
      lastError = ''
      break
    }

    if (lastError) {
      return { teams: [], usageParts: [], health: 'error', detail: lastError }
    }

    if (rows.length === 0) {
      return {
        teams: [],
        usageParts: [],
        health: 'live',
        detail: 'Cursor API connected — no agents returned',
      }
    }

    const maps = layoutMaps(1)
    const agents: Agent[] = rows.slice(0, 12).map((row, i) => {
      const status = mapStatus(row.status ?? row.latestRun?.status)
      return {
        id: row.id ?? `cursor-${i}`,
        name: row.name ?? `Agent ${i + 1}`,
        role: 'Cloud agent',
        status,
        task: row.latestRun?.summary ?? row.summary ?? 'Working on repository task',
        updatedAt: relative(row.updatedAt ?? row.latestRun?.updatedAt ?? row.createdAt),
        source: 'cursor' as const,
        // API often omits tokens; approximate equal share until Admin/Analytics wired.
        tokensWeek: 8_000 + (rows.length - i) * 1_500,
      }
    })

    const team: Team = {
      id: 'cursor-live',
      name: 'Cursor Cloud',
      wing: 'Cursor · Live',
      tagline: 'Cloud Agents API',
      hue: '#1a3a4a',
      accent: '#7CFFB2',
      source: 'cursor',
      map: maps[0]!,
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
      detail: `Loaded ${agents.length} Cursor agents`,
    }
  } catch (err) {
    return {
      teams: [],
      usageParts: [],
      health: 'error',
      detail: err instanceof Error ? err.message : 'Cursor fetch failed',
    }
  }
}
