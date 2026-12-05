/**
 * Cursor publish host function — secrets stay server-side.
 * Local Vite middleware reuses loadCampus / DualCampusClient the same way.
 */
import { getIdentity } from '../cursor/identity'
import { DualCampusClient, loadCampus } from '../src/seams/composeCampus'
import { readLiveEnv } from '../src/seams/env'
import type { ApprovalDecision } from '../src/types'

const client = new DualCampusClient(readLiveEnv())

export async function GET(request: Request): Promise<Response> {
  // Private publish: prefer a signed viewer; local/dev may be simulated.
  await getIdentity(request)
  const campus = await loadCampus(readLiveEnv())
  return Response.json(campus, {
    headers: { 'cache-control': 'private, no-store' },
  })
}

export async function POST(request: Request): Promise<Response> {
  await getIdentity(request)

  let body: {
    teamId?: string
    agentId?: string
    approvalId?: string
    decision?: ApprovalDecision
  }
  try {
    body = (await request.json()) as typeof body
  } catch {
    return Response.json({ error: 'invalid_json' }, { status: 400 })
  }

  const { teamId, agentId, approvalId, decision } = body
  if (!teamId || !agentId || !approvalId || (decision !== 'approve' && decision !== 'reject')) {
    return Response.json({ error: 'missing_fields' }, { status: 400 })
  }

  // Keep server client warm so approvals stick across requests in-process.
  await client.getCampus()
  const result = await client.decideApproval(teamId, agentId, approvalId, decision)
  const campus = await client.getCampus()
  return Response.json({ ...result, campus }, {
    headers: { 'cache-control': 'private, no-store' },
  })
}
