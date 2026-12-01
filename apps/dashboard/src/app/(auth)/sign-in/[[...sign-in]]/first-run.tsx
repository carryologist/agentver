'use client'

import { Button } from '@agentver/ui/components/button'
import { LogoIcon } from '@agentver/ui/components/logo'
import { useState } from 'react'

/**
 * Shown on a fresh install (no users yet). Instead of a sign-in form we offer a
 * headless first-run bootstrap: mint a CLI login token and create the initial
 * account, so the instance can be set up entirely from the CLI on remote/
 * headless machines without OAuth or prior login.
 */
export function FirstRunAuth() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function startHeadless() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/v1/auth/device/init', { method: 'POST' })
      if (!res.ok) {
        throw new Error(`Request failed (${res.status})`)
      }
      const data = (await res.json()) as { verificationUri: string }
      // The authorisation page bootstraps the first user and shows the token.
      window.location.href = data.verificationUri
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to start headless login')
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8">
      <div className="flex items-center gap-2.5">
        <LogoIcon className="h-9 w-auto text-primary" />
        <span className="font-display font-semibold text-foreground text-xl tracking-tight">
          agentver
        </span>
      </div>

      <div className="w-full max-w-sm space-y-6 rounded-lg border border-border bg-card p-8">
        <div className="flex flex-col items-center gap-2">
          <h1 className="text-lg font-semibold">Welcome to agentver</h1>
          <p className="text-muted-foreground text-sm">
            No account exists yet. Generate a login token to create the initial account.
          </p>
        </div>

        {error && <p className="text-destructive text-sm">{error}</p>}

        <Button onClick={startHeadless} disabled={loading} className="w-full">
          {loading ? 'Generating…' : 'Generate login token'}
        </Button>

        <p className="text-center text-muted-foreground text-sm">
          You&apos;ll be shown a token to paste into{' '}
          <code className="rounded bg-muted px-1 text-xs">
            agentver login --token &lt;token&gt;
          </code>{' '}
          on any machine.
        </p>
      </div>
    </div>
  )
}
