/**
 * Campus data seam entry.
 * UI imports `campusClient` — dual Cursor + Grok feeds with mock fallback.
 */
export { DualCampusClient, loadCampus } from './composeCampus'
export { SECRET_NAMES, CONFIG_ENV_NAMES, readLiveEnv } from './env'
export type { CampusClient } from './types'

import { DualCampusClient } from './composeCampus'

/** Browser + local default. Server routes construct their own with process.env. */
export const campusClient = new DualCampusClient()

/** @deprecated Use campusClient — kept for older imports */
export const cursorCloud = campusClient

export { findTeam } from './findTeam'
