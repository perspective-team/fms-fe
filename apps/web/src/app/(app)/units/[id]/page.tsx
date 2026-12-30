import { UNIT_ID_RE as UNIT_ID } from '@fms/shared'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { PageBody } from '@/components/shell/page-header'
import { LoadingRows } from '@/components/states/states'
import { UnitDetailView } from '@/components/units/unit-detail-view'
import { serverGet } from '@/lib/server/fms-api'
import { pageTitle } from '@/lib/server/i18n'
import { enterSite } from '@/lib/server/session'
import { currentKeys } from '@/lib/server/ui-context'

/** Unit ada dan masih aktif (unit nonaktif = 404): `/api/units` hanya berisi unit aktif. */
async function unitActive(id: string): Promise<boolean> {
  return (await serverGet<{ id: string }[]>('/api/units')).some((u) => u.id === id)
}

type Props = { params: Promise<{ id: string }> }

/** Pindah halaman lewat klik mengirim param masih ter-encode (`ADT%20101`), buka langsung sudah terdecode. */
async function unitIdOf(params: Props['params']): Promise<string> {
  const { id } = await params
  try {
    return decodeURIComponent(id)
  } catch {
    return id
  }
}

// kode unit tidak diterjemahkan, jadi judulnya langsung kode itu; kode tidak valid pakai judul 404
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = await unitIdOf(params)
  return UNIT_ID.test(id) ? { title: id } : pageTitle('Unit tidak ditemukan')()
}

export default async function UnitDetailPage({ params }: Props) {
  await enterSite()
  const id = await unitIdOf(params)
  const keys = await currentKeys()
  if (keys.length === 0) redirect('/login') // sesi habis: jangan tampilkan error dari /api/units
  if (!UNIT_ID.test(id) || !(await unitActive(id))) notFound()
  return (
    <Suspense
      fallback={
        <PageBody>
          <LoadingRows rows={8} />
        </PageBody>
      }
    >
      <UnitDetailView unitId={id} keys={keys} />
    </Suspense>
  )
}
