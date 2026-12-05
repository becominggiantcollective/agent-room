import type { UsageSlice, UsageWeek } from '../types'

export type UsagePart = {
  teamId: string
  teamLabel: string
  used: number
  bots: Array<{ id: string; label: string; used: number }>
}

/** Build week battery with team→bot shares (who burns most). Prefer tokens. */
export function buildUsageWeek(
  parts: UsagePart[],
  opts: { limit: number; unit: UsageWeek['unit']; resetsAt: string },
): UsageWeek {
  const used = parts.reduce((sum, p) => sum + p.used, 0)
  const limit = Math.max(opts.limit, used, 1)

  const byTeam: UsageSlice[] = [...parts]
    .sort((a, b) => b.used - a.used)
    .map((p) => {
      const children = [...p.bots]
        .sort((a, b) => b.used - a.used)
        .map((bot) => ({
          id: bot.id,
          label: bot.label,
          used: bot.used,
          sharePct: used > 0 ? Math.round((bot.used / used) * 100) : 0,
        }))
      return {
        id: p.teamId,
        label: p.teamLabel,
        used: p.used,
        sharePct: used > 0 ? Math.round((p.used / used) * 100) : 0,
        children,
      }
    })

  return {
    used,
    limit,
    unit: opts.unit,
    resetsAt: opts.resetsAt,
    byTeam,
  }
}

export function layoutMaps(count: number): Array<{ x: number; y: number; w: number; h: number }> {
  const slots = [
    { x: 8, y: 18, w: 42, h: 28 },
    { x: 54, y: 14, w: 38, h: 24 },
    { x: 18, y: 52, w: 36, h: 26 },
    { x: 58, y: 48, w: 34, h: 28 },
    { x: 30, y: 34, w: 32, h: 22 },
    { x: 6, y: 40, w: 28, h: 22 },
  ]
  return Array.from({ length: count }, (_, i) => slots[i % slots.length]!)
}
