import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { CampusMap } from './components/CampusMap'
import { RoomView } from './components/RoomView'
import { UsageBattery } from './components/UsageBattery'
import { campusClient } from './seams/cursorCloud'
import { findTeam } from './seams/findTeam'
import type { ApprovalDecision, CampusSnapshot } from './types'

async function fetchCampus(): Promise<CampusSnapshot> {
  try {
    const res = await fetch('/api/campus', { headers: { accept: 'application/json' } })
    if (res.ok) return (await res.json()) as CampusSnapshot
  } catch {
    // Fall through to in-browser dual client (mock when no server secrets).
  }
  return campusClient.getCampus()
}

export default function App() {
  const [campus, setCampus] = useState<CampusSnapshot | null>(null)
  const [teamId, setTeamId] = useState<string | null>(null)
  const [usageOpen, setUsageOpen] = useState(false)
  const [busyAgentId, setBusyAgentId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void fetchCampus().then((snap) => {
      if (!cancelled) setCampus(snap)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(id)
  }, [toast])

  const team = campus ? findTeam(campus, teamId) : undefined

  async function handleDecide(
    agentId: string,
    approvalId: string,
    decision: ApprovalDecision,
  ) {
    if (!teamId) return
    setBusyAgentId(agentId)
    try {
      try {
        const res = await fetch('/api/campus', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ teamId, agentId, approvalId, decision }),
        })
        if (res.ok) {
          const body = (await res.json()) as { campus?: CampusSnapshot }
          if (body.campus) {
            setCampus(body.campus)
            setToast(
              decision === 'approve'
                ? 'Approved — agent continuing in-room'
                : 'Rejected — agent marked blocked',
            )
            return
          }
        }
      } catch {
        // browser fallback
      }

      await campusClient.decideApproval(teamId, agentId, approvalId, decision)
      const next = await campusClient.getCampus()
      setCampus(next)
      setToast(
        decision === 'approve'
          ? 'Approved — agent continuing in-room'
          : 'Rejected — agent marked blocked',
      )
    } finally {
      setBusyAgentId(null)
    }
  }

  return (
    <div className="app-shell">
      {campus?.sampleMode ? (
        <div className="sample-banner">Sample feeds until keys are set</div>
      ) : (
        <div className="sample-banner live">Live Cursor + Grok feeds</div>
      )}

      <AnimatePresence mode="wait">
        {!campus ? (
          <motion.p
            key="loading"
            style={{ padding: '40vh 24px', textAlign: 'center', color: 'var(--ink-muted)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            Opening campus…
          </motion.p>
        ) : team ? (
          <RoomView
            key={`room-${team.id}`}
            team={team}
            busyAgentId={busyAgentId}
            onBack={() => setTeamId(null)}
            onOpenUsage={() => setUsageOpen(true)}
            onDecide={handleDecide}
          />
        ) : (
          <CampusMap
            key="campus"
            campusName={campus.campusName}
            teams={campus.teams}
            usage={campus.usage}
            weekLabel={campus.weekLabel}
            feeds={campus.feeds}
            onEnterRoom={setTeamId}
            usageOpen={usageOpen}
            onUsageOpenChange={setUsageOpen}
          />
        )}
      </AnimatePresence>

      {campus && team ? (
        <UsageBattery
          usage={campus.usage}
          weekLabel={campus.weekLabel}
          sampleMode={campus.sampleMode}
          open={usageOpen}
          onOpenChange={setUsageOpen}
        />
      ) : null}

      <AnimatePresence>
        {toast ? (
          <motion.div
            className="toast"
            role="status"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
          >
            {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
