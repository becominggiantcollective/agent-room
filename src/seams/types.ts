import type { ApprovalDecision, CampusSnapshot, PendingApproval } from '../types'

/** Shared campus data seam — UI talks only to this. */
export interface CampusClient {
  getCampus(): Promise<CampusSnapshot>
  decideApproval(
    teamId: string,
    agentId: string,
    approvalId: string,
    decision: ApprovalDecision,
  ): Promise<{ ok: true; remaining?: PendingApproval }>
}

export type AdapterResult = {
  teams: CampusSnapshot['teams']
  usageParts: Array<{ teamId: string; teamLabel: string; used: number; bots: Array<{ id: string; label: string; used: number }> }>
  health: CampusSnapshot['feeds']['cursor'] | CampusSnapshot['feeds']['grok']
  detail?: string
}
