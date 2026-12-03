import { useEffect, useMemo, useRef, useState } from 'react'
import { DOC_CATEGORIES, monthOf } from '../data/seed'
import {
  defaultJournalDate,
  nextEmptyPklDate,
  pklDayNumber,
  PKL_RANGE_LABEL,
  PKL_TOTAL_DAYS,
} from '../lib/pkl'
import {
  autoTitle,
  byDate,
  fmtDateOnly,
  fmtDay,
  isDirectVideoUrl,
  pad,
  parseYouTubeEmbedUrl,
} from '../lib/utils'
import { CloseIcon } from './Icons'

const CATEGORIES = [
  'Administrasi',
  'IT Support',
  'Operator',
  'Pengembangan',
  'Orientasi',
  'Pengujian',
  'Dokumentasi',
  'WFH',
  'Izin / Sakit',
]

function compressImageFile(file, maxWidth = 960, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Pilih file gambar (JPG, PNG, atau WebP).'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('File gambar tidak dapat diproses.'))
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1
        const w = Math.round(img.width * scale)
        const h = Math.round(img.height * scale)
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

export default function Dashboard({
  session,
  data,
  api,
  memberId,
  initialTab = 'journals',
  syncStatus,
  syncError,
  isSyncing,
  onMemberChange,
  onClose,
  onLogout,
}) {
  const isAdmin = session?.role === 'admin'
  const activeMemberId = isAdmin ? memberId : session?.memberId || memberId
  const activeMember =
    data.members.find((m) => m.id === activeMemberId) || data.members[0]

  const [tab, setTab] = useState(initialTab || 'journals')
  const [notice, setNotice] = useState('')
  const [noticeTone, setNoticeTone] = useState('ok') // 'ok' | 'err'

  const showMsg = (text, tone = 'ok') => {
    setNotice(text)
    setNoticeTone(tone)
  }

  useEffect(() => {
    if (initialTab) setTab(initialTab)
  }, [initialTab])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // ------------------- TAB 1: JURNAL HARIAN -------------------
  const memberJournals = useMemo(
    () =>
      data.journals
        .filter((j) => j.memberId === activeMember?.id)
        .sort(byDate),
    [activeMember?.id, data.journals],
  )
  const filledDates = useMemo(() => memberJournals.map((j) => j.date), [memberJournals])

  const [editingJournal, setEditingJournal] = useState(null)
  const [jForm, setJForm] = useState(() => ({
    date: defaultJournalDate(filledDates),
    category: 'Pengembangan',
    title: '',
    desc: '',
    result: '',
    status: 'Selesai',
  }))
  const [jSearch, setJSearch] = useState('')
  const [jMonth, setJMonth] = useState(0)
  const [armedDeleteJournal, setArmedDeleteJournal] = useState(null)

  useEffect(() => {
    setEditingJournal(null)
    setArmedDeleteJournal(null)
    setJForm({
      date: defaultJournalDate(
        data.journals.filter((j) => j.memberId === activeMember?.id).map((j) => j.date),
      ),
      category: 'Pengembangan',
      title: '',
      desc: '',
      result: '',
      status: 'Selesai',
    })
  }, [activeMember?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const startEditJournal = (journal) => {
    setEditingJournal(journal)
    setJForm({
      date: journal.date,
      category: journal.category || 'Pengembangan',
      title: journal.title || '',
      desc: journal.desc || '',
      result: journal.result || '',
      status: journal.status || 'Selesai',
    })
    showMsg(`Menyunting kegiatan tanggal ${fmtDateOnly(journal.date)}.`)
  }

  const handleSaveJournal = (mode) => async (event) => {
    event.preventDefault()
    if (!activeMember) return
    const desc = jForm.desc.trim()
    const result = jForm.result.trim()
    if (!desc) {
      showMsg('Deskripsi kegiatan wajib diisi.', 'err')
      return
    }
    if (!result) {
      showMsg('Kolom Hasil kegiatan wajib diisi agar memenuhi 5 komponen wajib.', 'err')
      return
    }

    const entry = {
      id: editingJournal ? editingJournal.id : `j-${activeMember.id}-${Date.now()}`,
      memberId: activeMember.id,
      date: jForm.date,
      month: monthOf(jForm.date),
      category: jForm.category || 'Pengembangan',
      title: jForm.title.trim() || autoTitle(desc),
      desc,
      result,
      photo: editingJournal?.photo || 'none',
      status: jForm.status || 'Selesai',
      isDraft: false,
    }

    const res = await api.saveJournal(entry, editingJournal?.id || null)
    if (res.success) {
      showMsg(
        res.warning ||
          (editingJournal
            ? 'Entri jurnal berhasil diperbarui.'
            : 'Entri jurnal baru berhasil disimpan.'),
      )
      setEditingJournal(null)
      const nextDate =
        mode === 'next' ? nextEmptyPklDate(jForm.date, [...filledDates, jForm.date]) : jForm.date
      setJForm({
        date: nextDate,
        category: jForm.category,
        title: '',
        desc: '',
        result: '',
        status: 'Selesai',
      })
    } else {
      showMsg(res.error || 'Gagal menyimpan jurnal.', 'err')
    }
  }

  const handleDeleteJournal = async (id) => {
    if (armedDeleteJournal !== id) {
      setArmedDeleteJournal(id)
      return
    }
    const res = await api.deleteJournal(id)
    setArmedDeleteJournal(null)
    if (res.success) {
      if (editingJournal?.id === id) setEditingJournal(null)
      showMsg(res.warning || 'Entri jurnal berhasil dihapus.')
    } else {
      showMsg(res.error || 'Gagal menghapus jurnal.', 'err')
    }
  }

  const filteredDashboardJournals = useMemo(() => {
    const q = jSearch.trim().toLowerCase()
    return memberJournals.filter((j) => {
      if (jMonth && j.month !== jMonth) return false
      if (!q) return true
      return `${j.date} ${j.title} ${j.desc} ${j.result || ''} ${j.category}`
        .toLowerCase()
        .includes(q)
    })
  }, [jMonth, jSearch, memberJournals])

  // ------------------- TAB 2: BIODATA INSTANSI -------------------
  const [companyForm, setCompanyForm] = useState(data.company)
  useEffect(() => {
    setCompanyForm(data.company)
  }, [data.company])

  const handleLogoUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const dataUrl = await compressImageFile(file, 360, 0.9)
      setCompanyForm((prev) => ({ ...prev, logoUrl: dataUrl }))
      showMsg('Logo siap disimpan. Klik Simpan Biodata Instansi untuk menerapkan.')
    } catch (err) {
      showMsg(err.message, 'err')
    }
  }

  const handleHeroPhotoUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const dataUrl = await compressImageFile(file, 1600, 0.84)
      setCompanyForm((prev) => ({ ...prev, heroPhotoUrl: dataUrl }))
      showMsg('Foto background Hero siap disimpan. Klik Simpan Biodata Instansi untuk menerapkan.')
    } catch (err) {
      showMsg(err.message, 'err')
    }
  }

  const handleBuildingPhotoUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const dataUrl = await compressImageFile(file, 960, 0.85)
      setCompanyForm((prev) => ({ ...prev, buildingPhotoUrl: dataUrl }))
      showMsg('Foto portrait gedung siap disimpan. Klik Simpan Biodata Instansi untuk menerapkan.')
    } catch (err) {
      showMsg(err.message, 'err')
    }
  }

  const handleSaveCompany = async (event) => {
    event.preventDefault()
    const isStillPlaceholder = String(companyForm.supervisorName || '').includes('[ISI')
    const res = await api.saveCompany({
      ...companyForm,
      supervisorPlaceholder: isStillPlaceholder,
    })
    if (res.success) {
      showMsg(res.warning || 'Biodata instansi berhasil disimpan.')
    } else {
      showMsg(res.error || 'Gagal menyimpan biodata instansi.', 'err')
    }
  }

  // ------------------- TAB 3: DOKUMENTASI FOTO & VIDEO -------------------
  const [videoForm, setVideoForm] = useState(data.documentations.video)
  useEffect(() => {
    setVideoForm(data.documentations.video)
  }, [data.documentations.video])

  const [editingPhotoId, setEditingPhotoId] = useState(null)
  const [photoForm, setPhotoForm] = useState({
    title: '',
    caption: '',
    category: DOC_CATEGORIES[0],
    date: '2026-10-15',
    memberId: activeMember?.id || 'ahmad',
    imageUrl: '',
  })
  const [armedDeletePhoto, setArmedDeletePhoto] = useState(null)

  const startEditPhoto = (photo) => {
    setEditingPhotoId(photo.id)
    setPhotoForm({
      title: photo.title || '',
      caption: photo.caption || '',
      category: photo.category || DOC_CATEGORIES[0],
      date: photo.date || '2026-10-15',
      memberId: photo.memberId || activeMember?.id || 'ahmad',
      imageUrl: photo.imageUrl || '',
    })
    showMsg(`Menyunting foto: ${photo.title}`)
  }

  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const dataUrl = await compressImageFile(file, 960, 0.8)
      setPhotoForm((prev) => ({ ...prev, imageUrl: dataUrl }))
      showMsg('Foto berhasil dimuat dan dikompresi. Klik Simpan Foto untuk menyimpan.')
    } catch (err) {
      showMsg(err.message, 'err')
    }
  }

  const handleSavePhoto = async (event) => {
    event.preventDefault()
    if (!photoForm.title.trim() || !photoForm.caption.trim()) {
      showMsg('Judul dan caption foto wajib diisi.', 'err')
      return
    }
    const existing = data.documentations.photos || []
    const nextPhoto = {
      id: editingPhotoId || `doc-photo-${Date.now()}`,
      title: photoForm.title.trim(),
      caption: photoForm.caption.trim(),
      category: photoForm.category,
      date: photoForm.date,
      memberId: photoForm.memberId,
      imageUrl: photoForm.imageUrl.trim(),
      isPlaceholder: !photoForm.imageUrl.trim(),
    }

    const nextPhotos = editingPhotoId
      ? existing.map((p) => (p.id === editingPhotoId ? nextPhoto : p))
      : [...existing, nextPhoto]

    const res = await api.saveDocumentations({
      ...data.documentations,
      photos: nextPhotos,
    })
    if (res.success) {
      showMsg(
        res.warning ||
          (editingPhotoId ? 'Foto dokumentasi diperbarui.' : 'Foto dokumentasi baru ditambahkan.'),
      )
      setEditingPhotoId(null)
      setPhotoForm({
        title: '',
        caption: '',
        category: DOC_CATEGORIES[0],
        date: '2026-10-15',
        memberId: activeMember?.id || 'ahmad',
        imageUrl: '',
      })
    } else {
      showMsg(res.error || 'Gagal menyimpan dokumentasi foto.', 'err')
    }
  }

  const handleDeletePhoto = async (id) => {
    if (armedDeletePhoto !== id) {
      setArmedDeletePhoto(id)
      return
    }
    const nextPhotos = (data.documentations.photos || []).filter((p) => p.id !== id)
    const res = await api.saveDocumentations({
      ...data.documentations,
      photos: nextPhotos,
    })
    setArmedDeletePhoto(null)
    if (res.success) {
      if (editingPhotoId === id) setEditingPhotoId(null)
      showMsg(res.warning || 'Foto berhasil dihapus.')
    } else {
      showMsg(res.error || 'Gagal menghapus foto.', 'err')
    }
  }

  const handleSaveVideo = async (event) => {
    event.preventDefault()
    const nextVideo = {
      ...videoForm,
      title: videoForm.title.trim() || 'Video Dokumentasi Magang',
      caption: videoForm.caption.trim(),
      videoUrl: videoForm.videoUrl.trim(),
      isPlaceholder: !videoForm.videoUrl.trim(),
    }
    const res = await api.saveDocumentations({
      ...data.documentations,
      video: nextVideo,
    })
    if (res.success) {
      showMsg(res.warning || 'Video dokumentasi berhasil disimpan.')
    } else {
      showMsg(res.error || 'Gagal menyimpan video dokumentasi.', 'err')
    }
  }

  // ------------------- TAB 4: PROFIL SISWA & PROYEK -------------------
  const [profileForm, setProfileForm] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const [editingProject, setEditingProject] = useState(null)
  const [projForm, setProjForm] = useState({
    title: '',
    metric: '',
    desc: '',
    tags: '',
  })

  useEffect(() => {
    if (!activeMember) return
    setProfileForm({
      name: activeMember.name || '',
      fullName: activeMember.fullName || '',
      nis: activeMember.nis || '',
      studentClass: activeMember.studentClass || 'XI RPL',
      major: activeMember.major || 'Rekayasa Perangkat Lunak (RPL)',
      school: activeMember.school || 'SMK Negeri 20 Jakarta',
      placement: activeMember.placement || 'Ditjen Kuathan Kementerian Pertahanan RI',
      role: activeMember.role || '',
      division: activeMember.division || '',
      photoUrl: activeMember.photoUrl || '',
      bio: activeMember.bio || '',
      competenciesText: (activeMember.competencies || []).join('\n'),
      toolsText: (activeMember.tools || []).join(', '),
      experience: activeMember.experience || '',
      github: activeMember.social?.github || '',
      linkedin: activeMember.social?.linkedin || '',
      email: activeMember.social?.email || '',
    })
    setEditingProject(null)
    setProjForm({ title: '', metric: '', desc: '', tags: '' })
  }, [activeMember])

  const handleProfilePhotoUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const dataUrl = await compressImageFile(file, 640, 0.85)
      setProfileForm((prev) => ({ ...prev, photoUrl: dataUrl }))
      showMsg('Foto profil siap disimpan. Klik Simpan Profil Siswa.')
    } catch (err) {
      showMsg(err.message, 'err')
    }
  }

  const handleSaveProfile = async (event) => {
    event.preventDefault()
    if (!activeMember || !profileForm) return
    const patch = {
      name: profileForm.name.trim() || activeMember.name,
      fullName: profileForm.fullName.trim() || profileForm.name.trim(),
      nis: profileForm.nis.trim(),
      studentClass: profileForm.studentClass.trim() || 'XI RPL',
      major: profileForm.major.trim() || 'Rekayasa Perangkat Lunak (RPL)',
      school: profileForm.school.trim() || 'SMK Negeri 20 Jakarta',
      placement: profileForm.placement.trim() || 'Ditjen Kuathan Kementerian Pertahanan RI',
      role: profileForm.role.trim(),
      division: profileForm.division.trim(),
      photoUrl: profileForm.photoUrl.trim(),
      bio: profileForm.bio.trim(),
      competencies: profileForm.competenciesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      tools: profileForm.toolsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      experience: profileForm.experience.trim(),
      social: {
        github: profileForm.github.trim(),
        linkedin: profileForm.linkedin.trim(),
        email: profileForm.email.trim(),
      },
    }
    const res = await api.saveProfile(activeMember.id, patch)
    if (res.success) {
      showMsg(res.warning || `Profil ${patch.name} berhasil disimpan.`)
    } else {
      showMsg(res.error || 'Gagal menyimpan profil siswa.', 'err')
    }
  }

  const handlePasswordChange = async (event) => {
    event.preventDefault()
    if (!activeMember || newPassword.trim().length < 4) {
      showMsg('Password baru minimal 4 karakter.', 'err')
      return
    }
    const res = await api.changePassword(activeMember.id, newPassword.trim())
    if (res.success) {
      setNewPassword('')
      showMsg(res.warning || 'Password login berhasil diperbarui.')
    } else {
      showMsg(res.error || 'Gagal memperbarui password.', 'err')
    }
  }

  const memberProjects = useMemo(
    () => data.projects.filter((p) => p.memberId === activeMember?.id),
    [activeMember?.id, data.projects],
  )

  const handleSaveProject = async (event) => {
    event.preventDefault()
    if (!activeMember || !projForm.title.trim()) {
      showMsg('Judul proyek wajib diisi.', 'err')
      return
    }
    const entry = {
      id: editingProject ? editingProject.id : `proj-${activeMember.id}-${Date.now()}`,
      memberId: activeMember.id,
      title: projForm.title.trim(),
      metric: projForm.metric.trim() || 'Keluaran Magang',
      mock: editingProject?.mock || 'web',
      desc: projForm.desc.trim(),
      tags: projForm.tags
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    }
    const res = await api.saveProject(entry, editingProject?.id || null)
    if (res.success) {
      showMsg(res.warning || 'Proyek berhasil disimpan.')
      setEditingProject(null)
      setProjForm({ title: '', metric: '', desc: '', tags: '' })
    } else {
      showMsg(res.error || 'Gagal menyimpan proyek.', 'err')
    }
  }

  // ------------------- TAB 5: SISTEM & CADANGAN -------------------
  const importRef = useRef(null)
  const [newMemberForm, setNewMemberForm] = useState({ name: '', role: '', division: '' })

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `laporan-magang-ditjen-kuathan-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    showMsg('Berkas cadangan JSON berhasil diunduh.')
  }

  const handleImportJson = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const res = await api.importData(parsed)
      if (res.success) showMsg(res.warning || 'Data cadangan JSON berhasil diimpor.')
      else showMsg(res.error || 'Gagal mengimpor data.', 'err')
    } catch {
      showMsg('Format file JSON tidak valid.', 'err')
    }
    event.target.value = ''
  }

  const handleAddMember = async (event) => {
    event.preventDefault()
    if (!newMemberForm.name.trim()) return
    const id = newMemberForm.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    if (!id || data.members.some((m) => m.id === id)) {
      showMsg('Nama/ID anggota sudah terdaftar.', 'err')
      return
    }
    const res = await api.addMember({
      id,
      name: newMemberForm.name.trim(),
      fullName: newMemberForm.name.trim(),
      nis: '',
      studentClass: 'XI RPL',
      major: 'Rekayasa Perangkat Lunak (RPL)',
      school: 'SMK Negeri 20 Jakarta',
      placement: data.company.shortName,
      role: newMemberForm.role.trim() || 'Peserta Magang',
      division: newMemberForm.division.trim() || 'Pengembangan Web',
      build: 'LIGHT',
      sx: 1,
      sy: 1,
      aura: '#8f181b',
      skin: '#d9a07a',
      hair: 'crop',
      hairColor: '#1a1410',
      photoUrl: '',
      bio: 'Peserta magang industri kelas XI RPL SMK Negeri 20 Jakarta.',
      competencies: ['Pengembangan Perangkat Lunak'],
      tools: ['VS Code', 'Git'],
      experience: 'Mengikuti kegiatan magang industri selama 2 bulan.',
      social: { github: '', linkedin: '', email: '' },
    })
    if (res.success) {
      setNewMemberForm({ name: '', role: '', division: '' })
      onMemberChange(id)
      showMsg(res.warning || `Anggota ${newMemberForm.name.trim()} ditambahkan.`)
    } else {
      showMsg(res.error || 'Gagal menambahkan anggota.', 'err')
    }
  }

  const tabs = [
    { id: 'journals', label: `Jurnal Harian (${memberJournals.length})` },
    { id: 'company', label: 'Biodata Instansi' },
    { id: 'docs', label: `Dokumentasi (${data.documentations.photos.length} + 1)` },
    { id: 'profile', label: 'Profil Siswa & Proyek' },
    { id: 'system', label: 'Cadangan & Tim' },
  ]

  const videoPreviewType = parseYouTubeEmbedUrl(videoForm.videoUrl)
    ? 'Embed YouTube siap diputar'
    : isDirectVideoUrl(videoForm.videoUrl)
      ? 'File video langsung siap diputar'
      : 'Belum ada tautan video (menggunakan slot awal)'

  const progressPct = Math.min(100, Math.round((new Set(filledDates).size / PKL_TOTAL_DAYS) * 100))

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dashboard-title"
      data-lenis-prevent
      className="fixed inset-0 z-[100] overflow-y-auto bg-[var(--bg-canvas)]"
    >
      {/* Header sticky Dashboard */}
      <div className="sticky top-0 z-10 border-b border-[var(--border-rule)] bg-[var(--bg-header)] backdrop-blur-sm">
        <div className="editorial-container flex flex-wrap items-center justify-between gap-3 py-3.5">
          <div>
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--brand-crimson)]">
              Dashboard Pengelolaan · {isAdmin ? 'Administrator' : `Siswa (${session?.name})`}
            </div>
            <h1 id="dashboard-title" className="font-serif text-xl font-semibold text-[var(--text-primary)]">
              Kelola Laporan Magang ({activeMember?.name})
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin ? (
              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span className="font-mono">Anggota:</span>
                <select
                  value={activeMember?.id || ''}
                  onChange={(e) => onMemberChange(e.target.value)}
                  className="field-input min-h-[38px] w-auto py-1 text-xs"
                >
                  {data.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <button type="button" onClick={onLogout} className="btn-ghost-sm text-xs">
              Keluar Akun
            </button>
            <button type="button" onClick={onClose} className="btn-primary text-xs">
              <CloseIcon size={15} />
              <span>Kembali ke Laporan</span>
            </button>
          </div>
        </div>
      </div>

      <div className="editorial-container py-7 pb-16">
        {/* Baris Status & Notifikasi */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--border-rule)] bg-[var(--bg-surface)] px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`status-pill ${
                syncStatus === 'connected' ? 'status-done' : 'status-progress'
              }`}
            >
              {syncStatus === 'connected'
                ? 'Supabase Realtime Aktif'
                : syncStatus === 'loading' || isSyncing
                  ? 'Menyinkronkan...'
                  : 'Penyimpanan Lokal Aktif'}
            </span>
            {syncError ? <span className="text-[var(--text-muted)]">{syncError}</span> : null}
          </div>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            Periode: {PKL_RANGE_LABEL}
          </span>
        </div>

        {notice ? (
          <div
            role="status"
            className={`mb-5 flex items-center justify-between gap-3 rounded border px-4 py-3 text-xs font-medium ${
              noticeTone === 'err'
                ? 'border-[var(--brand-crimson)]/40 bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)]'
                : 'border-[var(--brand-forest)]/40 bg-[var(--brand-forest-soft)] text-[var(--brand-forest)]'
            }`}
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice('')}
              className="font-mono underline"
            >
              Tutup
            </button>
          </div>
        ) : null}

        {/* Navigasi Tab Dashboard */}
        <div role="tablist" aria-label="Menu dashboard" className="mb-7 flex flex-wrap gap-2">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`filter-tab ${tab === item.id ? 'filter-tab-active' : ''}`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* ================= TAB 1: JURNAL HARIAN ================= */}
        {tab === 'journals' ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSaveJournal('stay')}
              className="surface-card space-y-4 p-5 lg:col-span-5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-rule)] pb-3">
                <h2 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
                  {editingJournal ? 'Sunting Entri Jurnal' : 'Tambah Jurnal Harian'}
                </h2>
                <span className="font-mono text-xs text-[var(--brand-crimson)]">
                  Hari ke-{pklDayNumber(jForm.date) || '-'}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="field-label">
                  <span>Tanggal ({fmtDay(jForm.date)})</span>
                  <input
                    type="date"
                    required
                    value={jForm.date}
                    onChange={(e) => setJForm((f) => ({ ...f, date: e.target.value }))}
                    className="field-input"
                  />
                </label>

                <label className="field-label">
                  <span>Kategori</span>
                  <select
                    value={jForm.category}
                    onChange={(e) => setJForm((f) => ({ ...f, category: e.target.value }))}
                    className="field-input"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="field-label">
                <span>Aktivitas (Judul Kegiatan)</span>
                <input
                  type="text"
                  value={jForm.title}
                  onChange={(e) => setJForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Contoh: Implementasi halaman Biodata Instansi"
                  className="field-input"
                />
              </label>

              <label className="field-label">
                <span>Deskripsi Kegiatan *</span>
                <textarea
                  rows="3"
                  required
                  value={jForm.desc}
                  onChange={(e) => setJForm((f) => ({ ...f, desc: e.target.value }))}
                  placeholder="Jelaskan rincian proses kerja yang dilakukan hari ini..."
                  className="field-input min-h-[96px]"
                />
              </label>

              <label className="field-label">
                <span>Hasil / Output Kegiatan * (Wajib)</span>
                <textarea
                  rows="2"
                  required
                  value={jForm.result}
                  onChange={(e) => setJForm((f) => ({ ...f, result: e.target.value }))}
                  placeholder="Contoh: Halaman profil selesai dibangun dan lolos uji tampilan mobile."
                  className="field-input min-h-[76px]"
                />
              </label>

              <label className="field-label">
                <span>Status</span>
                <select
                  value={jForm.status}
                  onChange={(e) => setJForm((f) => ({ ...f, status: e.target.value }))}
                  className="field-input"
                >
                  <option value="Selesai">Selesai</option>
                  <option value="Berjalan">Berjalan</option>
                  <option value="Revisi">Revisi</option>
                </select>
              </label>

              <div className="flex flex-wrap gap-2 pt-2">
                <button type="submit" className="btn-primary text-xs">
                  {editingJournal ? 'Simpan Perubahan' : 'Simpan Jurnal'}
                </button>
                {!editingJournal ? (
                  <button
                    type="button"
                    onClick={handleSaveJournal('next')}
                    className="btn-outline text-xs"
                  >
                    Simpan &amp; Lanjut Tanggal Kosong
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingJournal(null)
                      setJForm((f) => ({ ...f, title: '', desc: '', result: '' }))
                    }}
                    className="btn-outline text-xs"
                  >
                    Batal Edit
                  </button>
                )}
              </div>
            </form>

            {/* Daftar Jurnal Milik Anggota */}
            <div className="space-y-4 lg:col-span-7">
              <div className="surface-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Progres Hari Kerja ({activeMember?.name})
                  </span>
                  <span className="font-mono text-[var(--brand-forest)]">
                    {new Set(filledDates).size} / {PKL_TOTAL_DAYS} hari ({progressPct}%)
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-[2px] bg-[var(--bg-subtle)]">
                  <div
                    className="h-full bg-[#1f5c42]"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <input
                    type="search"
                    value={jSearch}
                    onChange={(e) => setJSearch(e.target.value)}
                    placeholder="Cari jurnal anggota ini..."
                    aria-label="Cari jurnal di dashboard"
                    className="field-input min-w-[200px] flex-1"
                  />
                  <select
                    value={jMonth}
                    onChange={(e) => setJMonth(Number(e.target.value))}
                    aria-label="Filter bulan di dashboard"
                    className="field-input w-auto"
                  >
                    <option value={0}>Semua Bulan</option>
                    <option value={1}>Oktober 2026</option>
                    <option value={2}>November 2026</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2.5">
                {filteredDashboardJournals.length ? (
                  filteredDashboardJournals.map((j) => (
                    <div
                      key={j.id}
                      className="surface-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-start"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                          <span className="font-semibold text-[var(--brand-crimson)]">
                            {fmtDay(j.date)}, {fmtDateOnly(j.date)}
                          </span>
                          <span className="status-pill status-neutral">{j.category}</span>
                          {j.isDraft ? (
                            <span className="status-pill status-progress">Draf</span>
                          ) : null}
                        </div>
                        <div className="mt-1 font-serif text-base font-semibold text-[var(--text-primary)]">
                          {j.title}
                        </div>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">{j.desc}</p>
                        <p className="mt-1 text-xs font-medium text-[var(--brand-forest)]">
                          Hasil: {j.result}
                        </p>
                      </div>

                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => startEditJournal(j)}
                          className="btn-ghost-sm text-xs"
                        >
                          Sunting
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteJournal(j.id)}
                          className={`btn-ghost-sm text-xs ${
                            armedDeleteJournal === j.id
                              ? 'border-[#8f181b] bg-[#8f181b] text-white'
                              : 'text-[var(--brand-crimson)]'
                          }`}
                        >
                          {armedDeleteJournal === j.id ? 'Konfirmasi Hapus' : 'Hapus'}
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="surface-card p-8 text-center font-mono text-xs text-[var(--text-muted)]">
                    Belum ada entri jurnal pada filter ini.
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}

        {/* ================= TAB 2: BIODATA INSTANSI ================= */}
        {tab === 'company' ? (
          <form onSubmit={handleSaveCompany} className="surface-card space-y-5 p-6">
            <div className="border-b border-[var(--border-rule)] pb-3">
              <h2 className="font-serif text-2xl font-semibold text-[var(--text-primary)]">
                Sunting Biodata Perusahaan / Instansi (Menu 1)
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Lengkapi nama pembimbing industri, jabatan, atau unggah logo resmi instansi.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="field-label">
                <span>Nama Lengkap Instansi / Perusahaan</span>
                <input
                  className="field-input"
                  value={companyForm.name}
                  onChange={(e) => setCompanyForm((c) => ({ ...c, name: e.target.value }))}
                />
              </label>
              <label className="field-label">
                <span>Instansi Induk / Kementerian</span>
                <input
                  className="field-input"
                  value={companyForm.parentInstitution}
                  onChange={(e) =>
                    setCompanyForm((c) => ({ ...c, parentInstitution: e.target.value }))
                  }
                />
              </label>
              <label className="field-label">
                <span>Nama Pembimbing Industri *</span>
                <input
                  className="field-input"
                  value={companyForm.supervisorName}
                  onChange={(e) =>
                    setCompanyForm((c) => ({ ...c, supervisorName: e.target.value }))
                  }
                />
              </label>
              <label className="field-label">
                <span>Jabatan Pembimbing Industri *</span>
                <input
                  className="field-input"
                  value={companyForm.supervisorTitle}
                  onChange={(e) =>
                    setCompanyForm((c) => ({ ...c, supervisorTitle: e.target.value }))
                  }
                />
              </label>
              <label className="field-label">
                <span>Unit Kerja Pembimbing</span>
                <input
                  className="field-input"
                  value={companyForm.supervisorUnit || ''}
                  onChange={(e) =>
                    setCompanyForm((c) => ({ ...c, supervisorUnit: e.target.value }))
                  }
                />
              </label>
              <label className="field-label">
                <span>Telepon / Kontak Instansi</span>
                <input
                  className="field-input"
                  value={companyForm.phone}
                  onChange={(e) => setCompanyForm((c) => ({ ...c, phone: e.target.value }))}
                />
              </label>
              <label className="field-label md:col-span-2">
                <span>Alamat Lengkap Instansi</span>
                <input
                  className="field-input"
                  value={companyForm.address}
                  onChange={(e) => setCompanyForm((c) => ({ ...c, address: e.target.value }))}
                />
              </label>
              <label className="field-label">
                <span>Website Resmi</span>
                <input
                  type="url"
                  className="field-input"
                  value={companyForm.website}
                  onChange={(e) => setCompanyForm((c) => ({ ...c, website: e.target.value }))}
                />
              </label>
              <label className="field-label">
                <span>Logo Instansi (URL atau Unggah File)</span>
                <div className="flex gap-2">
                  <input
                    className="field-input flex-1"
                    placeholder="https://... atau unggah file di samping"
                    value={companyForm.logoUrl || ''}
                    onChange={(e) => setCompanyForm((c) => ({ ...c, logoUrl: e.target.value }))}
                  />
                  <label className="btn-outline shrink-0 text-xs">
                    Unggah
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </label>
              <div className="field-label md:col-span-2">
                <span>
                  Foto Background Hero Tim (Opsional · kosongkan untuk 4 foto tim bawaan)
                </span>
                <div className="flex flex-wrap gap-2">
                  <input
                    aria-label="URL foto background Hero tim"
                    className="field-input min-w-[220px] flex-1"
                    placeholder="Kosongkan untuk 4 foto tim bawaan, atau tempel URL / unggah foto"
                    value={companyForm.heroPhotoUrl || ''}
                    onChange={(e) =>
                      setCompanyForm((c) => ({ ...c, heroPhotoUrl: e.target.value }))
                    }
                  />
                  <label className="btn-outline shrink-0 text-xs">
                    Unggah Foto Landscape
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleHeroPhotoUpload}
                      className="sr-only"
                    />
                  </label>
                  {companyForm.heroPhotoUrl ? (
                    <button
                      type="button"
                      onClick={() => setCompanyForm((c) => ({ ...c, heroPhotoUrl: '' }))}
                      className="btn-ghost-sm shrink-0 text-xs"
                    >
                      Pakai 4 Foto Bawaan
                    </button>
                  ) : null}
                </div>
                <div className="mt-2 overflow-hidden rounded border border-[var(--border-rule)] bg-[var(--bg-subtle)]">
                  <img
                    src={companyForm.heroPhotoUrl || '/hero/fotosatu.webp'}
                    alt="Pratinjau background foto landscape Hero"
                    width="800"
                    height="450"
                    decoding="async"
                    className="aspect-[16/9] max-h-48 w-full object-cover"
                  />
                </div>
              </div>
              <div className="field-label md:col-span-2">
                <span>Foto Portrait Gedung Instansi (Menu 1 · Rasio 4:5)</span>
                <div className="flex flex-wrap gap-2">
                  <input
                    aria-label="URL foto portrait gedung instansi"
                    className="field-input min-w-[220px] flex-1"
                    placeholder="/gedung-kuathan.webp atau https://... atau unggah file di samping"
                    value={companyForm.buildingPhotoUrl || ''}
                    onChange={(e) =>
                      setCompanyForm((c) => ({ ...c, buildingPhotoUrl: e.target.value }))
                    }
                  />
                  <label className="btn-outline shrink-0 text-xs">
                    Unggah Foto Portrait
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBuildingPhotoUpload}
                      className="sr-only"
                    />
                  </label>
                  {companyForm.buildingPhotoUrl ? (
                    <button
                      type="button"
                      onClick={() => setCompanyForm((c) => ({ ...c, buildingPhotoUrl: '' }))}
                      className="btn-ghost-sm shrink-0 text-xs"
                    >
                      Hapus Foto
                    </button>
                  ) : null}
                </div>
                <input
                  aria-label="Keterangan foto gedung instansi"
                  className="field-input mt-2"
                  placeholder="Keterangan / caption foto gedung Ditjen Kuathan..."
                  value={companyForm.buildingPhotoCaption || ''}
                  onChange={(e) =>
                    setCompanyForm((c) => ({ ...c, buildingPhotoCaption: e.target.value }))
                  }
                />
                {companyForm.buildingPhotoUrl ? (
                  <div className="mt-2 max-w-[200px] overflow-hidden rounded border border-[var(--border-rule)] bg-[var(--bg-subtle)]">
                    <img
                      src={companyForm.buildingPhotoUrl}
                      alt="Pratinjau foto portrait gedung instansi"
                      width="200"
                      height="250"
                      decoding="async"
                      className="aspect-[4/5] w-full object-cover"
                    />
                  </div>
                ) : null}
              </div>
              <label className="field-label md:col-span-2">
                <span>Bidang Usaha / Sektor</span>
                <textarea
                  rows="2"
                  className="field-input min-h-[74px]"
                  value={companyForm.sector}
                  onChange={(e) => setCompanyForm((c) => ({ ...c, sector: e.target.value }))}
                />
              </label>
              <label className="field-label md:col-span-2">
                <span>Sejarah Singkat</span>
                <textarea
                  rows="4"
                  className="field-input min-h-[110px]"
                  value={companyForm.history}
                  onChange={(e) => setCompanyForm((c) => ({ ...c, history: e.target.value }))}
                />
              </label>
              <label className="field-label md:col-span-2">
                <span>Visi Instansi</span>
                <textarea
                  rows="2"
                  className="field-input min-h-[74px]"
                  value={companyForm.vision}
                  onChange={(e) => setCompanyForm((c) => ({ ...c, vision: e.target.value }))}
                />
              </label>
            </div>

            <div className="flex justify-end border-t border-[var(--border-rule)] pt-4">
              <button type="submit" className="btn-primary text-xs">
                Simpan Biodata Instansi
              </button>
            </div>
          </form>
        ) : null}

        {/* ================= TAB 3: DOKUMENTASI FOTO & VIDEO ================= */}
        {tab === 'docs' ? (
          <div className="space-y-8">
            {/* Form Video Dokumentasi */}
            <form onSubmit={handleSaveVideo} className="surface-card space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-rule)] pb-3">
                <h2 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
                  Video Dokumentasi (Minimal 1 Video)
                </h2>
                <span className="status-pill status-neutral">{videoPreviewType}</span>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="field-label">
                  <span>Judul Video</span>
                  <input
                    className="field-input"
                    value={videoForm.title}
                    onChange={(e) => setVideoForm((v) => ({ ...v, title: e.target.value }))}
                  />
                </label>
                <label className="field-label">
                  <span>Tautan YouTube atau Path File MP4/WebM</span>
                  <input
                    className="field-input"
                    placeholder="Contoh: https://youtu.be/xxxxx atau /video/magang.mp4"
                    value={videoForm.videoUrl}
                    onChange={(e) => setVideoForm((v) => ({ ...v, videoUrl: e.target.value }))}
                  />
                </label>
                <label className="field-label">
                  <span>Kategori</span>
                  <select
                    className="field-input"
                    value={videoForm.category}
                    onChange={(e) => setVideoForm((v) => ({ ...v, category: e.target.value }))}
                  >
                    {DOC_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  <span>Tanggal</span>
                  <input
                    type="date"
                    className="field-input"
                    value={videoForm.date}
                    onChange={(e) => setVideoForm((v) => ({ ...v, date: e.target.value }))}
                  />
                </label>
                <label className="field-label md:col-span-2">
                  <span>Keterangan / Caption Video</span>
                  <textarea
                    rows="2"
                    className="field-input min-h-[74px]"
                    value={videoForm.caption}
                    onChange={(e) => setVideoForm((v) => ({ ...v, caption: e.target.value }))}
                  />
                </label>
              </div>
              <button type="submit" className="btn-primary text-xs">
                Simpan Video Dokumentasi
              </button>
            </form>

            {/* Form + Daftar Galeri Foto */}
            <div className="grid gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleSavePhoto}
                className="surface-card space-y-4 p-5 lg:col-span-5"
              >
                <h2 className="border-b border-[var(--border-rule)] pb-3 font-serif text-xl font-semibold text-[var(--text-primary)]">
                  {editingPhotoId ? 'Sunting Foto Dokumentasi' : 'Tambah Foto Baru'}
                </h2>

                <label className="field-label">
                  <span>Judul Foto *</span>
                  <input
                    required
                    className="field-input"
                    value={photoForm.title}
                    onChange={(e) => setPhotoForm((p) => ({ ...p, title: e.target.value }))}
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="field-label">
                    <span>Kategori</span>
                    <select
                      className="field-input"
                      value={photoForm.category}
                      onChange={(e) => setPhotoForm((p) => ({ ...p, category: e.target.value }))}
                    >
                      {DOC_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field-label">
                    <span>Tanggal</span>
                    <input
                      type="date"
                      className="field-input"
                      value={photoForm.date}
                      onChange={(e) => setPhotoForm((p) => ({ ...p, date: e.target.value }))}
                    />
                  </label>
                </div>

                <label className="field-label">
                  <span>Sumber Foto (Unggah dari Laptop atau Tempel URL)</span>
                  <div className="flex gap-2">
                    <input
                      className="field-input flex-1"
                      placeholder="/foto/kegiatan-1.jpg atau https://..."
                      value={photoForm.imageUrl}
                      onChange={(e) => setPhotoForm((p) => ({ ...p, imageUrl: e.target.value }))}
                    />
                    <label className="btn-outline shrink-0 text-xs">
                      Pilih File
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </label>

                {photoForm.imageUrl ? (
                  <img
                    src={photoForm.imageUrl}
                    alt="Pratinjau foto"
                    width="400"
                    height="300"
                    className="aspect-[4/3] w-full rounded border border-[var(--border-rule)] object-cover"
                  />
                ) : null}

                <label className="field-label">
                  <span>Caption / Keterangan Foto *</span>
                  <textarea
                    rows="3"
                    required
                    className="field-input min-h-[84px]"
                    value={photoForm.caption}
                    onChange={(e) => setPhotoForm((p) => ({ ...p, caption: e.target.value }))}
                  />
                </label>

                <div className="flex flex-wrap gap-2">
                  <button type="submit" className="btn-primary text-xs">
                    {editingPhotoId ? 'Simpan Perubahan Foto' : 'Tambahkan ke Galeri'}
                  </button>
                  {editingPhotoId ? (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPhotoId(null)
                        setPhotoForm({
                          title: '',
                          caption: '',
                          category: DOC_CATEGORIES[0],
                          date: '2026-10-15',
                          memberId: activeMember?.id || 'ahmad',
                          imageUrl: '',
                        })
                      }}
                      className="btn-outline text-xs"
                    >
                      Batal
                    </button>
                  ) : null}
                </div>
              </form>

              <div className="space-y-2.5 lg:col-span-7">
                {(data.documentations.photos || []).map((photo, idx) => (
                  <div
                    key={photo.id}
                    className="surface-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                        <span className="font-semibold text-[var(--brand-crimson)]">
                          #{pad(idx + 1)} · {photo.category}
                        </span>
                        <span className="text-[var(--text-muted)]">{fmtDateOnly(photo.date)}</span>
                        {!photo.imageUrl ? (
                          <span className="status-pill status-progress">Belum Ada File Foto</span>
                        ) : (
                          <span className="status-pill status-done">Foto Terpasang</span>
                        )}
                      </div>
                      <div className="mt-1 font-serif text-base font-semibold text-[var(--text-primary)]">
                        {photo.title}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-[var(--text-secondary)]">
                        {photo.caption}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => startEditPhoto(photo)}
                        className="btn-ghost-sm text-xs"
                      >
                        Sunting / Unggah
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePhoto(photo.id)}
                        className={`btn-ghost-sm text-xs ${
                          armedDeletePhoto === photo.id
                            ? 'border-[#8f181b] bg-[#8f181b] text-white'
                            : 'text-[var(--brand-crimson)]'
                        }`}
                      >
                        {armedDeletePhoto === photo.id ? 'Konfirmasi' : 'Hapus'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* ================= TAB 4: PROFIL SISWA & PROYEK ================= */}
        {tab === 'profile' && profileForm ? (
          <div className="space-y-8">
            <form onSubmit={handleSaveProfile} className="surface-card space-y-4 p-6">
              <h2 className="border-b border-[var(--border-rule)] pb-3 font-serif text-2xl font-semibold text-[var(--text-primary)]">
                Biodata &amp; Portofolio Siswa ({activeMember?.name})
              </h2>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="field-label">
                  <span>Nama Lengkap</span>
                  <input
                    className="field-input"
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                  />
                </label>
                <label className="field-label">
                  <span>Nama Panggilan</span>
                  <input
                    className="field-input"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                  />
                </label>
                <label className="field-label">
                  <span>NIS (Opsional)</span>
                  <input
                    className="field-input"
                    value={profileForm.nis}
                    onChange={(e) => setProfileForm((p) => ({ ...p, nis: e.target.value }))}
                  />
                </label>
                <label className="field-label">
                  <span>Kelas</span>
                  <input
                    className="field-input"
                    value={profileForm.studentClass}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, studentClass: e.target.value }))
                    }
                  />
                </label>
                <label className="field-label">
                  <span>Jurusan</span>
                  <input
                    className="field-input"
                    value={profileForm.major}
                    onChange={(e) => setProfileForm((p) => ({ ...p, major: e.target.value }))}
                  />
                </label>
                <label className="field-label">
                  <span>Nama Sekolah</span>
                  <input
                    className="field-input"
                    value={profileForm.school}
                    onChange={(e) => setProfileForm((p) => ({ ...p, school: e.target.value }))}
                  />
                </label>
                <label className="field-label">
                  <span>Peran / Role</span>
                  <input
                    className="field-input"
                    value={profileForm.role}
                    onChange={(e) => setProfileForm((p) => ({ ...p, role: e.target.value }))}
                  />
                </label>
                <label className="field-label">
                  <span>Divisi Kerja</span>
                  <input
                    className="field-input"
                    value={profileForm.division}
                    onChange={(e) => setProfileForm((p) => ({ ...p, division: e.target.value }))}
                  />
                </label>
                <label className="field-label md:col-span-2">
                  <span>Foto Profil (Unggah Foto Asli atau URL)</span>
                  <div className="flex gap-2">
                    <input
                      className="field-input flex-1"
                      value={profileForm.photoUrl}
                      onChange={(e) => setProfileForm((p) => ({ ...p, photoUrl: e.target.value }))}
                    />
                    <label className="btn-outline shrink-0 text-xs">
                      Unggah Foto
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleProfilePhotoUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </label>
                <label className="field-label md:col-span-2">
                  <span>Ringkasan Peran (Bio)</span>
                  <textarea
                    rows="2"
                    className="field-input min-h-[74px]"
                    value={profileForm.bio}
                    onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
                  />
                </label>
                <label className="field-label">
                  <span>Bidang Kompetensi Dikuasai (1 baris per item)</span>
                  <textarea
                    rows="4"
                    className="field-input min-h-[110px]"
                    value={profileForm.competenciesText}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, competenciesText: e.target.value }))
                    }
                  />
                </label>
                <label className="field-label">
                  <span>Software / Tools Digunakan (pisahkan dengan koma)</span>
                  <textarea
                    rows="4"
                    className="field-input min-h-[110px]"
                    value={profileForm.toolsText}
                    onChange={(e) => setProfileForm((p) => ({ ...p, toolsText: e.target.value }))}
                  />
                </label>
                <label className="field-label md:col-span-2">
                  <span>Pengalaman &amp; Keterampilan Selama Magang</span>
                  <textarea
                    rows="3"
                    className="field-input min-h-[88px]"
                    value={profileForm.experience}
                    onChange={(e) => setProfileForm((p) => ({ ...p, experience: e.target.value }))}
                  />
                </label>
                <label className="field-label">
                  <span>URL GitHub (Opsional)</span>
                  <input
                    type="url"
                    placeholder="https://github.com/username"
                    className="field-input"
                    value={profileForm.github}
                    onChange={(e) => setProfileForm((p) => ({ ...p, github: e.target.value }))}
                  />
                </label>
                <label className="field-label">
                  <span>URL LinkedIn (Opsional)</span>
                  <input
                    type="url"
                    placeholder="https://linkedin.com/in/username"
                    className="field-input"
                    value={profileForm.linkedin}
                    onChange={(e) => setProfileForm((p) => ({ ...p, linkedin: e.target.value }))}
                  />
                </label>
                <label className="field-label md:col-span-2">
                  <span>Email Profesional (Opsional)</span>
                  <input
                    type="email"
                    placeholder="nama@email.com"
                    className="field-input"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                  />
                </label>
              </div>

              <button type="submit" className="btn-primary text-xs">
                Simpan Profil Siswa
              </button>
            </form>

            {/* Proyek Anggota & Ganti Password */}
            <div className="grid gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleSaveProject}
                className="surface-card space-y-3.5 p-5 lg:col-span-7"
              >
                <h3 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
                  {editingProject ? 'Sunting Proyek' : 'Tambah Proyek / Hasil Kerja'}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="field-label">
                    <span>Judul Proyek</span>
                    <input
                      required
                      className="field-input"
                      value={projForm.title}
                      onChange={(e) => setProjForm((p) => ({ ...p, title: e.target.value }))}
                    />
                  </label>
                  <label className="field-label">
                    <span>Ringkasan Capaian</span>
                    <input
                      className="field-input"
                      placeholder="Contoh: 4 Menu · Responsif"
                      value={projForm.metric}
                      onChange={(e) => setProjForm((p) => ({ ...p, metric: e.target.value }))}
                    />
                  </label>
                </div>
                <label className="field-label">
                  <span>Deskripsi Proyek</span>
                  <textarea
                    rows="2"
                    className="field-input min-h-[72px]"
                    value={projForm.desc}
                    onChange={(e) => setProjForm((p) => ({ ...p, desc: e.target.value }))}
                  />
                </label>
                <label className="field-label">
                  <span>Teknologi / Tag (pisahkan koma)</span>
                  <input
                    className="field-input"
                    placeholder="HTML5, CSS3, JavaScript, React"
                    value={projForm.tags}
                    onChange={(e) => setProjForm((p) => ({ ...p, tags: e.target.value }))}
                  />
                </label>
                <div className="flex gap-2">
                  <button type="submit" className="btn-primary text-xs">
                    Simpan Proyek
                  </button>
                  {editingProject ? (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProject(null)
                        setProjForm({ title: '', metric: '', desc: '', tags: '' })
                      }}
                      className="btn-outline text-xs"
                    >
                      Batal
                    </button>
                  ) : null}
                </div>

                {memberProjects.length ? (
                  <div className="space-y-2 border-t border-[var(--border-rule)] pt-4">
                    {memberProjects.map((p) => (
                      <div
                        key={p.id}
                        className="subtle-panel flex items-center justify-between gap-2 p-3 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-[var(--text-primary)]">{p.title}</div>
                          <div className="text-[var(--text-muted)]">{p.metric}</div>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProject(p)
                              setProjForm({
                                title: p.title,
                                metric: p.metric,
                                desc: p.desc,
                                tags: (p.tags || []).join(', '),
                              })
                            }}
                            className="btn-ghost-sm text-xs"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => api.deleteProject(p.id)}
                            className="btn-ghost-sm text-xs text-[var(--brand-crimson)]"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </form>

              <form
                onSubmit={handlePasswordChange}
                className="surface-card space-y-4 p-5 lg:col-span-5"
              >
                <h3 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
                  Keamanan Akun
                </h3>
                <label className="field-label">
                  <span>Password Baru untuk {activeMember?.name}</span>
                  <input
                    type="password"
                    minLength={4}
                    required
                    placeholder="Minimal 4 karakter"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="field-input"
                  />
                </label>
                <button type="submit" className="btn-outline text-xs">
                  Perbarui Password
                </button>
              </form>
            </div>
          </div>
        ) : null}

        {/* ================= TAB 5: CADANGAN & TIM ================= */}
        {tab === 'system' ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="surface-card space-y-4 p-6 lg:col-span-7">
              <h2 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
                Sinkronisasi &amp; Cadangan Data (Backup JSON)
              </h2>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Semua perubahan otomatis disimpan di penyimpanan lokal browser dan disinkronkan ke
                Supabase bila terhubung. Gunakan ekspor JSON untuk menyimpan arsip lengkap.
              </p>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={async () => {
                    const res = await api.refresh()
                    showMsg(
                      res.success
                        ? 'Sinkronisasi data selesai.'
                        : res.error || 'Menggunakan data lokal.',
                      res.success ? 'ok' : 'err',
                    )
                  }}
                  className="btn-primary text-xs"
                >
                  {isSyncing ? 'Menyinkronkan...' : 'Sinkronisasi Ulang'}
                </button>
                <button type="button" onClick={handleExportJson} className="btn-outline text-xs">
                  Ekspor Cadangan JSON
                </button>
                <button
                  type="button"
                  onClick={() => importRef.current?.click()}
                  className="btn-outline text-xs"
                >
                  Impor JSON
                </button>
                <input
                  ref={importRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportJson}
                  className="sr-only"
                />
              </div>

              <div className="border-t border-[var(--border-rule)] pt-4">
                <div className="mb-2 font-mono text-xs text-[var(--text-muted)]">
                  Pemulihan Template Awal:
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await api.resetToSeed()
                      if (res.success) showMsg('Data dipulihkan ke 24 draf awal Ditjen Kuathan.')
                    }}
                    className="btn-ghost-sm text-xs"
                  >
                    Pulihkan Template Awal (24 Jurnal + 10 Slot Foto)
                  </button>
                </div>
              </div>
            </div>

            {isAdmin ? (
              <form
                onSubmit={handleAddMember}
                className="surface-card space-y-3.5 p-6 lg:col-span-5"
              >
                <h2 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
                  Tambah Anggota Tim (Admin)
                </h2>
                <label className="field-label">
                  <span>Nama Anggota</span>
                  <input
                    required
                    className="field-input"
                    value={newMemberForm.name}
                    onChange={(e) => setNewMemberForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </label>
                <label className="field-label">
                  <span>Peran / Role</span>
                  <input
                    className="field-input"
                    placeholder="Contoh: Backend Developer"
                    value={newMemberForm.role}
                    onChange={(e) => setNewMemberForm((f) => ({ ...f, role: e.target.value }))}
                  />
                </label>
                <label className="field-label">
                  <span>Divisi</span>
                  <input
                    className="field-input"
                    placeholder="Contoh: Pengembangan Sistem"
                    value={newMemberForm.division}
                    onChange={(e) => setNewMemberForm((f) => ({ ...f, division: e.target.value }))}
                  />
                </label>
                <button type="submit" className="btn-primary text-xs">
                  Tambahkan Anggota
                </button>
              </form>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
