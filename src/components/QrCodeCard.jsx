import { memo, useMemo, useState } from 'react'
import { generateQrMatrix } from '../lib/qrcode'

function QrCodeCard({ url, compact = false }) {
  const [copied, setCopied] = useState(false)

  const targetUrl =
    url ||
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://www.kemhan.go.id/kuathan')

  const { viewSize, pathData } = useMemo(() => {
    const matrix = generateQrMatrix(targetUrl)
    const quiet = 2
    const size = matrix.length + quiet * 2
    // Gabungkan seluruh modul gelap menjadi 1 <path> (menghemat ~500 node SVG DOM)
    const parts = []
    for (let r = 0; r < matrix.length; r += 1) {
      const row = matrix[r]
      let c = 0
      while (c < row.length) {
        if (!row[c]) {
          c += 1
          continue
        }
        const start = c
        while (c < row.length && row[c]) c += 1
        parts.push(`M${start + quiet},${r + quiet}h${c - start}v1h-${c - start}z`)
      }
    }
    return { viewSize: size, pathData: parts.join('') }
  }, [targetUrl])

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(targetUrl)
      }
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const pxSize = compact ? 96 : 124

  return (
    <div className={`flex items-center gap-4 ${compact ? 'flex-row' : 'flex-col sm:flex-row'}`}>
      <div
        className="shrink-0 rounded border border-[var(--border-rule)] bg-white p-2"
        aria-label={`QR Code menuju ${targetUrl}`}
      >
        <svg
          width={pxSize}
          height={pxSize}
          viewBox={`0 0 ${viewSize} ${viewSize}`}
          role="img"
          aria-label={`Kode QR tautan website ${targetUrl}`}
          shapeRendering="crispEdges"
          className="block"
        >
          <rect width={viewSize} height={viewSize} fill="#ffffff" />
          <path d={pathData} fill="#14191f" />
        </svg>
      </div>

      <div className="min-w-0 flex-1">
        <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--brand-crimson)]">
          QR Code Tautan Website
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          Pindai untuk membuka laporan magang ini langsung di perangkat lain.
        </p>
        <div className="mt-2 truncate rounded bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-primary)]">
          {targetUrl}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="btn-ghost-sm no-print mt-2.5 text-xs"
        >
          {copied ? 'Tautan Disalin' : 'Salin Tautan'}
        </button>
      </div>
    </div>
  )
}

export default memo(QrCodeCard)
