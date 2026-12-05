import type { CampusSnapshot, Team } from '../types'

export function findTeam(
  campus: CampusSnapshot,
  teamId: string | null,
): Team | undefined {
  if (!teamId) return undefined
  return campus.teams.find((t) => t.id === teamId)
}
