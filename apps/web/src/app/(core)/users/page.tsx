import { notFound } from 'next/navigation'
import { UsersView } from '@/components/users/users-view'
import { localized } from '@/lib/i18n'
import { applyRequestLocale, pageTitle } from '@/lib/server/i18n'
import { accountLinks, pageAccount } from '@/lib/server/session'

export const generateMetadata = localized(localized(pageTitle('Pengguna|judul')))

export default async function UsersPage() {
  await applyRequestLocale()
  const account = await pageAccount()
  if (!accountLinks(account).users) notFound()
  return <UsersView />
}
