import { useEffect, useState } from 'react'
import { login } from '../lib/auth'
import { CloseIcon } from './Icons'

export default function LoginPage({ members = [], logoUrl, onSuccess, onCancel }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  const handleQuickSelect = (accountUsername, defaultPassword = 'magang2026') => {
    setUsername(accountUsername)
    setPassword(defaultPassword)
    setError('')
  }

  const submit = (event) => {
    event.preventDefault()
    const result = login(username, password, members)
    if (result.success) {
      setError('')
      onSuccess(result.session)
      return
    }
    setError(result.error || 'Username atau password salah.')
    setPassword('')
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-dialog-title"
      data-lenis-prevent
      className="fixed inset-0 z-[100] overflow-y-auto bg-[var(--bg-canvas)]"
    >
      <div className="editorial-container flex min-h-full flex-col py-6">
        {/* Baris atas */}
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-rule)] pb-4">
          <div className="flex items-center gap-3">
            <img
              src={logoUrl || '/logo-kemhan.webp'}
              alt="Logo Kementerian Pertahanan RI"
              width="40"
              height="40"
              decoding="async"
              className="h-10 w-10 shrink-0 object-contain"
            />
            <div>
              <div className="font-serif text-base font-semibold text-[var(--text-primary)]">
                Portal Pengelolaan Laporan Magang
              </div>
              <div className="font-mono text-[11px] text-[var(--text-muted)]">
                Ditjen Kuathan Kemhan RI · SMKN 20 Jakarta
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="btn-outline text-xs"
            aria-label="Kembali ke halaman laporan"
          >
            <CloseIcon size={16} />
            <span>Kembali ke Laporan</span>
          </button>
        </div>

        {/* Grid konten login */}
        <div className="my-auto grid items-center gap-10 py-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-[var(--brand-crimson)]">
              Akses Anggota &amp; Administrator
            </div>
            <h1
              id="login-dialog-title"
              className="editorial-heading mt-2 text-3xl md:text-5xl"
            >
              Masuk ke Dashboard Laporan Magang
            </h1>
            <p className="mt-4 max-w-[54ch] text-sm leading-relaxed text-[var(--text-secondary)] md:text-base">
              Gunakan akun masing-masing siswa atau akun administrator untuk mengisi jurnal
              kegiatan harian 5 komponen, melengkapi biodata instansi dan pembimbing, mengunggah
              foto atau tautan video dokumentasi, serta memperbarui profil siswa.
            </p>

            {/* Pilih cepat akun */}
            <div className="mt-7">
              <div className="mb-2.5 font-mono text-xs font-semibold uppercase tracking-[0.05em] text-[var(--text-muted)]">
                Pilih Cepat Akun (Isi Otomatis Form):
              </div>
              <div className="flex flex-wrap gap-2">
                {members.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleQuickSelect(m.id, 'magang2026')}
                    className="filter-tab text-xs"
                  >
                    <span className="font-semibold text-[var(--text-primary)]">{m.name}</span>
                    <span className="text-[var(--text-muted)]">({m.role})</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleQuickSelect('admin', 'pkl2026')}
                  className="filter-tab border-[#8f181b] text-xs font-semibold text-[var(--brand-red)]"
                >
                  Administrator (Semua Data)
                </button>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2 font-mono text-xs text-[var(--text-muted)]">
              <span className="subtle-panel px-3 py-1.5">
                Password default anggota: <strong className="text-[var(--text-primary)]">magang2026</strong>
              </span>
              <span className="subtle-panel px-3 py-1.5">
                Password admin: <strong className="text-[var(--text-primary)]">pkl2026</strong>
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <form
              className="surface-card card-ceremonial-top p-6 md:p-7"
              onSubmit={submit}
            >
              <h2 className="font-serif text-2xl font-semibold text-[var(--text-primary)]">
                Login Akun
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Masukkan nama anggota (mis. ahmad, abimanyu) atau admin.
              </p>

              <label htmlFor="login-username" className="field-label mt-5">
                <span>Username / Nama Anggota</span>
                <input
                  id="login-username"
                  className="field-input"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoFocus
                  required
                  placeholder="contoh: ahmad atau admin"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value)
                    setError('')
                  }}
                />
              </label>

              <label htmlFor="login-password" className="field-label mt-4">
                <span>Password</span>
                <div className="relative">
                  <input
                    id="login-password"
                    className="field-input pr-24"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    placeholder="Masukkan password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      setError('')
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--brand-navy)] hover:bg-[var(--bg-subtle)]"
                    aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showPass ? 'Tutup' : 'Lihat'}
                  </button>
                </div>
              </label>

              {error ? (
                <div
                  role="alert"
                  className="mt-4 rounded border border-[var(--brand-crimson)]/40 bg-[var(--brand-crimson-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--brand-crimson)]"
                >
                  {error}
                </div>
              ) : null}

              <button type="submit" className="btn-primary mt-5 w-full">
                Masuk ke Dashboard
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
