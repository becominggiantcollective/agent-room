import { mockCampus } from '../data/mockCampus'
import type { ApprovalDecision, CampusSnapshot, PendingApproval, Team } from '../types'
import { fetchCursorFeed } from './cursorAdapter'
import { readLiveEnv, type LiveEnv } from './env'
import { fetchGrokFeed } from './grokAdapter'
import { buildUsageWeek, layoutMaps } from './usage'
import type { CampusClient } from './types'

function assignMaps(teams: Team[]): Team[] {
  const maps = layoutMaps(teams.length)
  return teams.map((t, i) => ({ ...t, map: maps[i]! }))
}

function clone<T>(v: T): T {
  return structuredClone(v)
}

/**
 * Dual-feed campus: Cursor cloud agents + Grok bots.
 * Any feed without credentials falls back to the matching sample wing.
 */
export async function loadCampus(env: LiveEnv = readLiveEnv()): Promise<CampusSnapshot> {
  const [cursor, grok] = await Promise.all([fetchCursorFeed(env), fetchGrokFeed(env)])

  const teams: Team[] = []
  const usageParts = []

  const useCursorLive = cursor.health === 'live' && cursor.teams.length > 0
  const useGrokLive = grok.health === 'live' && grok.teams.length > 0

  if (useCursorLive) {
    teams.push(...cursor.teams)
    usageParts.push(...cursor.usageParts)
  } else {
    const sampleCursor = mockCampus.teams.filter((t) => t.source === 'cursor')
    teams.push(...clone(sampleCursor))
    for (const t of sampleCursor) {
      usageParts.push({
        teamId: t.id,
        teamLabel: t.name,
        used: t.agents.reduce((s, a) => s + (a.tokensWeek ?? 0), 0),
        bots: t.agents.map((a) => ({
          id: a.id,
          label: a.name,
          used: a.tokensWeek ?? 0,
        })),
      })
    }
  }

  if (useGrokLive) {
    teams.push(...grok.teams)
    usageParts.push(...grok.usageParts)
  } else {
    const sampleGrok = mockCampus.teams.filter((t) => t.source === 'grok')
    teams.push(...clone(sampleGrok))
    for (const t of sampleGrok) {
      usageParts.push({
        teamId: t.id,
        teamLabel: t.name,
        used: t.agents.reduce((s, a) => s + (a.tokensWeek ?? 0), 0),
        bots: t.agents.map((a) => ({
          id: a.id,
          label: a.name,
          used: a.tokensWeek ?? 0,
        })),
      })
    }
  }

  const sampleMode = !(useCursorLive && useGrokLive)
  const unit = 'tokens' as const
  const used = usageParts.reduce((s, p) => s + p.used, 0)
  const limit = Math.max(400_000, Math.ceil(used * 1.4))

  return {
    campusName: 'Agent Rooms',
    weekLabel: 'This week',
    sampleMode,
    feeds: {
      cursor: useCursorLive ? 'live' : cursor.health === 'error' ? 'error' : cursor.health === 'missing_config' ? 'mock' : cursor.health,
      grok: useGrokLive ? 'live' : grok.health === 'error' ? 'error' : grok.health === 'missing_config' ? 'mock' : grok.health,
      detail: {
        cursor: cursor.detail,
        grok: grok.detail,
      },
    },
    teams: assignMaps(teams),
    usage: buildUsageWeek(usageParts, {
      limit,
      unit,
      resetsAt: 'Mon 00:00 CT',
    }),
  }
}

/** In-memory approval stub shared by browser mock + server when live APIs lack approve. */
export class DualCampusClient implements CampusClient {
  private state: CampusSnapshot | null = null
  private readonly env: LiveEnv

  constructor(env?: LiveEnv) {
    this.env = env ?? readLiveEnv()
  }

  async getCampus(): Promise<CampusSnapshot> {
    if (!this.state) {
      this.state = await loadCampus(this.env)
    }
    return clone(this.state)
  }

  async decideApproval(
    teamId: string,
    agentId: string,
    approvalId: string,
    decision: ApprovalDecision,
  ): Promise<{ ok: true; remaining?: PendingApproval }> {
    if (!this.state) this.state = await loadCampus(this.env)
    const team = this.state.teams.find((t) => t.id === teamId)
    const agent = team?.agents.find((a) => a.id === agentId)
    if (!agent?.pendingApproval || agent.pendingApproval.id !== approvalId) {
      return { ok: true }
    }

    agent.pendingApproval = undefined
    if (decision === 'approve') {
      agent.status = 'working'
      agent.task = 'Continuing after approval'
      agent.updatedAt = 'just now'
      for (const peer of team?.agents ?? []) {
        if (peer.id === agentId) continue
        if (peer.status === 'waiting' && /waiting on approve/i.test(peer.task)) {
          peer.status = 'working'
          peer.task = `Unblocked — reviewing ${agent.name}'s approved work`
          peer.updatedAt = 'just now'
        }
      }
    } else {
      agent.status = 'blocked'
      agent.task = 'Rejected — awaiting new brief'
      agent.updatedAt = 'just now'
    }

    return { ok: true }
  }
}
