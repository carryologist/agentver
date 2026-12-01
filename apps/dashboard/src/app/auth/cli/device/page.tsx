import { createHash, randomBytes } from 'node:crypto'
import { prisma } from '@agentver/database'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import { CopyToken } from './copy-token'

type SearchParams = Promise<{
  code?: string
  redirect_url?: string
}>

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function Panel({ title, message }: { title: string; message: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 font-system">
      <div className="max-w-md rounded-lg border bg-card p-8 text-center">
        <h1 className="text-lg font-semibold">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  )
}

export default async function DeviceAuthPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const code = params.code ?? ''

  if (!code) {
    return (
      <Panel
        title="Invalid request"
        message="Missing device code. Run `agentver login --headless` to get a new one."
      />
    )
  }

  const deviceCode = await prisma.deviceCode.findUnique({ where: { code } })

  if (!deviceCode) {
    return (
      <Panel
        title="Invalid device code"
        message="This device code is not recognised. Run `agentver login --headless` to get a new one."
      />
    )
  }

  if (deviceCode.expiresAt < new Date()) {
    return (
      <Panel
        title="Device code expired"
        message="This device code has expired. Run `agentver login --headless` to get a new one."
      />
    )
  }

  if (deviceCode.usedAt) {
    return (
      <Panel title="Device code already used" message="This device code has already been used." />
    )
  }

  const userCount = await prisma.user.count()
  let userId: string | null = deviceCode.userId

  if (userCount === 0) {
    // First-run bootstrap: create the initial owner so the very first login can
    // be headless with no prior account.
    const adminEmail =
      (process.env.PLATFORM_ADMIN_EMAILS ?? '').split(',')[0]?.trim() || 'admin@localhost'
    const user = await prisma.user.upsert({
      where: { email: adminEmail },
      update: {},
      create: { email: adminEmail, name: 'Admin', emailVerified: true },
    })
    userId = user.id
  } else {
    // Require the authorising user to be signed in.
    const session = await getSession()
    if (!session?.user) {
      const currentUrl = `/auth/cli/device?code=${encodeURIComponent(code)}`
      redirect(`/sign-in?redirect_url=${encodeURIComponent(currentUrl)}`)
    }
    userId = session.user.id
  }

  if (!userId) {
    return <Panel title="Authorisation failed" message="No user could be authorised." />
  }

  // Mark the device code as used and issue a CLI session token (reuse CliSession).
  await prisma.deviceCode.update({
    where: { id: deviceCode.id },
    data: { usedAt: new Date(), userId },
  })

  const token = randomBytes(48).toString('base64url')
  await prisma.cliSession.create({
    data: { userId, tokenHash: hashToken(token), name: 'CLI' },
  })

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6">
      <div className="w-full max-w-lg rounded-lg border bg-card p-8">
        <h1 className="text-center text-lg font-semibold">Authorised — copy your CLI token</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Paste this token back into the <code className="rounded bg-muted px-1">agentver</code> CLI
          prompt to finish signing in. It will not be shown again.
        </p>
        <div className="mt-6 rounded-md bg-muted p-4">
          <code className="block break-all text-sm">{token}</code>
        </div>
        <div className="mt-4 flex justify-center">
          <CopyToken token={token} />
        </div>
      </div>
    </div>
  )
}
