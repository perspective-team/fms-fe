import type { Improvement, TimeModel, UnitReliability } from '@fms/domain'
import type {
  BasemapErrorCode,
  BasemapStatus,
  MaterialUnit,
  OverlayFeatureCollection,
  ShiftCode,
  SignType,
  TabletAssignment,
  UnitStatus,
} from '@fms/shared'
import type { paths } from './api-schema'
import type { P2hState } from './attendance'
import type { P2hFindingView } from './p2h'

type Data200<Op> = Op extends { responses: { 200: { content: { 'application/json': { data: infer D } } } } }
  ? D
  : never

/** `data` dari jawaban 200 sebuah GET fms-be (tipe hasil `pnpm gen:api` dari openapi.json fms-be). */
export type ApiGet<P extends keyof paths> = Data200<paths[P]['get']>
/** `data` dari jawaban 200 sebuah POST fms-be. */
export type ApiPost<P extends keyof paths> = Data200<paths[P]['post']>

// shortcut: tipe di bawah disalin dari backend Next lama (perspective-fms 6c092b59). JSON fms-be sama,
// tapi tipe hasil generate lebih longgar (string bukan union, array bisa null, sebagian unknown)
// dan memicu ratusan error. Pindah ke ApiGet/ApiPost di Fase 6F, sesudah schema fms-be diperketat.

export type PeriodOut = {
  key: 'shift' | 'today' | '7d' | '30d' | 'mtd' | 'custom' | 'yesterday'
  label: string
  from: string
  to: string
}

export type UnitSummaryRow = {
  unitId: string
  volume: number | null
  materialUnit: MaterialUnit | null
  fuelUsedL: number | null
  hmLast: number
}

export type UnitAssign = {
  assignment: TabletAssignment
  dumps: { id: string; name: string }[]
  fleets: { id: string; name: string; loadName: string; materialName: string }[]
}

export type BasemapRow = {
  id: string
  name: string
  sourceName: string
  sourceKind: 'pdf' | 'tiff'
  status: BasemapStatus
  errorCode: BasemapErrorCode | null
  bounds: [number, number, number, number] | null
  minZoom: number | null
  maxZoom: number | null
  tilesBytes: number | null
  isActive: boolean
  createdBy: string
  createdAt: string
  processedAt: string | null
  errorMessage: string | null
  outsideSite: boolean
}

export type OverlayRow = {
  id: string
  name: string
  sourceName: string
  epsg: number
  lineCount: number
  pointCount: number
  elevMin: number | null
  elevMax: number | null
  bounds: [number, number, number, number]
  isVisible: boolean
  createdBy: string
  createdAt: string
}

export type UnitHistory = {
  unitId: string
  from: string
  to: string
  days: {
    date: string
    start: string
    /** bagian hari yang masuk periode: [begin, end) */
    begin: string
    end: string
    ritase: number
    segments: { status: UnitStatus; from: string; to: string }[]
  }[]
  totals: { status: UnitStatus; seconds: number; times: number }[]
  events: {
    status: UnitStatus
    reasonCode: string | null
    reasonName: string | null
    operatorName: string | null
    startedAt: string
    endedAt: string
    seconds: number
    ongoing: boolean
  }[]
  breakdowns: UnitMaintenance['breakdowns']
  operators: { id: string; name: string; sessions: number; seconds: number; lastLoginAt: string }[]
}

export type UnitPerformance = {
  period: PeriodOut
  asLoader: boolean
  materialUnit: MaterialUnit | null
  ritase: number | null
  volume: number
  ritPerHour: number | null
  avgCycleS: number | null
  model: Pick<TimeModel, 'PA' | 'UA' | 'EU' | 'EWH'>
  hours: { operating: number; delay: number; standby: number; breakdown: number }
  phases: {
    queueLoadS: number | null
    loadS: number | null
    haulS: number | null
    queueDumpS: number | null
    dumpS: number | null
    returnS: number | null
  } | null
  daily: { date: string; ritase: number; volume: number }[]
}

export type UnitSafety = {
  period: PeriodOut
  overspeeds: {
    id: number
    startedAt: string
    locationLabel: string | null
    maxSpeedKmh: number
    speedLimitKmh: number
    severity: 'minor' | 'major' | 'critical'
    operatorName: string | null
  }[]
  fatigue: {
    id: number
    createdAt: string
    severity: 'warning' | 'critical'
    locationLabel: string | null
    operatorName: string | null
    status: string
  }[]
  sessions: {
    id: number
    loginAt: string
    logoutAt: string | null
    operatorName: string
    p2h: P2hState
    /** poin X kode stop (P2H tidak lolos) dan poin X yang boleh jalan (perbaiki sesuai tenggat) */
    p2hFailed: P2hFindingView[]
    p2hWarnings: P2hFindingView[]
    fitRisks: string[] | null
  }[]
}

export type UnitMaintenance = {
  period: PeriodOut
  reliability: UnitReliability
  breakdowns: {
    id: number
    categoryCode: string
    categoryName: string
    description: string | null
    status: string
    source: string
    locationLabel: string | null
    assignedTo: string | null
    operatorName: string | null
    reportedAt: string
    resolvedAt: string | null
    hmAtReport: number | null
    hmAtResolve: number | null
    engineSeconds: number | null
    seconds: number
  }[]
}

export type UnitFuel = {
  period: PeriodOut
  usedL: number
  rateLph: number | null
  lPerUnit: number | null
  materialUnit: MaterialUnit | null
  idleFuelL: number
  bucket: 'hour' | 'day'
  series: { at: string; usedL: number }[]
  refuels: {
    id: number
    ts: string
    liters: number
    hm: number | null
    source: string
    fuelman: string | null
    deviationPct: number | null
  }[]
}

export type CorrectiveActionDto = {
  id: number
  problemKey: string
  problemLabel: string
  title: string
  description: string | null
  pic: string
  dueDate: string
  status: 'open' | 'in_progress' | 'done'
  createdByName: string | null
  createdAt: string
  updatedAt: string
  doneAt: string | null
  /** jam kendala saat dibuat (periode Performance saat itu) */
  baselineHours: number
  baselineWindowH: number
  /** jam kendala sejak tindakan dibuat sampai sekarang (atau sampai selesai) */
  afterHours: number
  afterWindowH: number
  improvement: Improvement
}

export type OverlayPreview = {
  name: string
  epsg: number
  lineCount: number
  pointCount: number
  elevMin: number | null
  elevMax: number | null
  layers: string[]
  bounds: [number, number, number, number]
  outsideSite: boolean
  /** zona lain yang menaruh desain di dalam site; diisi cuma saat `outsideSite` */
  suggestedEpsg: number | null
  data: OverlayFeatureCollection['data']
}

export type DxfPreviewRow = {
  n: number
  kind: 'sign' | 'sta'
  block: string | null
  signType: SignType | null
  speedLimitKmh: number | null
  label: string | null
  /** teks CAD terdekat apa adanya (klien menghitung ulang batas/label saat pemetaan blok diubah) */
  text: string | null
  lon: number
  lat: number
  segmentId: string | null
  road: string | null
  distM: number | null
  /** far = lebih dari 30 m dari jalan aktif, unmapped = blok tanpa jenis, no_limit = batas speed tanpa angka */
  status: 'ok' | 'far' | 'unmapped' | 'no_limit'
}

export type DxfPreview = {
  rows: DxfPreviewRow[]
  blocks: { block: string; signType: SignType | null; count: number }[]
  skipped: number
  outside: boolean
}

export type CutoverTrip = {
  id: number
  unitId: string
  operatorId: string | null
  operatorName: string | null
  dumpEndAt: string
  payload: number
  materialCode: string
  materialName: string
  materialUnit: string
  loadGeofenceId: string | null
  loadName: string | null
  dumpGeofenceId: string | null
  dumpName: string | null
  status: 'valid' | 'suspect' | 'manual'
  suspectReason: string | null
}

export type CutoverOverview = {
  units: {
    unitId: string
    cls: string
    fuelL: number
    operatingS: number
    idleS: number
    breakdownS: number
  }[]
  trips: CutoverTrip[]
  sessions: {
    id: number
    unitId: string
    operatorId: string
    operatorName: string
    loginAt: string
    logoutAt: string | null
    hmLogin: number | null
    hmLogout: number | null
  }[]
  history: { id: number; at: string; actor: string; action: string; data: Record<string, unknown> }[]
}

export type CutoverState = {
  id: number
  status: UnitStatus
  reasonCode: string | null
  startedAt: string
  endedAt: string | null
  source: string
  operatorName: string | null
}

type CutoverTripInput = {
  operatorId: string | null
  materialCode: string
  payload: number
  loadGeofenceId: string | null
  dumpGeofenceId: string | null
}

/** Isi `POST /api/cutover/corrections`. */
export type CutoverCorrection = { shiftDate: string; shiftCode: ShiftCode; reason?: string } & (
  | ({ type: 'cycle_edit'; id: number } & CutoverTripInput)
  | ({ type: 'cycle_add'; unitId: string; dumpEndAt: string } & CutoverTripInput)
  | { type: 'cycle_void' | 'cycle_accept'; id: number }
  | { type: 'fuel'; unitId: string; liters: number }
  | { type: 'session_hm'; id: number; hmLogin: number | null; hmLogout: number | null }
  | {
      type: 'status'
      unitId: string
      from: string
      to: string
      status: 'operating' | 'delay' | 'standby' | 'breakdown'
      reasonCode: string | null
    }
)
