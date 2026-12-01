import { prisma } from '@agentver/database'
import { FirstRunAuth } from './first-run'
import { SignInPageContent } from './sign-in-content'

/**
 * On a fresh install (no users) we present a headless first-run bootstrap instead
 * of a sign-in form, so the instance can be set up from the CLI on a remote or
 * headless machine without OAuth or a prior account. Once any user exists, the
 * normal sign-in (email/password + social) is shown.
 */
export default async function SignInPage() {
  const userCount = await prisma.user.count()

  if (userCount === 0) {
    return <FirstRunAuth />
  }

  return <SignInPageContent />
}
