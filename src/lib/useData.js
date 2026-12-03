import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BUILD, seed } from '../data/seed'
import { deriveJournalResult, LEGACY_RESULT_FALLBACK } from './utils'
import {
  clearJournalsAndProjects,
  deleteJournalById,
  deleteMemberById,
  deleteProjectById,
  fetchSupabaseData,
  getSupabaseClient,
  insertMember,
  isExtendedTablesEnabled,
  isSupabaseConfigured,
  syncAllToSupabase,
  updateMemberPassword,
  updateMemberProfile,
  upsertCompanyProfile,
  upsertDocumentations,
  upsertJournal,
  upsertJournals,
  upsertProject,
} from './supabase'

const STORAGE_KEY = 'kuathan-pkl-report-v3'

const cleanNis = (value) => {
  const text = String(value || '').trim()
  return text === '[ISI NIS]' ? '' : text
}

const normalizeLogoUrl = (url, fallback) => {
  if (!url || url === '/logo-kemhan.png') return fallback
  return url
}

const normalizeAddress = (address, fallback) => {
  const text = String(address || '').trim()
  if (!text || text === 'Jl. Tanah Abang Timur, Jakarta Pusat') return fallback
  return text
}

const normalizeSupervisorName = (name, fallback) => {
  const text = String(name || '').trim()
  if (!text || text === 'Pembimbing Lapangan Setditjen Kuathan' || text.includes('[ISI')) {
    return fallback
  }
  return text
}

const normalizeSupervisorTitle = (title, fallback) => {
  const text = String(title || '').trim()
  if (
    !text ||
    text === 'Subbagian Data dan Informasi' ||
    text === 'Pembimbing Industri · Subbagian Data dan Informasi' ||
    text.includes('[ISI')
  ) {
    return fallback
  }
  return text
}

const normalizeSupervisorUnit = (unit, fallback) => {
  const text = String(unit || '').trim()
  if (
    !text ||
    text === 'Sekretariat Direktorat Jenderal (Setditjen) Kuathan Kemhan RI' ||
    text.includes('[ISI')
  ) {
    return fallback
  }
  return text
}

const resolveFullName = (candidate, nickname, seedFullName) => {
  const clean = String(candidate || '').trim()
  if (clean && clean.toLowerCase() !== String(nickname || '').trim().toLowerCase()) {
    return clean
  }
  return seedFullName || clean || nickname || ''
}

const resolveDocumentations = (candidate, baseDocs) => {
  if (!candidate || !Array.isArray(candidate.photos) || !candidate.photos.length) {
    return baseDocs
  }
  // Upgrade otomatis dari cache lama yang seluruh fotonya masih kosong (placeholder ARS-01..10)
  const hasAnyImage = candidate.photos.some((p) => Boolean(String(p?.imageUrl || '').trim()))
  if (!hasAnyImage) {
    return baseDocs
  }
  const candidateVideo = candidate.video || {}
  const videoUrl = String(candidateVideo.videoUrl || '').trim() || baseDocs.video.videoUrl
  return {
    photos: candidate.photos,
    video: {
      ...baseDocs.video,
      ...candidateVideo,
      videoUrl,
      posterUrl: candidateVideo.posterUrl || baseDocs.video.posterUrl,
    },
  }
}

function readLocalState() {
  const base = seed()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return base
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return base

    const seedMembersMap = new Map(base.members.map((m) => [m.id, m]))
    const members =
      Array.isArray(parsed.members) && parsed.members.length
        ? parsed.members.map((m) => {
            const seedMember = seedMembersMap.get(m.id) || {}
            const mergedMember = {
              ...seedMember,
              ...m,
            }
            return {
              ...mergedMember,
              fullName: resolveFullName(m.fullName, mergedMember.name, seedMember.fullName),
              nis: cleanNis(m.nis) || cleanNis(seedMember.nis),
            }
          })
        : base.members

    return {
      company: parsed.company
        ? {
            ...base.company,
            ...parsed.company,
            address: normalizeAddress(parsed.company.address, base.company.address),
            logoUrl: normalizeLogoUrl(parsed.company.logoUrl, base.company.logoUrl),
            buildingPhotoUrl:
              String(parsed.company.buildingPhotoUrl || '').trim() ||
              base.company.buildingPhotoUrl,
            buildingPhotoCaption:
              String(parsed.company.buildingPhotoCaption || '').trim() ||
              base.company.buildingPhotoCaption,
            supervisorName: normalizeSupervisorName(
              parsed.company.supervisorName,
              base.company.supervisorName,
            ),
            supervisorTitle: normalizeSupervisorTitle(
              parsed.company.supervisorTitle,
              base.company.supervisorTitle,
            ),
            supervisorUnit: normalizeSupervisorUnit(
              parsed.company.supervisorUnit,
              base.company.supervisorUnit,
            ),
          }
        : base.company,
      members,
      journals: Array.isArray(parsed.journals)
        ? parsed.journals.map((j) => {
            const rawRes = String(j?.result || '').trim()
            return rawRes && rawRes !== LEGACY_RESULT_FALLBACK
              ? j
              : { ...j, result: deriveJournalResult(j) }
          })
        : base.journals,
      projects: Array.isArray(parsed.projects) ? parsed.projects : base.projects,
      documentations: resolveDocumentations(parsed.documentations, base.documentations),
    }
  } catch {
    return base
  }
}

function writeLocalState(nextData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData))
  } catch {
    /* penyimpanan lokal penuh atau mode privat */
  }
}

export function useData() {
  const configured = isSupabaseConfigured()

  const [data, setData] = useState(readLocalState)
  const [isLoading, setIsLoading] = useState(configured)
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncStatus, setSyncStatus] = useState(() => (configured ? 'loading' : 'local'))
  const [syncError, setSyncError] = useState(null)

  const dataRef = useRef(data)
  dataRef.current = data

  const commitData = useCallback((updater) => {
    setData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      writeLocalState(next)
      return next
    })
  }, [])

  const mergeRemoteWithLocal = useCallback((remote) => {
    const local = readLocalState()
    const base = seed()

    const localMembersMap = new Map(local.members.map((m) => [m.id, m]))
    const seedMembersMap = new Map(base.members.map((m) => [m.id, m]))
    const mergedMembers = remote.members?.length
      ? remote.members.map((rm) => {
          const lm = localMembersMap.get(rm.id) || {}
          const sm = seedMembersMap.get(rm.id) || {}
          return {
            ...sm,
            ...lm,
            ...rm,
            fullName: resolveFullName(
              rm.fullName,
              rm.name,
              resolveFullName(lm.fullName, rm.name, sm.fullName),
            ),
            nis: cleanNis(rm.nis) || cleanNis(lm.nis) || cleanNis(sm.nis),
            photoUrl: rm.photoUrl || lm.photoUrl || sm.photoUrl || '',
            competencies: rm.competencies?.length
              ? rm.competencies
              : lm.competencies?.length
                ? lm.competencies
                : sm.competencies || [],
            tools: rm.tools?.length
              ? rm.tools
              : lm.tools?.length
                ? lm.tools
                : sm.tools || [],
            experience: rm.experience || lm.experience || sm.experience || '',
            social:
              rm.social && Object.values(rm.social).some(Boolean)
                ? rm.social
                : lm.social || { github: '', linkedin: '', email: '' },
          }
        })
      : local.members

    // Jika Supabase sudah punya jurnal nyata dari siswa, tampilkan data Supabase.
    // Jika tabel journals Supabase masih kosong, tetap pertahankan draf lokal agar syarat minimal 20 entri tetap siap tampil.
    const localJournalsMap = new Map(local.journals.map((j) => [j.id, j]))
    const mergedJournals = remote.journals?.length
      ? remote.journals.map((rj) => {
          const lj = localJournalsMap.get(rj.id)
          const localHasCustom =
            lj?.result && lj.result !== LEGACY_RESULT_FALLBACK && lj.title === rj.title
          return {
            ...rj,
            result:
              rj.result && rj.result !== LEGACY_RESULT_FALLBACK
                ? rj.result
                : localHasCustom
                  ? lj.result
                  : deriveJournalResult(rj),
          }
        })
      : local.journals

    const mergedProjects = remote.projects?.length ? remote.projects : local.projects
    const rawCompany = remote.company || local.company || base.company
    const mergedCompany = {
      ...base.company,
      ...rawCompany,
      address: normalizeAddress(rawCompany?.address, base.company.address),
      logoUrl: normalizeLogoUrl(rawCompany?.logoUrl, base.company.logoUrl),
      buildingPhotoUrl:
        String(rawCompany?.buildingPhotoUrl || '').trim() || base.company.buildingPhotoUrl,
      buildingPhotoCaption:
        String(rawCompany?.buildingPhotoCaption || '').trim() ||
        base.company.buildingPhotoCaption,
      supervisorName: normalizeSupervisorName(
        rawCompany?.supervisorName,
        base.company.supervisorName,
      ),
      supervisorTitle: normalizeSupervisorTitle(
        rawCompany?.supervisorTitle,
        base.company.supervisorTitle,
      ),
      supervisorUnit: normalizeSupervisorUnit(
        rawCompany?.supervisorUnit,
        base.company.supervisorUnit,
      ),
    }
    const mergedDocs = resolveDocumentations(
      remote.documentations || local.documentations,
      base.documentations,
    )

    return {
      company: mergedCompany,
      members: mergedMembers,
      journals: mergedJournals,
      projects: mergedProjects,
      documentations: mergedDocs,
    }
  }, [])

  const refresh = useCallback(
    async ({ silent = false } = {}) => {
      if (!configured) {
        setSyncStatus('local')
        setSyncError(null)
        setIsLoading(false)
        return { success: true, mode: 'local', data: dataRef.current }
      }

      if (!silent) {
        setIsSyncing(true)
        setSyncStatus((prev) => (prev === 'loading' ? 'loading' : 'syncing'))
      }

      const res = await fetchSupabaseData({ seedData: seed() })

      if (!silent) setIsSyncing(false)
      setIsLoading(false)

      if (res.error || !res.data) {
        // Fallback otomatis ke data lokal agar website tetap berjalan 100% saat offline
        setSyncStatus('offline')
        setSyncError(res.error || 'Supabase tidak terjangkau. Menggunakan data lokal browser.')
        return { success: false, mode: 'offline', error: res.error }
      }

      const merged = mergeRemoteWithLocal(res.data)
      commitData(merged)
      setSyncStatus('connected')
      setSyncError(res.schemaWarning || null)
      return { success: true, mode: 'connected', data: merged }
    },
    [commitData, configured, mergeRemoteWithLocal],
  )

  useEffect(() => {
    if (!configured) {
      setSyncStatus('local')
      setIsLoading(false)
      return undefined
    }

    let isMounted = true
    let realtimeTimer = null
    let activeClient = null
    let activeChannel = null

    refresh()

    const scheduleRealtimeRefresh = () => {
      if (!isMounted) return
      if (realtimeTimer) window.clearTimeout(realtimeTimer)
      realtimeTimer = window.setTimeout(() => {
        fetchSupabaseData({ seedData: seed() }).then((res) => {
          if (!isMounted || !res.data) return
          commitData(mergeRemoteWithLocal(res.data))
          setSyncStatus('connected')
        })
      }, 200)
    }

    getSupabaseClient()
      .then((client) => {
        if (!isMounted || !client) return
        activeClient = client
        let channel = client
          .channel('kuathan-pkl-live')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'journals' }, scheduleRealtimeRefresh)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, scheduleRealtimeRefresh)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, scheduleRealtimeRefresh)

        if (isExtendedTablesEnabled()) {
          channel = channel
            .on(
              'postgres_changes',
              { event: '*', schema: 'public', table: 'company_profile' },
              scheduleRealtimeRefresh,
            )
            .on(
              'postgres_changes',
              { event: '*', schema: 'public', table: 'documentations' },
              scheduleRealtimeRefresh,
            )
        }

        activeChannel = channel.subscribe()
      })
      .catch(() => {
        /* fallback lokal sudah ditangani oleh refresh() */
      })

    return () => {
      isMounted = false
      if (realtimeTimer) window.clearTimeout(realtimeTimer)
      if (activeClient && activeChannel) {
        activeClient.removeChannel(activeChannel)
      }
    }
  }, [commitData, configured, mergeRemoteWithLocal, refresh])

  const saveJournal = useCallback(
    async (entry, editingId) => {
      const normalized = { ...entry, isDraft: false }
      commitData((d) => ({
        ...d,
        journals: editingId
          ? d.journals.map((j) => (j.id === editingId ? normalized : j))
          : [...d.journals, normalized],
      }))

      if (!configured) return { success: true, mode: 'local' }

      setIsSyncing(true)
      const res = await upsertJournal(normalized)
      setIsSyncing(false)

      if (!res.success) {
        setSyncStatus('offline')
        setSyncError(res.error)
        return { success: true, warning: `Tersimpan lokal. (${res.error})` }
      }
      setSyncStatus('connected')
      setSyncError(res.warning || null)
      return res
    },
    [commitData, configured],
  )

  const saveJournals = useCallback(
    async (entries) => {
      if (!entries?.length) return { success: true }
      const normalized = entries.map((e) => ({ ...e, isDraft: false }))
      commitData((d) => {
        const ids = new Set(normalized.map((e) => e.id))
        const remaining = d.journals.filter((j) => !ids.has(j.id))
        return { ...d, journals: [...remaining, ...normalized] }
      })

      if (!configured) return { success: true, mode: 'local' }

      setIsSyncing(true)
      const res = await upsertJournals(normalized)
      setIsSyncing(false)

      if (!res.success) {
        setSyncStatus('offline')
        setSyncError(res.error)
        return { success: true, warning: `Tersimpan lokal. (${res.error})` }
      }
      setSyncStatus('connected')
      setSyncError(null)
      return res
    },
    [commitData, configured],
  )

  const deleteJournal = useCallback(
    async (id) => {
      commitData((d) => ({ ...d, journals: d.journals.filter((j) => j.id !== id) }))
      if (!configured) return { success: true, mode: 'local' }

      setIsSyncing(true)
      const res = await deleteJournalById(id)
      setIsSyncing(false)
      if (!res.success) {
        setSyncStatus('offline')
        setSyncError(res.error)
        return { success: true, warning: `Dihapus lokal. (${res.error})` }
      }
      setSyncStatus('connected')
      return res
    },
    [commitData, configured],
  )

  const saveProject = useCallback(
    async (entry, editingId) => {
      commitData((d) => ({
        ...d,
        projects: editingId
          ? d.projects.map((p) => (p.id === editingId ? entry : p))
          : [...d.projects, entry],
      }))
      if (!configured) return { success: true, mode: 'local' }

      setIsSyncing(true)
      const res = await upsertProject(entry)
      setIsSyncing(false)
      if (!res.success) {
        setSyncStatus('offline')
        setSyncError(res.error)
        return { success: true, warning: `Tersimpan lokal. (${res.error})` }
      }
      setSyncStatus('connected')
      return res
    },
    [commitData, configured],
  )

  const deleteProject = useCallback(
    async (id) => {
      commitData((d) => ({ ...d, projects: d.projects.filter((p) => p.id !== id) }))
      if (!configured) return { success: true, mode: 'local' }

      setIsSyncing(true)
      const res = await deleteProjectById(id)
      setIsSyncing(false)
      if (!res.success) {
        setSyncStatus('offline')
        setSyncError(res.error)
        return { success: true, warning: `Dihapus lokal. (${res.error})` }
      }
      setSyncStatus('connected')
      return res
    },
    [commitData, configured],
  )

  const saveProfile = useCallback(
    async (id, patch) => {
      const currentMember = dataRef.current.members.find((m) => m.id === id)
      if (!currentMember) {
        return { success: false, error: 'Anggota tidak ditemukan.' }
      }

      const nextPatch = { ...patch }
      if (patch.build && patch.build !== currentMember.build && BUILD[patch.build]) {
        nextPatch.sx = BUILD[patch.build].sx
        nextPatch.sy = BUILD[patch.build].sy
      }

      commitData((d) => ({
        ...d,
        members: d.members.map((m) => (m.id === id ? { ...m, ...nextPatch } : m)),
      }))

      if (!configured) return { success: true, mode: 'local' }

      setIsSyncing(true)
      const res = await updateMemberProfile(id, nextPatch)
      setIsSyncing(false)

      if (!res.success) {
        setSyncStatus('offline')
        setSyncError(res.error)
        return { success: true, warning: `Profil tersimpan lokal. (${res.error})` }
      }
      setSyncStatus('connected')
      setSyncError(res.warning || null)
      return res
    },
    [commitData, configured],
  )

  const changePassword = useCallback(
    async (id, password) => {
      commitData((d) => ({
        ...d,
        members: d.members.map((m) => (m.id === id ? { ...m, password } : m)),
      }))
      if (!configured) return { success: true, mode: 'local' }

      setIsSyncing(true)
      const res = await updateMemberPassword(id, password)
      setIsSyncing(false)
      if (!res.success) {
        setSyncStatus('offline')
        setSyncError(res.error)
        return { success: true, warning: `Password diperbarui lokal. (${res.error})` }
      }
      setSyncStatus('connected')
      return res
    },
    [commitData, configured],
  )

  const addMember = useCallback(
    async (member) => {
      const record = { ...member, password: member.password || 'magang2026' }
      commitData((d) => ({ ...d, members: [...d.members, record] }))
      if (!configured) return { success: true, mode: 'local' }

      setIsSyncing(true)
      const res = await insertMember(record)
      setIsSyncing(false)
      if (!res.success) {
        setSyncStatus('offline')
        setSyncError(res.error)
        return { success: true, warning: `Anggota ditambahkan lokal. (${res.error})` }
      }
      setSyncStatus('connected')
      return res
    },
    [commitData, configured],
  )

  const removeMember = useCallback(
    async (id) => {
      commitData((d) => ({
        ...d,
        members: d.members.filter((m) => m.id !== id),
        journals: d.journals.filter((j) => j.memberId !== id),
        projects: d.projects.filter((p) => p.memberId !== id),
      }))
      if (!configured) return { success: true, mode: 'local' }

      setIsSyncing(true)
      const res = await deleteMemberById(id)
      setIsSyncing(false)
      if (!res.success) {
        setSyncStatus('offline')
        setSyncError(res.error)
        return { success: true, warning: `Anggota dihapus lokal. (${res.error})` }
      }
      setSyncStatus('connected')
      return res
    },
    [commitData, configured],
  )

  const saveCompany = useCallback(
    async (companyPatch) => {
      const nextCompany = { ...dataRef.current.company, ...companyPatch }
      commitData((d) => ({ ...d, company: nextCompany }))
      if (!configured) return { success: true, mode: 'local' }

      setIsSyncing(true)
      const res = await upsertCompanyProfile(nextCompany)
      setIsSyncing(false)
      if (!res.success) {
        setSyncStatus('offline')
        setSyncError(res.error)
        return { success: true, warning: `Biodata instansi tersimpan lokal. (${res.error})` }
      }
      setSyncStatus('connected')
      setSyncError(res.warning || null)
      return res
    },
    [commitData, configured],
  )

  const saveDocumentations = useCallback(
    async (nextDocs) => {
      commitData((d) => ({ ...d, documentations: nextDocs }))
      if (!configured) return { success: true, mode: 'local' }

      setIsSyncing(true)
      const res = await upsertDocumentations(nextDocs)
      setIsSyncing(false)
      if (!res.success) {
        setSyncStatus('offline')
        setSyncError(res.error)
        return { success: true, warning: `Dokumentasi tersimpan lokal. (${res.error})` }
      }
      setSyncStatus('connected')
      setSyncError(res.warning || null)
      return res
    },
    [commitData, configured],
  )

  const importData = useCallback(
    async (next) => {
      const base = seed()
      const merged = {
        company: next.company
          ? {
              ...base.company,
              ...next.company,
              logoUrl: normalizeLogoUrl(next.company.logoUrl, base.company.logoUrl),
            }
          : dataRef.current.company,
        members: Array.isArray(next.members) && next.members.length ? next.members : dataRef.current.members,
        journals: Array.isArray(next.journals) ? next.journals : dataRef.current.journals,
        projects: Array.isArray(next.projects) ? next.projects : dataRef.current.projects,
        documentations:
          next.documentations && Array.isArray(next.documentations.photos)
            ? next.documentations
            : dataRef.current.documentations,
      }
      commitData(merged)
      if (!configured) return { success: true, mode: 'local' }

      setIsSyncing(true)
      const res = await syncAllToSupabase(merged)
      setIsSyncing(false)
      if (!res.success) {
        setSyncStatus('offline')
        setSyncError(res.error)
        return { success: true, warning: `Data diimpor lokal. (${res.error})` }
      }
      setSyncStatus('connected')
      return res
    },
    [commitData, configured],
  )

  const clearData = useCallback(async () => {
    commitData((d) => ({ ...d, journals: [], projects: [] }))
    try {
      Object.keys(sessionStorage)
        .filter((key) => key.startsWith('pkl-journal-draft'))
        .forEach((key) => sessionStorage.removeItem(key))
    } catch {
      /* abaikan */
    }
    if (!configured) return { success: true, mode: 'local' }

    setIsSyncing(true)
    const res = await clearJournalsAndProjects()
    setIsSyncing(false)
    if (!res.success) {
      setSyncStatus('offline')
      setSyncError(res.error)
      return { success: true, warning: `Dikosongkan lokal. (${res.error})` }
    }
    setSyncStatus('connected')
    return res
  }, [commitData, configured])

  const resetToSeed = useCallback(async () => {
    const fresh = seed()
    commitData(fresh)
    if (!configured) return { success: true, mode: 'local' }

    setIsSyncing(true)
    const res = await syncAllToSupabase(fresh)
    setIsSyncing(false)
    if (!res.success) {
      setSyncStatus('offline')
      setSyncError(res.error)
      return { success: true, warning: `Reset ke draf lokal. (${res.error})` }
    }
    setSyncStatus('connected')
    return res
  }, [commitData, configured])

  const api = useMemo(
    () => ({
      refresh,
      saveJournal,
      saveJournals,
      saveProject,
      deleteJournal,
      deleteProject,
      saveProfile,
      changePassword,
      addMember,
      removeMember,
      saveCompany,
      saveDocumentations,
      importData,
      clearData,
      resetToSeed,
    }),
    [
      refresh,
      saveJournal,
      saveJournals,
      saveProject,
      deleteJournal,
      deleteProject,
      saveProfile,
      changePassword,
      addMember,
      removeMember,
      saveCompany,
      saveDocumentations,
      importData,
      clearData,
      resetToSeed,
    ],
  )

  return {
    data,
    api,
    isLoading,
    isSyncing,
    syncStatus,
    syncError,
    isSupabaseConfigured: configured,
  }
}
