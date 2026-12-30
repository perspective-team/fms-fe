import type { Route } from 'next'
import { redirect } from 'next/navigation'
import { currentAccount, landingPath } from '@/lib/server/session'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const account = await currentAccount()
  redirect((account ? landingPath(account) : '/login') as Route)
}
