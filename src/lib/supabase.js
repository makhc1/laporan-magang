import { deriveJournalResult, LEGACY_RESULT_FALLBACK } from './utils'

const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {}

const supabaseUrl = String(env.VITE_SUPABASE_URL || '').trim()
const supabaseKey = String(
  env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || '',
).trim()
const extendedTablesFlag = String(env.VITE_SUPABASE_EXTENDED_TABLES || '')
  .trim()
  .toLowerCase()
const extendedTablesEnabled = extendedTablesFlag === 'true' || extendedTablesFlag === '1'
const missingOptionalTables = new Set()

export const isExtendedTablesEnabled = () => extendedTablesEnabled

const sanitizeNis = (value) => {
  const text = String(value || '').trim()
  return text === '[ISI NIS]' ? '' : text
}

export function getSupabaseConfigError() {
  if (!supabaseUrl || !supabaseKey) {
    return 'VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY belum diisi di file .env.'
  }

  if (
    supabaseUrl.includes('your-project') ||
    supabaseKey.includes('your-anon-key') ||
    supabaseKey.includes('your-publishable-key')
  ) {
    return 'Konfigurasi .env masih menggunakan nilai placeholder.'
  }

  if (!/^https?:\/\//i.test(supabaseUrl)) {
    return 'VITE_SUPABASE_URL tidak valid. URL harus diawali https://.'
  }

  if (supabaseKey.startsWith('sb_secret_')) {
    return 'VITE_SUPABASE_ANON_KEY memakai Secret Key (sb_secret_...), ganti dengan Publishable Key atau Legacy Anon Key.'
  }

  return null
}

export const isSupabaseConfigured = () => getSupabaseConfigError() === null

let supabaseClientPromise = null

export async function getSupabaseClient() {
  if (!isSupabaseConfigured()) return null
  if (!supabaseClientPromise) {
    supabaseClientPromise = import('@supabase/supabase-js')
      .then(({ createClient }) =>
        createClient(supabaseUrl, supabaseKey, {
          auth: { persistSession: false },
        }),
      )
      .catch((err) => {
        supabaseClientPromise = null
        throw err
      })
  }
  return supabaseClientPromise
}

export function formatSupabaseError(error) {
  if (!error) return 'Terjadi kesalahan saat menghubungi Supabase.'

  const message = typeof error === 'string' ? error : error.message || ''
  const code = typeof error === 'object' ? error.code : ''

  if (/secret api key in browser/i.test(message)) {
    return 'Supabase menolak Secret Key di browser. Gunakan Publishable Key atau Anon Key.'
  }

  if (
    code === '42P01' ||
    code === 'PGRST205' ||
    /could not find the table|relation .* does not exist/i.test(message)
  ) {
    return 'Tabel database belum lengkap di Supabase. Jalankan ulang supabase/schema.sql di SQL Editor.'
  }

  if (code === '42703' || /column .* does not exist|could not find the .* column/i.test(message)) {
    return 'Kolom skema baru belum ada di Supabase. Data tetap tersimpan lokal; jalankan supabase/schema.sql untuk sinkronisasi penuh.'
  }

  if (code === '42501' || /row-level security/i.test(message)) {
    return 'Akses ditolak oleh Row Level Security (RLS) Supabase.'
  }

  if (/failed to fetch|networkerror|load failed/i.test(message)) {
    return 'Tidak dapat terhubung ke server Supabase. Beralih ke penyimpanan lokal browser.'
  }

  return message || 'Terjadi kesalahan pada database Supabase.'
}

function isMissingColumnOrTableError(error) {
  if (!error) return false
  const message = typeof error === 'string' ? error : error.message || ''
  const code = typeof error === 'object' ? error.code : ''
  return (
    code === '42P01' ||
    code === '42703' ||
    code === 'PGRST204' ||
    code === 'PGRST205' ||
    /column .* does not exist|could not find the .* (column|table)|relation .* does not exist/i.test(
      message,
    )
  )
}

export const mappers = {
  member: {
    toDbLegacy: (m) => ({
      id: m.id,
      name: m.name,
      role: m.role,
      division: m.division,
      build: m.build || 'LIGHT',
      sx: Number(m.sx) || 1.0,
      sy: Number(m.sy) || 1.0,
      aura: m.aura || '#8f181b',
      skin: m.skin || '#d9a07a',
      hair: m.hair || 'buzz',
      hair_color: m.hairColor || '#1a1410',
      bio: m.bio || '',
      password: m.password || 'magang2026',
    }),
    toDb: (m) => ({
      id: m.id,
      name: m.name,
      role: m.role,
      division: m.division,
      build: m.build || 'LIGHT',
      sx: Number(m.sx) || 1.0,
      sy: Number(m.sy) || 1.0,
      aura: m.aura || '#8f181b',
      skin: m.skin || '#d9a07a',
      hair: m.hair || 'buzz',
      hair_color: m.hairColor || '#1a1410',
      bio: m.bio || '',
      password: m.password || 'magang2026',
      full_name: m.fullName || '',
      nis: m.nis || '',
      student_class: m.studentClass || 'XI RPL',
      major: m.major || 'Rekayasa Perangkat Lunak (RPL)',
      school: m.school || 'SMK Negeri 20 Jakarta',
      placement: m.placement || 'Ditjen Kuathan Kementerian Pertahanan RI',
      photo_url: m.photoUrl || '',
      competencies: Array.isArray(m.competencies) ? m.competencies : [],
      tools: Array.isArray(m.tools) ? m.tools : [],
      experience: m.experience || '',
      social: m.social && typeof m.social === 'object' ? m.social : {},
    }),
    profilePatchToDb: (patch, legacy = false) => {
      const dbPatch = {}
      if (patch.name !== undefined) dbPatch.name = patch.name
      if (patch.role !== undefined) dbPatch.role = patch.role
      if (patch.division !== undefined) dbPatch.division = patch.division
      if (patch.build !== undefined) dbPatch.build = patch.build
      if (patch.sx !== undefined) dbPatch.sx = Number(patch.sx)
      if (patch.sy !== undefined) dbPatch.sy = Number(patch.sy)
      if (patch.aura !== undefined) dbPatch.aura = patch.aura
      if (patch.skin !== undefined) dbPatch.skin = patch.skin
      if (patch.hair !== undefined) dbPatch.hair = patch.hair
      if (patch.hairColor !== undefined) dbPatch.hair_color = patch.hairColor
      if (patch.bio !== undefined) dbPatch.bio = patch.bio
      if (!legacy) {
        if (patch.fullName !== undefined) dbPatch.full_name = patch.fullName
        if (patch.nis !== undefined) dbPatch.nis = patch.nis
        if (patch.studentClass !== undefined) dbPatch.student_class = patch.studentClass
        if (patch.major !== undefined) dbPatch.major = patch.major
        if (patch.school !== undefined) dbPatch.school = patch.school
        if (patch.placement !== undefined) dbPatch.placement = patch.placement
        if (patch.photoUrl !== undefined) dbPatch.photo_url = patch.photoUrl
        if (patch.competencies !== undefined) dbPatch.competencies = patch.competencies
        if (patch.tools !== undefined) dbPatch.tools = patch.tools
        if (patch.experience !== undefined) dbPatch.experience = patch.experience
        if (patch.social !== undefined) dbPatch.social = patch.social
      }
      return dbPatch
    },
    fromDb: (row, fallback = {}) => ({
      ...fallback,
      id: row.id,
      name: row.name,
      role: row.role,
      division: row.division,
      build: row.build || fallback.build || 'LIGHT',
      sx: Number(row.sx) || fallback.sx || 1,
      sy: Number(row.sy) || fallback.sy || 1,
      aura: row.aura || fallback.aura || '#8f181b',
      skin: row.skin || fallback.skin || '#d9a07a',
      hair: row.hair || fallback.hair || 'crop',
      hairColor: row.hair_color || fallback.hairColor || '#1a1410',
      bio: row.bio || fallback.bio || '',
      password: row.password || fallback.password || 'magang2026',
      fullName: row.full_name || fallback.fullName || row.name,
      nis: sanitizeNis(row.nis) || sanitizeNis(fallback.nis),
      studentClass: row.student_class || fallback.studentClass || 'XI RPL',
      major: row.major || fallback.major || 'Rekayasa Perangkat Lunak (RPL)',
      school: row.school || fallback.school || 'SMK Negeri 20 Jakarta',
      placement:
        row.placement || fallback.placement || 'Ditjen Kuathan Kementerian Pertahanan RI',
      photoUrl: row.photo_url || fallback.photoUrl || '',
      competencies:
        Array.isArray(row.competencies) && row.competencies.length
          ? row.competencies
          : fallback.competencies || [],
      tools:
        Array.isArray(row.tools) && row.tools.length ? row.tools : fallback.tools || [],
      experience: row.experience || fallback.experience || '',
      social:
        row.social && typeof row.social === 'object' && Object.keys(row.social).length
          ? row.social
          : fallback.social || { github: '', linkedin: '', email: '' },
    }),
  },
  journal: {
    toDbLegacy: (j) => ({
      id: j.id,
      member_id: j.memberId,
      date: j.date,
      month: j.month ?? 0,
      category: j.category,
      title: j.title,
      desc: j.desc,
      photo: j.photo || 'none',
      status: j.status || 'Selesai',
    }),
    toDb: (j) => ({
      id: j.id,
      member_id: j.memberId,
      date: j.date,
      month: j.month ?? 0,
      category: j.category,
      title: j.title,
      desc: j.desc,
      result: j.result || '',
      photo: j.photo || 'none',
      status: j.status || 'Selesai',
      is_draft: Boolean(j.isDraft),
    }),
    fromDb: (row) => {
      const rawResult = String(row.result || '').trim()
      return {
        id: row.id,
        memberId: row.member_id,
        date: typeof row.date === 'string' ? row.date.slice(0, 10) : row.date,
        month: Number(row.month ?? 0),
        category: row.category || 'Pengembangan',
        title: row.title,
        desc: row.desc,
        result:
          rawResult && rawResult !== LEGACY_RESULT_FALLBACK
            ? rawResult
            : deriveJournalResult({
                title: row.title,
                desc: row.desc,
                category: row.category,
              }),
        photo: row.photo || 'none',
        status: row.status || 'Selesai',
        isDraft: Boolean(row.is_draft),
      }
    },
  },
  project: {
    toDb: (p) => ({
      id: p.id,
      member_id: p.memberId,
      title: p.title,
      metric: p.metric,
      mock: p.mock || 'web',
      desc: p.desc,
      tags: Array.isArray(p.tags) ? p.tags : [],
    }),
    fromDb: (row) => ({
      id: row.id,
      memberId: row.member_id,
      title: row.title,
      metric: row.metric,
      mock: row.mock || 'web',
      desc: row.desc,
      tags: Array.isArray(row.tags) ? row.tags : [],
    }),
  },
}

async function ensureClient() {
  const cfgError = getSupabaseConfigError()
  if (cfgError) {
    return { client: null, error: cfgError }
  }
  try {
    const client = await getSupabaseClient()
    if (!client) {
      return { client: null, error: getSupabaseConfigError() }
    }
    return { client, error: null }
  } catch (err) {
    return { client: null, error: formatSupabaseError(err) }
  }
}

let inFlightFetch = null

export async function fetchSupabaseData({ seedData } = {}) {
  const { client, error: cfgError } = await ensureClient()
  if (cfgError) return { data: null, error: cfgError }

  if (inFlightFetch) return inFlightFetch

  const run = async () => {
    try {
      const queryCompany =
        extendedTablesEnabled && !missingOptionalTables.has('company_profile')
      const queryDocs =
        extendedTablesEnabled && !missingOptionalTables.has('documentations')

      const [mRes, jRes, pRes, cRes, dRes] = await Promise.all([
        client.from('members').select('*').order('created_at', { ascending: true }),
        client
          .from('journals')
          .select('*')
          .order('date', { ascending: true })
          .order('created_at', { ascending: true }),
        client.from('projects').select('*').order('created_at', { ascending: true }),
        queryCompany
          ? client.from('company_profile').select('payload').eq('id', 'ditjen-kuathan').maybeSingle()
          : Promise.resolve({ data: null, error: null }),
        queryDocs
          ? client.from('documentations').select('payload').eq('id', 'main').maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ])

      if (cRes.error && isMissingColumnOrTableError(cRes.error)) {
        missingOptionalTables.add('company_profile')
      }
      if (dRes.error && isMissingColumnOrTableError(dRes.error)) {
        missingOptionalTables.add('documentations')
      }

      const coreError = mRes.error || jRes.error || pRes.error
      if (coreError) {
        return { data: null, error: formatSupabaseError(coreError) }
      }

      const seedMembersMap = new Map((seedData?.members || []).map((m) => [m.id, m]))
      let memberRows = mRes.data || []

      if (!memberRows.length && seedData?.members?.length) {
        let seedRes = await client
          .from('members')
          .upsert(seedData.members.map(mappers.member.toDb), { onConflict: 'id' })
          .select('*')

        if (seedRes.error && isMissingColumnOrTableError(seedRes.error)) {
          seedRes = await client
            .from('members')
            .upsert(seedData.members.map(mappers.member.toDbLegacy), { onConflict: 'id' })
            .select('*')
        }

        if (!seedRes.error && seedRes.data?.length) {
          memberRows = seedRes.data
        }
      }

      const members = memberRows.map((row) =>
        mappers.member.fromDb(row, seedMembersMap.get(row.id) || {}),
      )
      const journals = (jRes.data || []).map(mappers.journal.fromDb)
      const projects = (pRes.data || []).map(mappers.project.fromDb)

      const company =
        !cRes.error && cRes.data?.payload && Object.keys(cRes.data.payload).length
          ? { ...(seedData?.company || {}), ...cRes.data.payload }
          : null

      const documentations =
        !dRes.error && dRes.data?.payload && Array.isArray(dRes.data.payload.photos)
          ? dRes.data.payload
          : null

      const schemaWarning =
        (cRes.error && isMissingColumnOrTableError(cRes.error)) ||
        (dRes.error && isMissingColumnOrTableError(dRes.error))
          ? 'Tabel company_profile / documentations belum dibuat di Supabase. Jalankan ulang supabase/schema.sql untuk sinkronisasi cloud penuh.'
          : null

      return {
        data: { members, journals, projects, company, documentations },
        schemaWarning,
        error: null,
      }
    } catch (err) {
      return { data: null, error: formatSupabaseError(err) }
    }
  }

  inFlightFetch = run().finally(() => {
    inFlightFetch = null
  })
  return inFlightFetch
}

export async function upsertJournal(entry) {
  const { client, error: cfgError } = await ensureClient()
  if (cfgError) return { success: false, error: cfgError }

  try {
    let { error } = await client.from('journals').upsert(mappers.journal.toDb(entry))
    if (error && isMissingColumnOrTableError(error)) {
      const legacyRes = await client.from('journals').upsert(mappers.journal.toDbLegacy(entry))
      error = legacyRes.error
      if (!error) {
        return {
          success: true,
          warning: 'Kolom Hasil tersimpan lokal. Jalankan supabase/schema.sql untuk sinkron kolom result.',
        }
      }
    }
    if (error) return { success: false, error: formatSupabaseError(error) }
    return { success: true }
  } catch (err) {
    return { success: false, error: formatSupabaseError(err) }
  }
}

export async function upsertJournals(entries) {
  const { client, error: cfgError } = await ensureClient()
  if (cfgError) return { success: false, error: cfgError }
  if (!entries.length) return { success: true }

  try {
    let { error } = await client.from('journals').upsert(entries.map(mappers.journal.toDb))
    if (error && isMissingColumnOrTableError(error)) {
      const legacyRes = await client
        .from('journals')
        .upsert(entries.map(mappers.journal.toDbLegacy))
      error = legacyRes.error
    }
    if (error) return { success: false, error: formatSupabaseError(error) }
    return { success: true }
  } catch (err) {
    return { success: false, error: formatSupabaseError(err) }
  }
}

export async function deleteJournalById(id) {
  const { client, error: cfgError } = await ensureClient()
  if (cfgError) return { success: false, error: cfgError }

  try {
    const { error } = await client.from('journals').delete().eq('id', id)
    if (error) return { success: false, error: formatSupabaseError(error) }
    return { success: true }
  } catch (err) {
    return { success: false, error: formatSupabaseError(err) }
  }
}

export async function upsertProject(entry) {
  const { client, error: cfgError } = await ensureClient()
  if (cfgError) return { success: false, error: cfgError }

  try {
    const { error } = await client.from('projects').upsert(mappers.project.toDb(entry))
    if (error) return { success: false, error: formatSupabaseError(error) }
    return { success: true }
  } catch (err) {
    return { success: false, error: formatSupabaseError(err) }
  }
}

export async function deleteProjectById(id) {
  const { client, error: cfgError } = await ensureClient()
  if (cfgError) return { success: false, error: cfgError }

  try {
    const { error } = await client.from('projects').delete().eq('id', id)
    if (error) return { success: false, error: formatSupabaseError(error) }
    return { success: true }
  } catch (err) {
    return { success: false, error: formatSupabaseError(err) }
  }
}

export async function updateMemberProfile(id, patch) {
  const { client, error: cfgError } = await ensureClient()
  if (cfgError) return { success: false, error: cfgError }

  try {
    let { error } = await client
      .from('members')
      .update(mappers.member.profilePatchToDb(patch, false))
      .eq('id', id)

    if (error && isMissingColumnOrTableError(error)) {
      const legacyPatch = mappers.member.profilePatchToDb(patch, true)
      if (Object.keys(legacyPatch).length) {
        const legacyRes = await client.from('members').update(legacyPatch).eq('id', id)
        error = legacyRes.error
      } else {
        error = null
      }
      if (!error) {
        return {
          success: true,
          warning:
            'Profil lengkap tersimpan lokal. Jalankan supabase/schema.sql untuk sinkron kolom profil baru.',
        }
      }
    }

    if (error) return { success: false, error: formatSupabaseError(error) }
    return { success: true }
  } catch (err) {
    return { success: false, error: formatSupabaseError(err) }
  }
}

export async function updateMemberPassword(id, password) {
  const { client, error: cfgError } = await ensureClient()
  if (cfgError) return { success: false, error: cfgError }

  try {
    const { error } = await client.from('members').update({ password }).eq('id', id)
    if (error) return { success: false, error: formatSupabaseError(error) }
    return { success: true }
  } catch (err) {
    return { success: false, error: formatSupabaseError(err) }
  }
}

export async function insertMember(member) {
  const { client, error: cfgError } = await ensureClient()
  if (cfgError) return { success: false, error: cfgError }

  try {
    let { error } = await client.from('members').insert(mappers.member.toDb(member))
    if (error && isMissingColumnOrTableError(error)) {
      const legacyRes = await client.from('members').insert(mappers.member.toDbLegacy(member))
      error = legacyRes.error
    }
    if (error) return { success: false, error: formatSupabaseError(error) }
    return { success: true }
  } catch (err) {
    return { success: false, error: formatSupabaseError(err) }
  }
}

export async function deleteMemberById(id) {
  const { client, error: cfgError } = await ensureClient()
  if (cfgError) return { success: false, error: cfgError }

  try {
    const { error } = await client.from('members').delete().eq('id', id)
    if (error) return { success: false, error: formatSupabaseError(error) }
    return { success: true }
  } catch (err) {
    return { success: false, error: formatSupabaseError(err) }
  }
}

export async function upsertCompanyProfile(company) {
  const { client, error: cfgError } = await ensureClient()
  if (cfgError) return { success: false, error: cfgError }
  if (!extendedTablesEnabled || missingOptionalTables.has('company_profile')) {
    return { success: true, mode: 'local' }
  }

  try {
    const { error } = await client.from('company_profile').upsert({
      id: 'ditjen-kuathan',
      payload: company,
      updated_at: new Date().toISOString(),
    })
    if (error && isMissingColumnOrTableError(error)) {
      missingOptionalTables.add('company_profile')
      return {
        success: true,
        warning:
          'Biodata instansi tersimpan di browser lokal. Jalankan supabase/schema.sql agar ikut tersimpan di Supabase.',
      }
    }
    if (error) return { success: false, error: formatSupabaseError(error) }
    return { success: true }
  } catch (err) {
    return { success: false, error: formatSupabaseError(err) }
  }
}

export async function upsertDocumentations(documentations) {
  const { client, error: cfgError } = await ensureClient()
  if (cfgError) return { success: false, error: cfgError }
  if (!extendedTablesEnabled || missingOptionalTables.has('documentations')) {
    return { success: true, mode: 'local' }
  }

  try {
    const { error } = await client.from('documentations').upsert({
      id: 'main',
      payload: documentations,
      updated_at: new Date().toISOString(),
    })
    if (error && isMissingColumnOrTableError(error)) {
      missingOptionalTables.add('documentations')
      return {
        success: true,
        warning:
          'Galeri dokumentasi tersimpan di browser lokal. Jalankan supabase/schema.sql agar ikut tersimpan di Supabase.',
      }
    }
    if (error) return { success: false, error: formatSupabaseError(error) }
    return { success: true }
  } catch (err) {
    return { success: false, error: formatSupabaseError(err) }
  }
}

export async function clearJournalsAndProjects() {
  const { client, error: cfgError } = await ensureClient()
  if (cfgError) return { success: false, error: cfgError }

  try {
    const [journalsRes, projectsRes] = await Promise.all([
      client.from('journals').delete().not('id', 'is', null),
      client.from('projects').delete().not('id', 'is', null),
    ])
    const error = journalsRes.error || projectsRes.error
    if (error) return { success: false, error: formatSupabaseError(error) }
    return { success: true }
  } catch (err) {
    return { success: false, error: formatSupabaseError(err) }
  }
}

export async function syncAllToSupabase(data) {
  const { client, error: cfgError } = await ensureClient()
  if (cfgError) return { success: false, error: cfgError }

  try {
    let mRes = await client.from('members').upsert((data.members || []).map(mappers.member.toDb))
    if (mRes.error && isMissingColumnOrTableError(mRes.error)) {
      mRes = await client
        .from('members')
        .upsert((data.members || []).map(mappers.member.toDbLegacy))
    }
    if (mRes.error) return { success: false, error: formatSupabaseError(mRes.error) }

    if (data.journals?.length) {
      let jRes = await client.from('journals').upsert(data.journals.map(mappers.journal.toDb))
      if (jRes.error && isMissingColumnOrTableError(jRes.error)) {
        jRes = await client
          .from('journals')
          .upsert(data.journals.map(mappers.journal.toDbLegacy))
      }
      if (jRes.error) return { success: false, error: formatSupabaseError(jRes.error) }
    }

    if (data.projects?.length) {
      const pRes = await client.from('projects').upsert(data.projects.map(mappers.project.toDb))
      if (pRes.error) return { success: false, error: formatSupabaseError(pRes.error) }
    }

    if (data.company) {
      await upsertCompanyProfile(data.company)
    }
    if (data.documentations) {
      await upsertDocumentations(data.documentations)
    }

    return { success: true }
  } catch (err) {
    return { success: false, error: formatSupabaseError(err) }
  }
}
