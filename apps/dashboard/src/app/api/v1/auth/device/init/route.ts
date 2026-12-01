import { randomBytes } from 'node:crypto'
import { prisma } from '@agentver/database'
import { NextResponse } from 'next/server'

const DEVICE_CODE_TTL_MS = 10 * 60 * 1000

function generateDeviceCode(): string {
  return randomBytes(24).toString('base64url')
}

/**
 * POST /api/v1/auth/device/init
 *
 * Starts a headless (Coder-style) CLI authorisation. No prior authentication is
 * required — the CLI uses the returned verification URL when running `agentver
 * login --headless`. The token itself is issued on the authorisation page after
 * the user authenticates (or, for a fresh instance, after the first user is
 * bootstrapped).
 */
export async function POST() {
  const code = generateDeviceCode()

  await prisma.deviceCode.create({
    data: {
      code,
      expiresAt: new Date(Date.now() + DEVICE_CODE_TTL_MS),
    },
  })

  const appUrl = process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? ''
  const verificationUri = `${appUrl}/auth/cli/device?code=${encodeURIComponent(code)}`

  return NextResponse.json({
    deviceCode: code,
    verificationUri,
    expiresIn: DEVICE_CODE_TTL_MS / 1000,
  })
}
