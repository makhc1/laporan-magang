import { useEffect } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { fmtDateOnly, fmtDay } from '../lib/utils'
import { CloseIcon } from './Icons'

export default function ActivityModal({ journal, member, onClose }) {
  const reduce = useReducedMotion()

  useEffect(() => {
    if (!journal) return
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [journal, onClose])

  return (
    <AnimatePresence>
      {journal ? (
        <motion.div
          key="activity-modal-backdrop"
          data-lenis-prevent
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="activity-modal-title"
            initial={reduce ? false : { opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="surface-card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 md:p-7"
            style={{ boxShadow: 'var(--shadow-modal)' }}
          >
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
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--brand-navy)]"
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
                    {member ? `${member.name} (${member.division})` : journal.memberId}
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

            <div className="mt-6 flex justify-end border-t border-[var(--border-rule)] pt-4">
              <button type="button" onClick={onClose} className="btn-primary text-xs">
                Tutup Rincian
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
