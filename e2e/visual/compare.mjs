// Bandingkan dua folder tangkapan layar: node e2e/visual/compare.mjs <lama> <baru> [folder laporan]
// Hasil: report.html (lama, baru, beda) dan exit 1 kalau ada halaman yang bedanya lebih dari 0,5% piksel.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from '@playwright/test'

const LIMIT = 0.5
const [oldDir, newDir, outDir = 'output/visual'] = process.argv.slice(2)
if (!oldDir || !newDir) {
  console.error('Pakai: node e2e/visual/compare.mjs <folder lama> <folder baru> [folder laporan]')
  process.exit(2)
}
const pngs = (dir) => readdirSync(dir).filter((f) => f.endsWith('.png'))
const names = [...new Set([...pngs(oldDir), ...pngs(newDir)])].sort()
const dataUrl = (dir, f) =>
  pngs(dir).includes(f) ? `data:image/png;base64,${readFileSync(join(dir, f)).toString('base64')}` : null

const browser = await chromium.launch()
const page = await browser.newPage()
const rows = []
for (const f of names) {
  const a = dataUrl(oldDir, f)
  const b = dataUrl(newDir, f)
  if (!a || !b) {
    rows.push({ f, a, b, pct: 100, diff: null, note: a ? 'tidak ada di app baru' : 'tidak ada di app lama' })
    continue
  }
  const r = await page.evaluate(
    async ([ua, ub]) => {
      const load = async (u) => {
        const img = new Image()
        img.src = u
        await img.decode()
        return img
      }
      const [ia, ib] = [await load(ua), await load(ub)]
      const w = Math.max(ia.width, ib.width)
      const h = Math.max(ia.height, ib.height)
      const pixels = (img) => {
        const c = new OffscreenCanvas(w, h).getContext('2d')
        c.drawImage(img, 0, 0)
        return c.getImageData(0, 0, w, h)
      }
      const [da, db] = [pixels(ia), pixels(ib)]
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      const out = ctx.createImageData(w, h)
      let n = 0
      for (let i = 0; i < da.data.length; i += 4) {
        // selisih kecil per kanal = anti-aliasing, bukan perubahan
        let changed = false
        for (let k = 0; k < 4; k++) if (Math.abs(da.data[i + k] - db.data[i + k]) > 16) changed = true
        if (changed) n++
        const grey = 235 - (da.data[i + 1] >> 3)
        out.data.set(changed ? [220, 0, 60, 255] : [grey, grey, grey, 255], i)
      }
      ctx.putImageData(out, 0, 0)
      return { pct: (n / (w * h)) * 100, diff: canvas.toDataURL('image/png') }
    },
    [a, b],
  )
  rows.push({ f, a, b, ...r, note: '' })
}
await browser.close()

rows.sort((x, y) => y.pct - x.pct)
const cell = (src) => (src ? `<td><img src="${src}"></td>` : '<td>tidak ada</td>')
const html = `<!doctype html><meta charset="utf-8"><title>Perbandingan tampilan</title>
<style>body{font:14px system-ui;margin:24px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:8px;vertical-align:top;text-align:left}img{width:100%}</style>
<h1>App lama dan fms-fe</h1><p>Batas ${LIMIT}% piksel. Kanvas peta tidak dibandingkan.</p>
<table><tr><th>Halaman</th><th>Lama</th><th>Baru</th><th>Beda (merah)</th></tr>
${rows.map((r) => `<tr><td><b>${r.f.replace('.png', '')}</b><br>${r.pct.toFixed(3)}% ${r.note}</td>${cell(r.a)}${cell(r.b)}${cell(r.diff)}</tr>`).join('\n')}
</table>`
const say = (line) => process.stdout.write(`${line}\n`)
mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, 'report.html'), html)

for (const r of rows)
  say(`${r.pct > LIMIT ? 'BEDA' : 'sama'}  ${r.pct.toFixed(3).padStart(7)}%  ${r.f} ${r.note}`)
say(`Laporan: ${resolve(outDir, 'report.html')}`)
process.exit(rows.length === 0 || rows.some((r) => r.pct > LIMIT) ? 1 : 0)
