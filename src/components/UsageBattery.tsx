import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import type { UsageWeek } from '../types'

type Props = {
  usage: UsageWeek
  weekLabel: string
  sampleMode?: boolean
  compact?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

function formatAmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 10_000) return `${Math.round(n / 1000)}k`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return String(n)
}

export function UsageBattery({
  usage,
  weekLabel,
  sampleMode = true,
  compact = false,
  open: controlledOpen,
  onOpenChange,
}: Props) {
  const [internalOpen, setInternalOpen] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(usage.byTeam[0]?.id ?? null)
  const open = controlledOpen ?? internalOpen
  const setOpen = (next: boolean) => {
    onOpenChange?.(next)
    if (controlledOpen === undefined) setInternalOpen(next)
  }

  const pct = Math.min(100, Math.round((usage.used / usage.limit) * 100))
  const remaining = Math.max(usage.limit - usage.used, 0)
  const circumference = 2 * Math.PI * 34
  const dash = (pct / 100) * circumference
  const topBurner = usage.byTeam[0]

  return (
    <>
      {compact ? (
        <button
          type="button"
          className="battery-chip"
          onClick={() => setOpen(true)}
          aria-label={`Usage battery ${pct} percent. Open breakdown.`}
        >
          <span className="label">Battery</span>
          <div className="battery-shell">
            <motion.div
              className="battery-fill"
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <div className="pct">{pct}%</div>
        </button>
      ) : null}

      <AnimatePresence>
        {open ? (
          <>
            <motion.button
              type="button"
              className="sheet-backdrop"
              aria-label="Close usage sheet"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.div
              className="sheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby="usage-title"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            >
              <div className="sheet-handle" />
              <h3 id="usage-title">Week battery</h3>
              <p className="sub">
                {weekLabel} · {usage.unit} · resets {usage.resetsAt}
                {sampleMode ? ' · sample until keys set' : ''}
              </p>

              <div className="usage-hero">
                <svg className="usage-ring" viewBox="0 0 88 88" aria-hidden>
                  <circle
                    cx="44"
                    cy="44"
                    r="34"
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="8"
                  />
                  <motion.circle
                    cx="44"
                    cy="44"
                    r="34"
                    fill="none"
                    stroke="#7CFFB2"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={`${circumference} ${circumference}`}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: circumference - dash }}
                    transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    transform="rotate(-90 44 44)"
                  />
                </svg>
                <div className="usage-stats">
                  <strong>{pct}%</strong>
                  <span>
                    {formatAmt(usage.used)} of {formatAmt(usage.limit)} {usage.unit}
                  </span>
                  <span style={{ marginTop: 2 }}>
                    {formatAmt(remaining)} left
                    {topBurner
                      ? ` · top: ${topBurner.label} (${topBurner.sharePct ?? 0}%)`
                      : ''}
                  </span>
                </div>
              </div>

              <p className="burn-heading">Who burns most</p>

              {usage.byTeam.map((team) => {
                const teamShare = team.sharePct ?? 0
                const isOpen = expanded === team.id
                return (
                  <button
                    key={team.id}
                    type="button"
                    className="team-row"
                    onClick={() => setExpanded(isOpen ? null : team.id)}
                    aria-expanded={isOpen}
                  >
                    <div className="team-row-top">
                      <span>
                        {team.label} {isOpen ? '▾' : '▸'}
                      </span>
                      <span>
                        {teamShare}% · {formatAmt(team.used)}
                      </span>
                    </div>
                    <div className="bar-track">
                      <motion.div
                        className="bar-fill"
                        initial={{ width: 0 }}
                        animate={{ width: `${teamShare}%` }}
                        transition={{ duration: 0.7 }}
                      />
                    </div>
                    <AnimatePresence initial={false}>
                      {isOpen && team.children ? (
                        <motion.div
                          className="bot-list"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                        >
                          {team.children.map((bot) => (
                            <div key={bot.id} className="bot-row">
                              <span>{bot.label}</span>
                              <span>
                                {bot.sharePct ?? 0}% · {formatAmt(bot.used)}
                              </span>
                            </div>
                          ))}
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </button>
                )
              })}
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>
    </>
  )
}
