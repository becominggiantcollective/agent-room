import { motion } from 'framer-motion'
import type { Agent, ApprovalDecision } from '../types'

type Props = {
  agent: Agent
  accent: string
  busy?: boolean
  onDecide?: (decision: ApprovalDecision) => void
}

export function AgentCard({ agent, accent, busy, onDecide }: Props) {
  return (
    <motion.article
      className={`station${agent.pendingApproval ? ' has-pending' : ''}`}
      style={{ ['--team-accent' as string]: accent }}
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="station-head">
        <div className="avatar" aria-hidden>
          {agent.name.slice(0, 1)}
        </div>
        <div className="station-id">
          <strong>{agent.name}</strong>
          <span>{agent.role}</span>
        </div>
        <span className={`status-chip status-${agent.status}`}>{agent.status}</span>
      </div>

      <p className="station-task">{agent.task}</p>
      <div className="station-meta">Updated {agent.updatedAt}</div>

      {agent.pendingApproval ? (
        <div className="approval">
          <p>
            <strong>Needs approval</strong>
            <span className={`risk risk-${agent.pendingApproval.risk}`}>
              {agent.pendingApproval.risk}
            </span>
            <br />
            {agent.pendingApproval.summary}
          </p>
          <div className="approval-actions">
            <button
              type="button"
              className="btn btn-reject"
              disabled={busy}
              onClick={() => onDecide?.('reject')}
            >
              Reject
            </button>
            <button
              type="button"
              className="btn btn-approve"
              disabled={busy}
              onClick={() => onDecide?.('approve')}
            >
              Approve
            </button>
          </div>
        </div>
      ) : null}
    </motion.article>
  )
}
