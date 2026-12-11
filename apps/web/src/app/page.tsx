import { redirect } from 'next/navigation'
import { uiContext } from '@/lib/server/ui-context'

export const dynamic = 'force-dynamic'

export default async function Home() {
  redirect((await uiContext()).session?.home || '/login')
}
