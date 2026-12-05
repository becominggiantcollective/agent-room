import { motion } from 'framer-motion'
import type { ApprovalDecision, Team } from '../types'
import { AgentCard } from './AgentCard'

type Props = {
  team: Team
  busyAgentId: string | null
  onBack: () => void
  onOpenUsage: () => void
  onDecide: (agentId: string, approvalId: string, decision: ApprovalDecision) => void
}

export function RoomView({ team, busyAgentId, onBack, onOpenUsage, onDecide }: Props) {
  const pendingCount = team.agents.filter((a) => a.pendingApproval).length
  const liveCount = team.agents.filter((a) => a.status === 'working' || a.status === 'watching')
    .length

  return (
    <motion.section
      className="room"
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -24 }}
      transition={{ type: 'spring', stiffness: 320, damping: 34 }}
    >
      <div className="room-top">
        <button type="button" className="back-btn" onClick={onBack} aria-label="Back to campus">
          ←
        </button>
        <div className="room-title">
          <h2>{team.name}</h2>
          <p>
            {team.wing} · {team.tagline}
          </p>
        </div>
        <div className="live-pill" title="Live watching stub">
          <span className="dot" />
          Live
        </div>
      </div>

      <div className="room-stage">
        <div className="room-ceiling" />
        <div className="lamp left" />
        <div className="lamp right" />
        <div className="room-floor-plane" />

        <div className="stations">
          {team.agents.map((agent) => (
            <AgentCard
              key={agent.id}
              agent={agent}
              accent={team.accent}
              busy={busyAgentId === agent.id}
              onDecide={
                agent.pendingApproval
                  ? (decision) => onDecide(agent.id, agent.pendingApproval!.id, decision)
                  : undefined
              }
            />
          ))}
        </div>
      </div>

      <div className="room-footer">
        <button type="button" className="ghost-chip" onClick={onOpenUsage}>
          <small>Room pulse</small>
          <strong>
            {liveCount} live · {pendingCount} awaiting you
          </strong>
        </button>
      </div>
    </motion.section>
  )
}
