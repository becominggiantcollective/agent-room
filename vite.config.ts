import react from '@vitejs/plugin-react'
import type { IncomingMessage } from 'node:http'
import type { Plugin, ViteDevServer } from 'vite'
import { defineConfig } from 'vite'

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  return Buffer.concat(chunks).toString('utf8')
}

function agentRoomsApiPlugin(): Plugin {
  return {
    name: 'agent-rooms-api',
    configureServer(server: ViteDevServer) {
      let client: {
        getCampus: () => Promise<unknown>
        decideApproval: (
          teamId: string,
          agentId: string,
          approvalId: string,
          decision: 'approve' | 'reject',
        ) => Promise<unknown>
      } | null = null

      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/campus')) {
          next()
          return
        }

        try {
          // SSR load keeps vite.config free of app imports (avoids NodeNext path rules).
          const compose = (await server.ssrLoadModule('/src/seams/composeCampus.ts')) as {
            DualCampusClient: new (env?: unknown) => NonNullable<typeof client>
            loadCampus: (env?: unknown) => Promise<unknown>
          }
          const envMod = (await server.ssrLoadModule('/src/seams/env.ts')) as {
            readLiveEnv: () => unknown
          }
          if (!client) client = new compose.DualCampusClient(envMod.readLiveEnv())

          if (req.method === 'GET') {
            const campus = await compose.loadCampus(envMod.readLiveEnv())
            res.setHeader('content-type', 'application/json')
            res.setHeader('cache-control', 'private, no-store')
            res.end(JSON.stringify(campus))
            return
          }

          if (req.method === 'POST') {
            const raw = await readBody(req)
            const body = JSON.parse(raw) as {
              teamId: string
              agentId: string
              approvalId: string
              decision: 'approve' | 'reject'
            }
            await client.getCampus()
            const result = await client.decideApproval(
              body.teamId,
              body.agentId,
              body.approvalId,
              body.decision,
            )
            const campus = await client.getCampus()
            res.setHeader('content-type', 'application/json')
            res.end(JSON.stringify({ ...(result as object), campus }))
            return
          }

          res.statusCode = 405
          res.end('Method Not Allowed')
        } catch (err) {
          res.statusCode = 500
          res.setHeader('content-type', 'application/json')
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'api_error',
            }),
          )
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), agentRoomsApiPlugin()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
})
