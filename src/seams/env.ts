/**
 * Server-side env readers. Never use VITE_ for secrets — those ship to the browser.
 * Bind these names via cursor-cloud bind-app-secrets for private publish.
 */
export type LiveEnv = {
  cursorApiKey: string | undefined
  cursorApiBase: string
  grokBotApiKey: string | undefined
  grokBotBaseUrl: string | undefined
  grokSetupRepo: string | undefined
  grokConnections: string | undefined
}

function processEnv(): Record<string, string | undefined> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const g = globalThis as any
    return (g.process?.env ?? {}) as Record<string, string | undefined>
  } catch {
    return {}
  }
}

export function readLiveEnv(
  env: Record<string, string | undefined> = processEnv(),
): LiveEnv {
  return {
    // bind-app-secrets refuses CURSOR_* names; CLOUD_AGENTS_API_KEY is the published secret.
    // CURSOR_API_KEY remains as a local/dev alias if the host ever injects it.
    cursorApiKey:
      env.CLOUD_AGENTS_API_KEY?.trim() ||
      env.CURSOR_API_KEY?.trim() ||
      undefined,
    cursorApiBase: (env.CURSOR_API_BASE?.trim() || 'https://api.cursor.com').replace(/\/$/, ''),
    grokBotApiKey: env.GROK_BOT_API_KEY?.trim() || undefined,
    grokBotBaseUrl: env.GROK_BOT_BASE_URL?.trim()?.replace(/\/$/, '') || undefined,
    grokSetupRepo: env.GROK_SETUP_REPO?.trim() || undefined,
    grokConnections: env.GROK_CONNECTIONS?.trim() || undefined,
  }
}

export const SECRET_NAMES = ['CLOUD_AGENTS_API_KEY', 'GROK_BOT_API_KEY'] as const

export const CONFIG_ENV_NAMES = [
  'CURSOR_API_BASE',
  'GROK_BOT_BASE_URL',
  'GROK_SETUP_REPO',
  'GROK_CONNECTIONS',
] as const
