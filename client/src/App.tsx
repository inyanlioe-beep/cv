import { useEffect, useState } from 'react'
import type { CSSProperties, ChangeEvent, ReactNode } from 'react'
import './App.css'
import './Collection.css'
import './Sections.css'
import './Template.css'

type Profile = { name: string; headline: string; location: string; email: string; phone: string; summary: string; skills: string }
type CVItem = { id: number; label: string; name: string; headline: string; updated_at: string; document_count: number }
type Doc = { id: number; name: string; size: number; created_at: string }
type Section = { id: number; type: 'experience' | 'education' | 'skill'; title: string; organization: string; period: string; description: string }
type TemplateId = 'editorial' | 'modern' | 'minimal' | 'creative'
const templates: { id: TemplateId; name: string; hint: string }[] = [
  { id: 'editorial', name: 'Editorial Teal', hint: 'Sidebar berwarna, klasik dan rapi' },
  { id: 'modern', name: 'Modern Slate', hint: 'Header penuh, aksen garis tegas' },
  { id: 'minimal', name: 'Minimal Mono', hint: 'Satu kolom, tipografi bersih' },
  { id: 'creative', name: 'Creative Bold', hint: 'Blok warna besar, kontras tinggi' },
]
const api = '/api'
const empty: Profile = { name: '', headline: '', location: '', email: '', phone: '', summary: '', skills: '' }
type Draft = { profile: Profile; dirty: boolean }

// Shared request helper: surfaces the server's Indonesian error message instead of a generic failure.
async function request(url: string, init?: RequestInit) {
  const response = await fetch(url, init)
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { error?: string }
    throw Error(body.error ?? `Permintaan gagal (${response.status}).`)
  }
  return response
}

function draftKey(cvId: number) {
  return `cv-atelier.draft.${cvId}`
}

// Persists unsaved edits per active CV so a reload cannot silently drop them.
function readDraft(cvId: number): Draft | null {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(draftKey(cvId)) ?? 'null') as Partial<Draft> | null
    if (!parsed?.profile) return null
    return { profile: { ...empty, ...parsed.profile }, dirty: parsed.dirty === true }
  } catch {
    return null
  }
}

export default function App() {
  const [view, setView] = useState('overview')
  const [profile, setProfile] = useState<Profile>(empty)
  const [cvs, setCvs] = useState<CVItem[]>([])
  const [activeCvId, setActiveCvId] = useState<number | null>(null)
  const [docs, setDocs] = useState<Doc[]>([])
  const [sections, setSections] = useState<Section[]>([])
  const [notice, setNotice] = useState('')
  const [noticeAction, setNoticeAction] = useState<{ label: string; run: () => void } | null>(null)
  const [busy, setBusy] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [aiAvailable, setAiAvailable] = useState(false)
  const [accent, setAccent] = useState(() => window.localStorage.getItem('cv-atelier.accent') || '#2563eb')
  const [scale, setScale] = useState(() => {
    const stored = Number(window.localStorage.getItem('cv-atelier.scale'))
    return stored === 0.9 || stored === 1 || stored === 1.1 ? stored : 1
  })
  const [template, setTemplate] = useState<TemplateId>(() => {
    const stored = window.localStorage.getItem('cv-atelier.template')
    return stored === 'editorial' || stored === 'modern' || stored === 'minimal' || stored === 'creative' ? stored : 'editorial'
  })

  const load = async (cvId: number) => {
    const query = `?cvId=${cvId}`
    const [p, d, s] = await Promise.all([
      fetch(api + '/profile' + query),
      fetch(api + '/documents' + query),
      fetch(api + '/sections' + query),
    ])
    if (!p.ok || !d.ok || !s.ok) throw Error('Data CV gagal dimuat. Periksa koneksi API.')
    const loadedProfile = await p.json() as Profile
    setProfile(loadedProfile)
    setDocs(await d.json())
    setSections(await s.json())
    const savedDraft = readDraft(cvId)
    if (savedDraft && JSON.stringify(savedDraft.profile) !== JSON.stringify(loadedProfile) && window.confirm('Ada draf perubahan yang belum disimpan dari sesi sebelumnya. Pulihkan draf itu?')) {
      setProfile(savedDraft.profile)
      setDirty(true)
      setNotice('Draf perubahan dipulihkan. Simpan untuk menyimpannya permanen.')
    } else {
      window.localStorage.removeItem(draftKey(cvId))
      setDirty(false)
    }
  }

  useEffect(() => {
    const initialize = async () => {
      const capabilities = await fetch(api + '/capabilities').catch(() => null)
      if (capabilities?.ok) {
        const data: { aiExtraction?: boolean } = await capabilities.json()
        setAiAvailable(Boolean(data.aiExtraction))
      }
      const response = await fetch(api + '/cvs')
      if (!response.ok) throw Error('Daftar CV gagal dimuat. Periksa koneksi API.')
      const items: CVItem[] = await response.json()
      if (!items.length) throw Error('Belum ada CV yang dapat dibuka.')
      const storedId = Number(window.localStorage.getItem('cv-atelier.active-cv'))
      const selected = items.find((item) => item.id === storedId)?.id ?? items[0].id
      setCvs(items)
      setActiveCvId(selected)
      setDirty(false)
      window.localStorage.setItem('cv-atelier.active-cv', String(selected))
      await load(selected)
    }
    initialize().catch((error: Error) => setNotice(error.message))
  }, [])

  useEffect(() => {
    window.localStorage.setItem('cv-atelier.template', template)
  }, [template])

  useEffect(() => {
    window.localStorage.setItem('cv-atelier.accent', accent)
  }, [accent])

  useEffect(() => {
    window.localStorage.setItem('cv-atelier.scale', String(scale))
  }, [scale])

  useEffect(() => {
    if (!dirty) return
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnBeforeLeaving)
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving)
  }, [dirty])

  // Autosave: keeps unsaved edits in localStorage; the next open of this CV offers to restore or discard them.
  useEffect(() => {
    if (activeCvId === null || !dirty) return
    const timer = window.setTimeout(() => {
      window.localStorage.setItem(draftKey(activeCvId), JSON.stringify({ profile, dirty }))
    }, 500)
    return () => window.clearTimeout(timer)
  }, [profile, dirty, activeCvId])

  const upload = async (file?: File) => {
    if (!file || activeCvId === null) return
    if (file.size > 10 * 1024 * 1024) { setNotice('Ukuran file maksimal 10 MB.'); return }
    if (!['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/png', 'image/jpeg'].includes(file.type)) {
      setNotice('Gunakan format PDF, DOCX, PNG, atau JPG.')
      return
    }
    setBusy(true)
    setNotice(file.type.startsWith('image/') ? 'Menjalankan OCR untuk scan CV...' : 'Membaca dan memvalidasi CV...')
    try {
      const data = new FormData()
      data.append('file', file)
      data.append('cvId', String(activeCvId))
      const response = await fetch(api + '/documents', { method: 'POST', body: data })
      const result = await response.json()
      if (!response.ok) throw Error(result.error)
      await load(activeCvId)
      setProfile(result.profile)
      setDirty(true)
      const ocr = result.extraction?.source === 'ocr'
      const confidence = result.extraction?.confidence
      const aiUsed = result.extraction?.parser === 'ai'
      const aiFallback = result.extraction?.aiFallback === true
      const readingNotice = ocr
        ? `Scan CV dibaca dengan OCR (${Math.round(confidence)}% confidence).`
        : 'CV berhasil dibaca.'
      const parserNotice = aiUsed
        ? ' Data terstruktur disusun dengan AI.'
        : aiFallback
          ? ' AI tidak tersedia saat ini; parser lokal digunakan.'
          : ''
      setNotice(result.duplicate
        ? 'CV ini sudah pernah diunggah ke CV aktif. Data diperbarui tanpa membuat duplikat.'
        : `${readingNotice}${parserNotice} Periksa lalu simpan datanya.`)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Upload gagal.')
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    if (activeCvId === null) return
    setBusy(true)
    try {
      const response = await fetch(api + `/profile?cvId=${activeCvId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      })
      if (!response.ok) throw Error()
      setProfile(await response.json())
      setDirty(false)
      const cvsResponse = await fetch(api + '/cvs')
      if (cvsResponse.ok) setCvs(await cvsResponse.json())
      setNotice('Profil CV tersimpan.')
    } catch {
      setNotice('Profil gagal disimpan.')
    } finally {
      setBusy(false)
    }
  }

  const createCv = async () => {
    if (dirty && !window.confirm('Perubahan CV aktif belum disimpan. Buat CV baru dan buang perubahan tersebut?')) return
    setBusy(true)
    try {
      const response = await fetch(api + '/cvs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      if (!response.ok) throw Error('CV baru gagal dibuat.')
      const created: CVItem = await response.json()
      const listResponse = await fetch(api + '/cvs')
      const list: CVItem[] = await listResponse.json()
      setCvs(list)
      setActiveCvId(created.id)
      window.localStorage.setItem('cv-atelier.active-cv', String(created.id))
      setProfile(empty)
      setDocs([])
      setSections([])
      setDirty(false)
      setView('overview')
      setNotice(`${created.label} siap diisi.`)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'CV baru gagal dibuat.')
    } finally {
      setBusy(false)
    }
  }

  const renameCv = async () => {
    if (activeCvId === null) return
    const active = cvs.find((item) => item.id === activeCvId)
    if (!active) return
    const label = window.prompt('Nama CV:', active.label)
    if (label === null) return
    const trimmedLabel = label.trim()
    if (!trimmedLabel) { setNotice('Nama CV wajib diisi.'); return }
    if (trimmedLabel === active.label) return
    setBusy(true)
    try {
      const response = await fetch(api + `/cvs/${activeCvId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: trimmedLabel }),
      })
      const result = await response.json()
      if (!response.ok) throw Error(result.error ?? 'Nama CV gagal diperbarui.')
      setCvs((current) => current.map((item) => item.id === activeCvId ? result as CVItem : item))
      setNotice(`Nama CV diubah menjadi “${result.label}”.`)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Nama CV gagal diperbarui.')
    } finally {
      setBusy(false)
    }
  }

  // Downloads the full SQLite content as JSON; the same file is accepted by restore.
  const backup = async () => {
    setBusy(true)
    try {
      const response = await request(api + '/backup')
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `cv-atelier-backup-${new Date().toISOString().slice(0, 10)}.json`
      link.click()
      URL.revokeObjectURL(url)
      setNotice('Backup semua CV berhasil diunduh.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Backup gagal dibuat.')
    } finally {
      setBusy(false)
    }
  }

  // Replaces all CV data with a backup file, so this asks for confirmation first.
  const restore = async (file?: File) => {
    if (!file) return
    if (!window.confirm('Restore akan mengganti SEMUA CV, dokumen, dan section yang tersimpan saat ini. Lanjutkan?')) return
    setBusy(true)
    try {
      const text = await file.text()
      let payload: unknown
      try {
        payload = JSON.parse(text)
      } catch {
        throw Error('File backup bukan JSON yang valid.')
      }
      const response = await request(api + '/restore', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const result = await response.json() as { cvs: number; documents: number; sections: number }
      const listResponse = await request(api + '/cvs')
      const list: CVItem[] = await listResponse.json()
      setCvs(list)
      const next = list[0]
      setActiveCvId(next.id)
      window.localStorage.setItem('cv-atelier.active-cv', String(next.id))
      await load(next.id)
      setDirty(false)
      setNotice(`Backup dipulihkan: ${result.cvs} CV, ${result.documents} dokumen, ${result.sections} section.`)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Restore gagal.')
    } finally {
      setBusy(false)
    }
  }

  const removeDocument = async (document: Doc) => {
    if (activeCvId === null) return
    if (!window.confirm(`Hapus dokumen “${document.name}” dari CV ini?`)) return
    setBusy(true)
    try {
      await request(api + `/documents/${document.id}?cvId=${activeCvId}`, { method: 'DELETE' })
      // The deleted row is kept in memory so the notice can offer an undo.
      const listResponse = await request(api + '/documents?cvId=' + activeCvId)
      setDocs(await listResponse.json())
      setNoticeAction({ label: 'Urungkan', run: () => restoreDocument(document) })
      setNotice(`Dokumen “${document.name}” dihapus.`)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Dokumen gagal dihapus.')
    } finally {
      setBusy(false)
    }
  }

  // Undo is a re-upload: the original file is not stored, so the document reappears without its extracted text.
  const restoreDocument = async (document: Doc) => {
    if (activeCvId === null) return
    setNoticeAction(null)
    setBusy(true)
    try {
      const response = await fetch(api + '/documents', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cvId: activeCvId, name: document.name, size: document.size }) })
      if (!response.ok) throw Error('Dokumen tidak dapat dikembalikan; unggah ulang file aslinya.')
      await load(activeCvId)
      setNotice('Dokumen dikembalikan tanpa teks hasil ekstraksi. Unggah ulang file aslinya bila perlu.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Dokumen gagal dikembalikan.')
    } finally {
      setBusy(false)
    }
  }

  const duplicateCv = async () => {
    if (activeCvId === null || busy) return
    const active = cvs.find((item) => item.id === activeCvId)
    if (!active) return
    if (dirty && !window.confirm('Perubahan CV aktif belum disimpan. Gandakan versi tersimpan dan buang perubahan ini?')) return
    const label = window.prompt('Nama untuk salinan CV:', `${active.label} - Salinan`)
    if (label === null) return
    if (!label.trim()) { setNotice('Nama CV wajib diisi.'); return }
    setBusy(true)
    try {
      const response = await fetch(api + `/cvs/${activeCvId}/duplicate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: label.trim() }),
      })
      const created: CVItem & { error?: string } = await response.json()
      if (!response.ok) throw Error(created.error ?? 'CV gagal digandakan.')
      const listResponse = await fetch(api + '/cvs')
      if (!listResponse.ok) throw Error('Daftar CV gagal dimuat.')
      const list: CVItem[] = await listResponse.json()
      setCvs(list)
      setActiveCvId(created.id)
      window.localStorage.setItem('cv-atelier.active-cv', String(created.id))
      await load(created.id)
      setDirty(false)
      setView('cv')
      setNotice(`“${created.label}” dibuat dari “${active.label}”.`)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'CV gagal digandakan.')
    } finally {
      setBusy(false)
    }
  }

  const selectCv = async (cvId: number) => {
    if (cvId === activeCvId || busy) return
    if (dirty && !window.confirm('Perubahan CV aktif belum disimpan. Tetap beralih dan buang perubahan tersebut?')) return
    setBusy(true)
    try {
      await load(cvId)
      setActiveCvId(cvId)
      setDirty(false)
      window.localStorage.setItem('cv-atelier.active-cv', String(cvId))
      setNotice('CV aktif diganti.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'CV gagal dibuka.')
    } finally {
      setBusy(false)
    }
  }

  const deleteCv = async () => {
    if (activeCvId === null || cvs.length <= 1) return
    if (dirty && !window.confirm('Perubahan CV aktif belum disimpan. Tetap lanjutkan?')) return
    const active = cvs.find((item) => item.id === activeCvId)
    if (!window.confirm(`Hapus "${active?.label ?? 'CV ini'}" beserta dokumen dan section di dalamnya?`)) return
    setBusy(true)
    try {
      const response = await fetch(api + `/cvs/${activeCvId}`, { method: 'DELETE' })
      if (!response.ok) throw Error((await response.json()).error ?? 'CV gagal dihapus.')
      const listResponse = await fetch(api + '/cvs')
      const list: CVItem[] = await listResponse.json()
      const next = list[0]
      setCvs(list)
      setActiveCvId(next.id)
      window.localStorage.setItem('cv-atelier.active-cv', String(next.id))
      await load(next.id)
      setDirty(false)
      setNotice('CV dan data yang terkait telah dihapus.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'CV gagal dihapus.')
    } finally {
      setBusy(false)
    }
  }

  const exportCv = () => {
    const vscodeHost = /electron|visual studio code/i.test(navigator.userAgent) || Boolean((window as Window & { acquireVsCodeApi?: unknown }).acquireVsCodeApi)
    if (vscodeHost) {
      if (view !== 'templates') setView('templates')
      setNotice('Pratinjau cetak tidak didukung di jendela Visual Studio Code. Buka ' + window.location.origin + ' di Chrome atau Edge, lalu pilih Unduh / Cetak CV.')
      return
    }
    if (view !== 'templates') {
      setView('templates')
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => window.print()))
      return
    }
    window.print()
  }

  const set = (key: keyof Profile, value: string) => {
    setDirty(true)
    setProfile((current) => ({ ...current, [key]: value }))
  }
  const nav = [['overview', 'Overview'], ['cv', 'CV saya'], ['templates', 'Template'], ['settings', 'Pengaturan']]
  const title = view === 'overview' ? 'Kendalikan cerita kariermu.' : view === 'cv' ? 'CV saya' : view === 'templates' ? 'Editor template' : 'Pengaturan'

  return <div className="app">
    <aside>
      <h1>CV <i>Atelier</i></h1>
      {nav.map(([key, label]) => <button className={view === key ? 'active' : ''} onClick={() => setView(key)} key={key}>{label}</button>)}
      <small>Ruang kerja lokal<br />{cvs.length} CV tersimpan di SQLite.</small>
    </aside>
    <main>
      <header>
        <div><b>CV MANAGEMENT</b><h2>{title}</h2></div>
        <button className="primary print-action" onClick={exportCv}>Unduh / Cetak CV</button>
      </header>
      <section className="cv-collection-toolbar" aria-label="Kelola koleksi CV">
        <label>CV aktif
          <select value={activeCvId ?? ''} disabled={busy || cvs.length === 0} onChange={(event) => selectCv(Number(event.target.value))}>
            {cvs.map((item) => <option key={item.id} value={item.id}>{item.label || item.name || 'CV tanpa nama'}</option>)}
          </select>
        </label>
        <button className="secondary" disabled={busy} onClick={createCv}>+ CV Baru</button>
        <button className="secondary" disabled={busy || activeCvId === null} onClick={duplicateCv}>Duplikat CV</button>
        <button className="secondary" disabled={busy || activeCvId === null} onClick={renameCv}>Ubah nama</button>
        <button className="delete cv-delete" disabled={busy || cvs.length <= 1} onClick={deleteCv}>Hapus CV</button>
      </section>
      {notice && <p className="notice">{notice}{noticeAction && <button className="secondary notice-action" onClick={() => { noticeAction.run(); setNoticeAction(null) }}>{noticeAction.label}</button>}</p>}
      {view === 'overview' && <><Uploader busy={busy} upload={upload} aiAvailable={aiAvailable} /><div className="grid"><Documents docs={docs} remove={removeDocument} busy={busy} /><ProfileEditor profile={profile} set={set} save={save} busy={busy} /></div></>}
      {view === 'cv' && <><div className="grid"><Documents docs={docs} remove={removeDocument} busy={busy} /><ProfileEditor profile={profile} set={set} save={save} busy={busy} /></div><Sections cvId={activeCvId} sections={sections} reload={() => activeCvId === null ? Promise.resolve() : load(activeCvId)} notice={setNotice} /></>}
      {view === 'templates' && <TemplatePreview profile={profile} sections={sections} accent={accent} setAccent={setAccent} scale={scale} setScale={setScale} template={template} setTemplate={setTemplate} />}
      {view === 'settings' && <section className="panel"><h2>Pengaturan</h2><p>Setiap CV, profil, dokumen, dan section dikelola secara terpisah.</p><div className="settings-actions"><button className="secondary" disabled={busy} onClick={backup}>Unduh backup (JSON)</button><label className="restore-label">Pulihkan backup<input type="file" accept=".json,application/json" disabled={busy} onChange={(event: ChangeEvent<HTMLInputElement>) => { restore(event.target.files?.[0]); event.target.value = '' }} /></label></div></section>}
    </main>
  </div>
}

function TemplatePreview({ profile, sections, accent, setAccent, scale, setScale, template, setTemplate }: { profile: Profile; sections: Section[]; accent: string; setAccent: (value: string) => void; scale: number; setScale: (value: number) => void; template: TemplateId; setTemplate: (value: TemplateId) => void }) {
  const experience = sections.filter((item) => item.type === 'experience')
  const education = sections.filter((item) => item.type === 'education')
  const skills = [...new Set([...profile.skills.split(/[,|\n]/).map((item) => item.trim()), ...sections.filter((item) => item.type === 'skill').map((item) => item.title.trim())].filter(Boolean))]
  const contacts = [profile.email, profile.phone, profile.location].filter(Boolean)
  const entries = (items: Section[]) => items.length
    ? items.map((item) => <div className="resume-entry" key={item.id}><div className="resume-entry-heading"><h3>{item.title}</h3>{item.period && <span>{item.period}</span>}</div>{item.organization && <p className="resume-organization">{item.organization}</p>}{item.description && <p>{item.description}</p>}</div>)
    : <p className="resume-placeholder">Belum ada data untuk ditampilkan.</p>
  const skillList = skills.length ? <ul>{skills.map((skill, index) => <li key={index}>{skill}</li>)}</ul> : <p className="resume-placeholder">Keahlian utama Anda.</p>
  const contactList = contacts.length ? <ul className="contact-list">{contacts.map((contact, index) => <li key={index}>{contact}</li>)}</ul> : <p className="resume-placeholder">Tambahkan email, telepon, dan lokasi.</p>
  const avatar = profile.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('')
  const summary = <p className={profile.summary ? '' : 'resume-placeholder'}>{profile.summary || 'Tambahkan ringkasan profesional untuk memperkenalkan pengalaman dan fokus karier Anda.'}</p>
  const identity = { contacts, avatar, summary, skillList, contactList, entries, experience, education }
  return <section className="template-workspace">
    <div className="template-toolbar">
      <div className="template-toolbar-copy"><strong>Pratinjau CV</strong><span>Tampilan langsung dari data profil dan riwayat karier.</span></div>
      <label>Warna aksen<input aria-label="Warna aksen" type="color" value={accent} onChange={(event) => setAccent(event.target.value)} /></label>
      <label>Ukuran teks<select value={scale} onChange={(event) => setScale(Number(event.target.value))}><option value=".9">Kecil</option><option value="1">Normal</option><option value="1.1">Besar</option></select></label>
    </div>
    <div className="template-picker" role="radiogroup" aria-label="Pilih template">
      {templates.map((item) => <button key={item.id} type="button" role="radio" aria-checked={template === item.id} className={'template-option' + (template === item.id ? ' selected' : '')} onClick={() => setTemplate(item.id)}>
        <span className={'template-thumb thumb-' + item.id} aria-hidden="true"><i /><i /><i /></span>
        <strong>{item.name}</strong>
        <small>{item.hint}</small>
      </button>)}
    </div>
    {template === 'editorial' && <EditorialTemplate profile={profile} accent={accent} scale={scale} {...identity} />}
    {template === 'modern' && <ModernTemplate profile={profile} accent={accent} scale={scale} {...identity} />}
    {template === 'minimal' && <MinimalTemplate profile={profile} accent={accent} scale={scale} {...identity} />}
    {template === 'creative' && <CreativeTemplate profile={profile} accent={accent} scale={scale} {...identity} />}
  </section>
}

type TemplateProps = {
  profile: Profile
  accent: string
  scale: number
  contacts: string[]
  avatar: string
  summary: ReactNode
  skillList: ReactNode
  contactList: ReactNode
  entries: (items: Section[]) => ReactNode
  experience: Section[]
  education: Section[]
}
function EditorialTemplate({ profile, accent, scale, contacts, summary, skillList, contactList, entries, experience, education }: TemplateProps) {
  return <article className="resume resume-editorial" style={{ '--accent': accent, fontSize: scale + 'em' } as CSSProperties}>
    <div className="resume-brand"><span>CV ATELIER</span><span>CURRICULUM VITAE</span></div>
    <div className="resume-heading"><h1>{profile.name || 'Nama Lengkap'}</h1><p className="resume-role">{profile.headline || 'Jabatan atau profesi'}</p></div>
    <div className="resume-contact">{contacts.length ? contacts.map((item, index) => <span key={index}>{item}</span>) : <span className="resume-placeholder">Email | Telepon | Lokasi</span>}</div>
    <div className="resume-layout">
      <div className="resume-main">
        <section className="resume-section"><h2>Profil</h2>{summary}</section>
        <section className="resume-section"><h2>Pengalaman</h2>{entries(experience)}</section>
        <section className="resume-section"><h2>Pendidikan</h2>{entries(education)}</section>
      </div>
      <aside className="resume-sidebar"><section className="resume-section"><h2>Keahlian</h2>{skillList}</section><section className="resume-section"><h2>Kontak</h2>{contactList}</section></aside>
    </div>
    <div className="resume-footer"><span>{profile.name || 'Nama Anda'}</span><span>CV ATELIER</span></div>
  </article>
}

function ModernTemplate({ profile, accent, scale, contacts, avatar, summary, skillList, contactList, entries, experience, education }: TemplateProps) {
  return <article className="resume resume-modern" style={{ '--accent': accent, fontSize: scale + 'em' } as CSSProperties}>
    <header className="modern-head">
      <div className="modern-avatar" aria-hidden="true">{avatar || 'CV'}</div>
      <div className="modern-identity"><h1>{profile.name || 'Nama Lengkap'}</h1><p className="resume-role">{profile.headline || 'Jabatan atau profesi'}</p></div>
    </header>
    <div className="modern-contact">{contacts.length ? contacts.map((item, index) => <span key={index}>{item}</span>) : <span className="resume-placeholder">Email | Telepon | Lokasi</span>}</div>
    <div className="modern-body">
      <section className="resume-section"><h2>Profil</h2>{summary}</section>
      <section className="resume-section"><h2>Pengalaman</h2>{entries(experience)}</section>
      <section className="resume-section"><h2>Pendidikan</h2>{entries(education)}</section>
      <div className="modern-columns">
        <section className="resume-section"><h2>Keahlian</h2>{skillList}</section>
        <section className="resume-section"><h2>Kontak</h2>{contactList}</section>
      </div>
    </div>
    <div className="resume-footer"><span>{profile.name || 'Nama Anda'}</span><span>CV ATELIER</span></div>
  </article>
}

function MinimalTemplate({ profile, accent, scale, contacts, summary, skillList, contactList, entries, experience, education }: TemplateProps) {
  return <article className="resume resume-minimal" style={{ '--accent': accent, fontSize: scale + 'em' } as CSSProperties}>
    <div className="minimal-head"><h1>{profile.name || 'Nama Lengkap'}</h1><p className="resume-role">{profile.headline || 'Jabatan atau profesi'}</p></div>
    {contacts.length > 0 && <div className="minimal-contact">{contacts.join('  ·  ')}</div>}
    <section className="resume-section"><h2>Profil</h2>{summary}</section>
    <section className="resume-section"><h2>Pengalaman</h2>{entries(experience)}</section>
    <section className="resume-section"><h2>Pendidikan</h2>{entries(education)}</section>
    <section className="resume-section"><h2>Keahlian</h2>{skillList}</section>
    {contacts.length > 0 && <section className="resume-section"><h2>Kontak</h2>{contactList}</section>}
    <div className="resume-footer"><span>{profile.name || 'Nama Anda'}</span><span>CV ATELIER</span></div>
  </article>
}

function CreativeTemplate({ profile, accent, scale, contacts, avatar, summary, skillList, contactList, entries, experience, education }: TemplateProps) {
  return <article className="resume resume-creative" style={{ '--accent': accent, fontSize: scale + 'em' } as CSSProperties}>
    <div className="creative-hero">
      <div className="creative-initials" aria-hidden="true">{avatar || 'CV'}</div>
      <h1>{profile.name || 'Nama Lengkap'}</h1>
      <p className="resume-role">{profile.headline || 'Jabatan atau profesi'}</p>
      <div className="creative-contact">{contacts.length ? contacts.map((item, index) => <span key={index}>{item}</span>) : <span className="resume-placeholder">Email | Telepon | Lokasi</span>}</div>
    </div>
    <div className="creative-body">
      <section className="resume-section"><h2>Profil</h2>{summary}</section>
      <div className="creative-grid">
        <div className="creative-primary"><section className="resume-section"><h2>Pengalaman</h2>{entries(experience)}</section><section className="resume-section"><h2>Pendidikan</h2>{entries(education)}</section></div>
        <aside className="creative-side"><section className="resume-section"><h2>Keahlian</h2>{skillList}</section><section className="resume-section"><h2>Kontak</h2>{contactList}</section></aside>
      </div>
    </div>
    <div className="resume-footer"><span>{profile.name || 'Nama Anda'}</span><span>CV ATELIER</span></div>
  </article>
}

function Uploader({ busy, upload, aiAvailable }: { busy: boolean; upload: (file?: File) => void; aiAvailable: boolean }) {
  const [dragging, setDragging] = useState(false)
  return <section className="panel upload"><h2>Import CV</h2><p>PDF, DOCX, PNG, atau JPG hingga 10 MB. Scan gambar dibaca menggunakan OCR dan harus diperiksa kembali.</p><p className="ai-note">{aiAvailable ? 'AI aktif. Teks CV akan dikirim ke provider AI yang dikonfigurasi untuk menyusun data terstruktur.' : 'AI belum dikonfigurasi. Pembacaan teks dan OCR lokal tetap tersedia.'}</p><label
    className={'drop' + (dragging ? ' dragging' : '')}
    onDragOver={(event) => { event.preventDefault(); if (!busy) setDragging(true) }}
    onDragLeave={() => setDragging(false)}
    onDrop={(event) => { event.preventDefault(); setDragging(false); if (!busy) upload(event.dataTransfer.files?.[0]) }}>
    <input type="file" accept=".pdf,.docx,.png,.jpg,.jpeg" disabled={busy} onChange={(event: ChangeEvent<HTMLInputElement>) => upload(event.target.files?.[0])} /><strong>{busy ? 'Memproses...' : 'Pilih atau tarik CV ke sini'}</strong><span>PDF, DOCX, PNG, atau JPG</span></label></section>
}

function Documents({ docs, remove, busy }: { docs: Doc[]; remove: (document: Doc) => void; busy: boolean }) {
  return <section className="panel"><h2>Dokumen CV</h2>{docs.length ? <ul>{docs.map((document) => <li key={document.id}><b>CV</b><div><strong>{document.name}</strong><small>{(document.size / 1024 / 1024).toFixed(1)} MB | {new Date(document.created_at).toLocaleDateString('id-ID')}</small></div><em>Tervalidasi</em><button className="delete document-delete" disabled={busy} onClick={() => remove(document)} aria-label={'Hapus ' + document.name}>Hapus</button></li>)}</ul> : <p>Belum ada CV yang tersimpan.</p>}</section>
}

function Sections({ cvId, sections, reload, notice }: { cvId: number | null; sections: Section[]; reload: () => Promise<void>; notice: (message: string) => void }) {
  const [type, setType] = useState<Section['type']>('experience')
  const [title, setTitle] = useState('')
  const [organization, setOrganization] = useState('')
  const [period, setPeriod] = useState('')
  const [description, setDescription] = useState('')
  const [editing, setEditing] = useState<Section | null>(null)
  const add = async () => {
    if (!title.trim()) { notice('Judul section wajib diisi.'); return }
    if (cvId === null) return
    const response = await fetch(api + '/sections', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cvId, type, title, organization, period, description }) })
    if (!response.ok) { notice((await response.json()).error); return }
    setTitle(''); setOrganization(''); setPeriod(''); setDescription('')
    await reload()
    notice(response.status === 200 ? 'Section tersebut sudah ada di CV ini.' : 'Section ditambahkan.')
  }
  const saveEdit = async () => {
    if (!editing || cvId === null) return
    const response = await fetch(api + '/sections/' + editing.id + '?cvId=' + cvId, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing) })
    if (!response.ok) { notice((await response.json()).error); return }
    setEditing(null)
    await reload()
    notice('Section diperbarui.')
  }
  const remove = async (id: number) => {
    if (cvId === null) return
    const response = await fetch(api + '/sections/' + id + '?cvId=' + cvId, { method: 'DELETE' })
    if (!response.ok) { notice('Section gagal dihapus.'); return }
    if (editing?.id === id) setEditing(null)
    await reload()
    notice('Section dihapus.')
  }
  // Swaps with the neighbour in the same group; the server stores the new order in the position column.
  const move = async (kind: Section['type'], id: number, direction: -1 | 1) => {
    if (cvId === null) return
    const ids = sections.filter((item) => item.type === kind).map((item) => item.id)
    const index = ids.indexOf(id)
    const target = index + direction
    if (index < 0 || target < 0 || target >= ids.length) return
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    const response = await fetch(api + '/sections/reorder', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cvId, type: kind, ids }) })
    if (!response.ok) { notice('Urutan section gagal disimpan.'); return }
    await reload()
  }
  return <section className="panel">
    <h2>Pengalaman, pendidikan, dan keahlian</h2>
    <div className="section-form">
      <select value={type} onChange={(event) => setType(event.target.value as Section['type'])}><option value="experience">Pengalaman kerja</option><option value="education">Pendidikan</option><option value="skill">Keahlian</option></select>
      <input placeholder={type === 'skill' ? 'Contoh: Figma' : 'Jabatan, gelar, atau keahlian'} value={title} onChange={(event) => setTitle(event.target.value)} />
      {type !== 'skill' && <><input placeholder="Perusahaan atau institusi" value={organization} onChange={(event) => setOrganization(event.target.value)} /><input placeholder="2022 - Sekarang" value={period} onChange={(event) => setPeriod(event.target.value)} /></>}
      <button className="secondary" onClick={add}>Tambah section</button>
      <textarea className="section-description-input" placeholder="Tanggung jawab atau pencapaian (opsional)" value={description} onChange={(event) => setDescription(event.target.value)} />
    </div>
    {(['experience', 'education', 'skill'] as const).map((kind) => <div className="section-group" key={kind}>
      <h3>{kind === 'experience' ? 'Pengalaman kerja' : kind === 'education' ? 'Pendidikan' : 'Keahlian'}</h3>
      {sections.filter((item) => item.type === kind).map((item, index, group) => <div className="section-item" key={item.id}>
        {editing?.id === item.id ? <div className="section-edit">
          <input aria-label="Judul" value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} />
          {editing.type !== 'skill' && <><input aria-label="Perusahaan atau institusi" value={editing.organization} onChange={(event) => setEditing({ ...editing, organization: event.target.value })} /><input aria-label="Periode" value={editing.period} onChange={(event) => setEditing({ ...editing, period: event.target.value })} /></>}
          <textarea aria-label="Deskripsi" placeholder="Tanggung jawab atau pencapaian" value={editing.description} onChange={(event) => setEditing({ ...editing, description: event.target.value })} />
          <div className="section-edit-actions"><button className="primary" onClick={saveEdit}>Simpan</button><button className="secondary" onClick={() => setEditing(null)}>Batal</button></div>
        </div> : <>
          <div className="section-item-copy"><strong>{item.title}</strong>{item.organization && <span>{item.organization}</span>}{item.period && <small>{item.period}</small>}{item.description && <p className="section-description">{item.description}</p>}</div>
          <div className="section-actions"><button className="secondary" onClick={() => move(item.type, item.id, -1)} disabled={index === 0} aria-label={'Naikkan ' + item.title}>↑</button><button className="secondary" onClick={() => move(item.type, item.id, 1)} disabled={index === group.length - 1} aria-label={'Turunkan ' + item.title}>↓</button><button className="secondary" onClick={() => setEditing({ ...item })}>Ubah</button><button className="delete" onClick={() => remove(item.id)} aria-label={'Hapus ' + item.title}>Hapus</button></div>
        </>}
      </div>)}
      {!sections.some((item) => item.type === kind) && <p className="muted">Belum ada data.</p>}
    </div>)}
  </section>
}

function ProfileEditor({ profile, set, save, busy }: { profile: Profile; set: (key: keyof Profile, value: string) => void; save: () => void; busy: boolean }) {
  const inputs: [keyof Profile, string, 'input' | 'textarea'][] = [['name', 'Nama lengkap', 'input'], ['headline', 'Headline', 'input'], ['location', 'Lokasi', 'input'], ['email', 'Email', 'input'], ['phone', 'Telepon', 'input'], ['summary', 'Ringkasan', 'textarea'], ['skills', 'Keahlian', 'input']]
  return <section className="panel"><h2>Data terstruktur</h2><div className="fields">{inputs.map(([key, label, type]) => <label className={type === 'textarea' ? 'wide' : ''} key={key}>{label}{type === 'textarea' ? <textarea value={profile[key]} onChange={(event) => set(key, event.target.value)} /> : <input value={profile[key]} onChange={(event) => set(key, event.target.value)} />}</label>)}</div><button className="primary" disabled={busy} onClick={save}>Simpan perubahan</button></section>
}
