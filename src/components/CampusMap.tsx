import { motion } from 'framer-motion'
import type { FeedStatus, Team, UsageWeek } from '../types'
import { UsageBattery } from './UsageBattery'

type Props = {
  campusName: string
  teams: Team[]
  usage: UsageWeek
  weekLabel: string
  feeds: FeedStatus
  onEnterRoom: (teamId: string) => void
  usageOpen: boolean
  onUsageOpenChange: (open: boolean) => void
}

function feedLabel(h: FeedStatus['cursor']): string {
  switch (h) {
    case 'live':
      return 'live'
    case 'error':
      return 'error'
    case 'missing_config':
      return 'needs key'
    case 'mock':
      return 'sample'
    default: {
      const _exhaustive: never = h
      return _exhaustive
    }
  }
}

export function CampusMap({
  campusName,
  teams,
  usage,
  weekLabel,
  feeds,
  onEnterRoom,
  usageOpen,
  onUsageOpenChange,
}: Props) {
  return (
    <section className="campus">
      <header className="campus-brand">
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {campusName}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08 }}
        >
          Walk the campus. Step into a team room. Approve work without opening chats.
        </motion.p>
        <div className="feed-row" aria-label="Feed status">
          <span className={`feed-chip feed-${feeds.cursor}`} title={feeds.detail?.cursor}>
            Cursor · {feedLabel(feeds.cursor)}
          </span>
          <span className={`feed-chip feed-${feeds.grok}`} title={feeds.detail?.grok}>
            Grok · {feedLabel(feeds.grok)}
          </span>
        </div>
      </header>

      <UsageBattery
        usage={usage}
        weekLabel={weekLabel}
        sampleMode={feeds.cursor !== 'live' || feeds.grok !== 'live'}
        compact
        open={usageOpen}
        onOpenChange={onUsageOpenChange}
      />

      <motion.div
        className="campus-map"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.55, delay: 0.05 }}
      >
        <div className="campus-sky" />
        <div className="campus-ground" />
        <div className="path-glow" />

        {teams.map((team, index) => (
          <motion.button
            key={team.id}
            type="button"
            className="building"
            style={{
              left: `${team.map.x}%`,
              top: `${team.map.y}%`,
              width: `${team.map.w}%`,
              height: `${team.map.h}%`,
              ['--b-hue' as string]: team.hue,
              ['--b-accent' as string]: team.accent,
            }}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 + index * 0.06, duration: 0.4 }}
            onClick={() => onEnterRoom(team.id)}
            aria-label={`Enter ${team.name} room`}
          >
            <div className="building-body">
              <div className="building-roof" />
              <div className="building-windows" aria-hidden>
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
            </div>
            <span className="building-label">
              {team.name}
              <span className="building-meta">
                {team.agents.length} bots · {team.wing}
              </span>
            </span>
          </motion.button>
        ))}
      </motion.div>

      <p className="campus-hint">Tap a lit building to enter</p>
    </section>
  )
}
