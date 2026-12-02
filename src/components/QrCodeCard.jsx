import { useMemo, useState } from 'react'
import { generateQrMatrix } from '../lib/qrcode'

export default function QrCodeCard({ url, compact = false }) {
  const [copied, setCopied] = useState(false)

  const targetUrl =
    url ||
    (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : 'https://www.kemhan.go.id/kuathan')

  const matrix = useMemo(() => generateQrMatrix(targetUrl), [targetUrl])
  const count = matrix.length
  const quiet = 2
  const viewSize = count + quiet * 2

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
          {matrix.map((row, r) =>
            row.map((dark, c) =>
              dark ? (
                <rect
                  key={`${r}-${c}`}
                  x={c + quiet}
                  y={r + quiet}
                  width="1"
                  height="1"
                  fill="#14191f"
                />
              ) : null,
            ),
          )}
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
