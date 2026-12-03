import { memo, useEffect } from 'react'
import { acquireScrollLock, releaseScrollLock } from '../lib/smoothScroll'
import { fmtDateOnly, fmtDay, pad } from '../lib/utils'
import { CloseIcon } from './Icons'

function ActivityModal({
  entries = [],
  activeIndex = 0,
  memberMap,
  onSelectIndex,
  onClose,
}) {
  const total = entries.length
  const safeIndex = total ? Math.min(Math.max(0, activeIndex), total - 1) : 0
  const journal = total ? entries[safeIndex] : null
  const member = journal && memberMap ? memberMap.get(journal.memberId) : null

  useEffect(() => {
    if (!journal) return undefined
    acquireScrollLock()
    const onKey = (event) => {
      if (event.key === 'Escape') {
        onClose()
      } else if (event.key === 'ArrowLeft' && total > 1) {
        onSelectIndex?.((safeIndex - 1 + total) % total)
      } else if (event.key === 'ArrowRight' && total > 1) {
        onSelectIndex?.((safeIndex + 1) % total)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      releaseScrollLock()
    }
  }, [journal, onClose, onSelectIndex, safeIndex, total])

  if (!journal) return null

  return (
    <div
      data-lenis-prevent
      className="modal-backdrop-enter fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="modal-card-enter surface-card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 md:p-7"
        style={{ boxShadow: 'var(--shadow-modal)' }}
      >
        {/* Switcher bila tanggal yang dipilih memiliki beberapa entri anggota */}
        {total > 1 ? (
          <div className="mb-4 rounded border border-[var(--border-rule)] bg-[var(--bg-subtle)] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--text-secondary)]">
              <span>
                {fmtDay(journal.date)}, {fmtDateOnly(journal.date)} ({total} entri tercatat)
              </span>
              <span className="font-semibold text-[var(--brand-red)]">
                Entri {pad(safeIndex + 1)}/{pad(total)}
              </span>
            </div>
            <div
              className="mt-2 flex flex-wrap gap-1.5"
              role="tablist"
              aria-label="Pilih entri pada tanggal ini"
            >
              {entries.map((item, idx) => {
                const m = memberMap?.get(item.memberId)
                const isSelected = idx === safeIndex
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => onSelectIndex?.(idx)}
                    className={`filter-tab min-h-[36px] px-3 py-1 text-xs ${
                      isSelected ? 'filter-tab-active' : ''
                    }`}
                  >
                    {m ? m.name : item.memberId}
                  </button>
                )
              })}
            </div>
          </div>
        ) : null}

        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-rule)] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--brand-crimson)]">
              <span>{fmtDay(journal.date)}</span>
              <span>·</span>
              <span>{fmtDateOnly(journal.date)}</span>
              {journal.isDraft ? (
                <span className="status-pill status-progress">Draf Template</span>
              ) : (
                <span className="status-pill status-done">Terisi Siswa</span>
              )}
            </div>
            <h3
              id="activity-modal-title"
              className="editorial-heading mt-2 text-2xl text-[var(--text-primary)]"
            >
              {journal.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--brand-navy)]"
            aria-label="Tutup detail aktivitas"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* 5 Komponen Wajib Jurnal Kegiatan */}
        <dl className="mt-5 divide-y divide-[var(--border-rule)] text-sm">
          <div className="grid gap-1 py-3 sm:grid-cols-[140px_1fr]">
            <dt className="font-mono text-xs uppercase text-[var(--text-muted)]">Tanggal</dt>
            <dd className="font-medium text-[var(--text-primary)]">
              {fmtDateOnly(journal.date)}
            </dd>
          </div>
          <div className="grid gap-1 py-3 sm:grid-cols-[140px_1fr]">
            <dt className="font-mono text-xs uppercase text-[var(--text-muted)]">Hari</dt>
            <dd className="font-medium text-[var(--text-primary)]">{fmtDay(journal.date)}</dd>
          </div>
          <div className="grid gap-1 py-3 sm:grid-cols-[140px_1fr]">
            <dt className="font-mono text-xs uppercase text-[var(--text-muted)]">Aktivitas</dt>
            <dd className="font-semibold text-[var(--text-primary)]">{journal.title}</dd>
          </div>
          <div className="grid gap-1 py-3 sm:grid-cols-[140px_1fr]">
            <dt className="font-mono text-xs uppercase text-[var(--text-muted)]">Deskripsi</dt>
            <dd className="leading-relaxed text-[var(--text-secondary)]">{journal.desc}</dd>
          </div>
          <div className="grid gap-1 py-3 sm:grid-cols-[140px_1fr]">
            <dt className="font-mono text-xs uppercase text-[var(--text-muted)]">Hasil</dt>
            <dd className="rounded border-l-2 border-l-[var(--brand-forest)] bg-[var(--bg-subtle)] px-3 py-2 font-medium text-[var(--text-primary)]">
              {journal.result || 'Keluaran terdokumentasi pada catatan kegiatan harian.'}
            </dd>
          </div>
          <div className="grid gap-1 py-3 sm:grid-cols-[140px_1fr]">
            <dt className="font-mono text-xs uppercase text-[var(--text-muted)]">Pelaksana</dt>
            <dd className="flex flex-wrap items-center gap-2 text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--text-primary)]">
                {member ? `${member.fullName || member.name} (${member.division})` : journal.memberId}
              </span>
              <span className="status-pill status-neutral">{journal.category}</span>
              <span
                className={`status-pill ${
                  journal.status === 'Selesai'
                    ? 'status-done'
                    : journal.status === 'Revisi'
                      ? 'status-revision'
                      : 'status-progress'
                }`}
              >
                {journal.status}
              </span>
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-rule)] pt-4">
          {total > 1 ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectIndex?.((safeIndex - 1 + total) % total)}
                className="btn-ghost-sm text-xs"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                onClick={() => onSelectIndex?.((safeIndex + 1) % total)}
                className="btn-ghost-sm text-xs"
              >
                Berikutnya
              </button>
            </div>
          ) : (
            <span />
          )}
          <button type="button" onClick={onClose} className="btn-primary text-xs">
            Tutup Rincian
          </button>
        </div>
      </div>
    </div>
  )
}

export default memo(ActivityModal)
