'use client'

import { Button } from '@agentver/ui/components/button'
import { useState } from 'react'

export function CopyToken({ token }: { token: string }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(token)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard may be unavailable in insecure contexts; the token remains
      // selectable in the <code> block.
    }
  }

  return (
    <Button type="button" onClick={handleCopy} variant="secondary">
      {copied ? 'Copied' : 'Copy token'}
    </Button>
  )
}
