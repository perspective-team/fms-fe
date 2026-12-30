'use client'

import { setSiteTimeZone } from '@fms/domain'

/**
 * Zona waktu site (profil aktif) dari server, dipasang di browser saat render dan dirender paling awal supaya dipakai
 * komponen sesudahnya. Di server zona dipasang per request oleh `lib/server/ui-context.ts`, dan tidak sampai ke komponen klien, jadi jamnya menunggu `useMounted()`. Semua jam tampil di zona ini, tanpa konversi
 * (meeting 11 Des).
 */
export function SiteTimeZoneSync({ siteTz }: { siteTz: string }) {
  if (typeof window !== 'undefined') setSiteTimeZone(siteTz)
  return null
}
