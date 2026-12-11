import React, { useEffect, useRef, useState } from 'react'
import CardEditor, { cleanCardFields } from './CardEditor'
import MemoryCard from './MemoryCard'
import './dashboard.css'

const MAX_IMAGES = 10, MAX_BYTES = 10485760
const TYPES = ['image/png', 'image/jpeg', 'image/webp']
const STATUS = { ready: 'Ready', processing: 'Reading…', done: 'Ready to review', failed: 'Could not read this image', saved: 'Saved', discarded: 'Discarded' }
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const toProcess = item => item.selected && (item.status === 'ready' || item.status === 'failed')

async function readEntry(entry) {
  if (entry.isFile) return [await new Promise((resolve, reject) => entry.file(resolve, reject))]
  if (!entry.isDirectory) return []
  const reader = entry.createReader(); const files = []
  while (true) {
    const batch = await new Promise((resolve, reject) => reader.readEntries(resolve, reject))
    if (!batch.length) return files
    for (const child of batch) files.push(...await readEntry(child))
  }
}

function ImagePreview({ file, thumbnail = false }) {
  const [url, setUrl] = useState('')
  useEffect(() => { const next = URL.createObjectURL(file); setUrl(next); return () => URL.revokeObjectURL(next) }, [file])
  return url ? <img src={url} alt={thumbnail ? '' : 'Screenshot under review'} /> : null
}

// A modal in the shape of a desktop window. The native dialog gives focus trapping and Escape.
function Window({ title, note, wide, onClose, children }) {
  const ref = useRef(null)
  useEffect(() => { const el = ref.current; el.showModal(); return () => el.close() }, [])
  return <dialog ref={ref} className={'win window' + (wide ? ' window--wide' : '')} aria-label={title} onCancel={e => { e.preventDefault(); onClose() }}>
    <div className="win__bar window__bar">
      <button type="button" className="window__close" onClick={onClose} aria-label="Close"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="m3 3 8 8m0-8-8 8" /></svg></button>
      <span>{title}</span><span>{note}</span>
    </div>
    <div className="win__body window__body">{children}</div>
  </dialog>
}

function SavedCard({ card, error, onClose, onSave, onDelete }) {
  const [draft, setDraft] = useState(null), [busy, setBusy] = useState(false), [copied, setCopied] = useState(''), [manual, setManual] = useState(false)
  const text = [card.title, card.summary, ...card.details.map(d => `${d.label}: ${d.value}`)].filter(Boolean).join('\n')
  async function copy() { try { await navigator.clipboard.writeText(text); setCopied('Copied. Paste it into Notes or Reminders.') } catch { setManual(true) } }
  async function share() { try { await navigator.share({ title: card.title, text }) } catch (e) { if (e.name !== 'AbortError') setCopied('Sharing did not work here. Use Copy text.') } }
  async function save() { setBusy(true); if (await onSave(draft)) { setDraft(null); setCopied('') } setBusy(false) }
  function close() { if (!draft || confirm('Discard your changes?')) onClose() }
  return <Window title={draft ? 'Edit card' : 'Saved card'} onClose={close}>
    <div className="window__scroll">{draft ? <CardEditor draft={draft} onChange={setDraft} /> : <MemoryCard card={card} big titleAs="h2" />}
      {manual && !draft && <label className="manual">Select and copy this text<textarea readOnly rows={6} value={text} onFocus={e => e.target.select()} /></label>}
    </div>
    <div className="window__foot">
      {error && <p className="error" role="alert">{error}</p>}
      <p className="window__status" role="status">{copied}</p>
      {draft ? <><button className="btn push" onClick={() => setDraft(null)}>Cancel</button><button className="btn btn--primary" disabled={busy || !draft.title.trim()} onClick={save}>{busy ? 'Saving…' : 'Save changes'}</button></>
        : <><button className="btn btn--danger push" onClick={onDelete}>Delete</button><button className="btn" onClick={() => setDraft(card)}>Edit</button>
          <button className={'btn' + (navigator.share ? '' : ' btn--primary')} onClick={copy}>Copy text</button>{navigator.share && <button className="btn btn--primary" onClick={share}>Share card</button>}</>}
    </div>
  </Window>
}

export default function Dashboard({ user, db, onSignOut }) {
  const [cards, setCards] = useState([]), [loading, setLoading] = useState(true), [query, setQuery] = useState(''), [selectedId, setSelectedId] = useState(null)
  const [importing, setImporting] = useState(false), [queue, setQueue] = useState([]), [skipped, setSkipped] = useState(0), [active, setActive] = useState(null)
  const [busy, setBusy] = useState(false), [saving, setSaving] = useState(false), [error, setError] = useState(''), [dragging, setDragging] = useState(false), [expanded, setExpanded] = useState(false)
  const abort = useRef(null)
  const selected = cards.find(c => c.id === selectedId)

  async function load() { const { data, error } = await db.from('memories').select('*').order('created_at', { ascending: false }); if (error) setError(error.message); else setCards(data); setLoading(false) }
  useEffect(() => { load(); return () => abort.current?.abort() }, [])

  function openImport() { setQueue([]); setSkipped(0); setError(''); setActive(null); setImporting(true) }
  function addFiles(files) {
    const all = Array.from(files)
    const valid = all.filter(f => TYPES.includes(f.type) && f.size <= MAX_BYTES)
    if (!importing) openImport()
    setSkipped(n => n + all.length - valid.length)
    setQueue(q => [...q, ...valid.map(f => ({ id: crypto.randomUUID(), file: f, selected: valid.length === 1 && q.filter(toProcess).length < MAX_IMAGES, status: 'ready' }))])
  }
  async function dropFiles(event) {
    event.preventDefault(); setDragging(false)
    const plain = event.dataTransfer.files
    const entries = Array.from(event.dataTransfer.items).map(item => item.webkitGetAsEntry?.()).filter(Boolean)
    if (!entries.length) { if (plain.length) addFiles(plain); return }
    try { addFiles((await Promise.all(entries.map(readEntry))).flat()) } catch { if (!importing) openImport(); setError('Could not read this folder. Use Choose folder.') }
  }
  const dropTarget = {
    onDragOver: e => { if (Array.from(e.dataTransfer.types).includes('Files')) { e.preventDefault(); setDragging(true) } },
    onDragLeave: e => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false) },
    onDrop: dropFiles,
  }
  function toggle(id, on) { setQueue(q => on && q.filter(toProcess).length >= MAX_IMAGES ? q : q.map(x => x.id === id ? { ...x, selected: on } : x)) }

  async function process(items) {
    const run = new AbortController(); abort.current = run
    setBusy(true); setError('')
    const ids = items.map(x => x.id)
    setQueue(q => q.map(x => ids.includes(x.id) ? { ...x, batch: true } : x))
    for (const item of items) {
      if (run.signal.aborted) return
      setQueue(q => q.map(x => x.id === item.id ? { ...x, status: 'processing' } : x))
      const form = new FormData(); form.append('image', item.file)
      const { data, error } = await db.functions.invoke('process-capture', { body: form, signal: run.signal })
      if (run.signal.aborted) return
      setQueue(q => q.map(x => x.id === item.id ? { ...x, status: error ? 'failed' : 'done', draft: error ? undefined : data } : x))
    }
    setBusy(false)
  }
  function closeImport() {
    const unsaved = busy || queue.some(x => x.status === 'done')
    if (unsaved && !confirm('Close and discard unsaved drafts? Saved cards stay.')) return
    abort.current?.abort(); setBusy(false); setImporting(false); setActive(null); setQueue([]); setError('')
  }
  function settle(id, status) {
    const next = queue.map(x => x.id === id ? { ...x, status, selected: false, draft: undefined } : x)
    setQueue(q => q.map(x => x.id === id ? { ...x, status, selected: false, draft: undefined } : x)); setError(''); setExpanded(false)
    const at = next.findIndex(x => x.id === id)
    setActive([...next.slice(at + 1), ...next.slice(0, at)].find(x => x.status === 'done') || null)
  }
  async function saveDraft() {
    setSaving(true)
    const { data, error } = await db.from('memories').insert({ id: active.id, ...cleanCardFields(active.draft) }).select().single()
    setSaving(false)
    if (error) { setError(`Not saved: ${error.message}`); return }
    setCards(c => [data, ...c]); settle(active.id, 'saved')
  }
  function backToList() { setQueue(q => q.map(x => x.id === active.id ? { ...x, draft: active.draft } : x)); setActive(null); setError('') }
  async function updateCard(draft) {
    const { data, error } = await db.from('memories').update(cleanCardFields(draft)).eq('id', selected.id).select().single()
    if (error) { setError(error.message); return false }
    setError(''); setCards(c => c.map(x => x.id === data.id ? data : x)); return true
  }
  async function removeCard() {
    if (!confirm('Delete this memory?')) return
    const { error } = await db.from('memories').delete().eq('id', selected.id)
    if (error) { setError(error.message); return }
    setCards(c => c.filter(x => x.id !== selected.id)); setSelectedId(null)
  }

  const q = query.trim().toLowerCase()
  const matches = cards.filter(c => [c.title, c.summary, ...(c.details || []).flatMap(d => [d.label, d.value])].join('\n').toLowerCase().includes(q))
  const count = queue.filter(toProcess).length
  const drafts = queue.filter(x => x.status === 'done')
  const batch = queue.filter(x => x.batch)
  const selectable = queue.filter(x => x.status === 'ready' || x.status === 'failed')

  return <div className="desktop dash" {...(importing ? {} : dropTarget)}>
    <header className="menubar"><div className="menubar__in dash__bar">
      <a className="brand" href="/memories" onClick={e => { e.preventDefault(); setQuery('') }}><img src="/brand/mark.svg" alt="" width="26" height="26" />FromRoll</a>
      <span className="dash__email">{user.email}</span>
      <button className="menubar__item menubar__item--strong" onClick={onSignOut}>Sign out</button>
    </div></header>
    <main className="dash__body">
      <div className="dash__title"><h1>My memories</h1><button className="btn btn--primary" onClick={openImport}>Add screenshots</button></div>
      <label className="searchfield"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4.5 4.5" /></svg>
        <span className="sr">Search memories</span><input type="search" placeholder="Search a place, date, or price" value={query} onChange={e => setQuery(e.target.value)} />
        <span className="dash__count" role="status">{loading ? '' : q ? `${matches.length} of ${cards.length}` : plural(cards.length, 'card')}</span></label>
      {error && !importing && !selected && <p role="alert" className="error">{error}</p>}
      {loading && <p className="dash__loading" role="status">Loading your cards…</p>}
      {matches.length > 0 && <div className="cards">{matches.map(c => <button className="memory" key={c.id} onClick={() => { setError(''); setSelectedId(c.id) }}><MemoryCard card={c} limit={2} showSummary={false} /></button>)}</div>}
      {!loading && !matches.length && (q
        ? <div className="empty"><h2>No cards match “{query.trim()}”</h2><button className="btn" onClick={() => setQuery('')}>Clear search</button></div>
        : !error && <div className="empty"><h2>Add your first screenshot</h2><p>Drop images or a folder anywhere on this page. You check each card before it’s saved.</p><button className="btn" onClick={openImport}>Choose screenshots</button></div>)}
    </main>
    {dragging && !importing && <div className="dropcover" aria-hidden="true"><span>Drop to add screenshots</span></div>}

    {importing && (active
      ? <Window wide title={active.file.name} note={batch.length > 1 ? `${batch.findIndex(x => x.id === active.id) + 1} of ${batch.length}` : ''} onClose={closeImport}>
        <div className="review">
          <div className={'review__source' + (expanded ? ' is-expanded' : '')}><ImagePreview file={active.file} />
            <button type="button" className="btn review__expand" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Shrink screenshot' : 'Expand screenshot'}</button></div>
          <div className="review__fields" key={active.id}><CardEditor draft={active.draft} onChange={d => setActive({ ...active, draft: d })} /></div>
        </div>
        <div className="window__foot">
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn push" disabled={saving} onClick={backToList}>All screenshots</button>
          <button className="btn btn--danger" disabled={saving} onClick={() => settle(active.id, 'discarded')}>Discard</button>
          <button className="btn btn--primary" disabled={saving || !active.draft.title.trim()} onClick={saveDraft}>{saving ? 'Saving…' : drafts.length > 1 ? 'Save & next' : 'Save card'}</button>
        </div>
      </Window>
      : <Window wide title="Add screenshots" note={queue.length ? `${count} selected` : ''} onClose={closeImport}>
        <div className="window__scroll" {...dropTarget}>
          <div className={'drop' + (dragging ? ' is-hot' : '') + (queue.length ? ' drop--small' : '')}>
            <div><strong>{dragging ? 'Drop to add' : queue.length ? 'Add more' : 'Drop screenshots or a folder here'}</strong><p>PNG, JPEG, or WebP, up to 10 MB each</p></div>
            <div className="drop__pick">
              <label className="btn filebutton">Choose images<input type="file" accept={TYPES.join(',')} multiple onChange={e => { addFiles(e.target.files); e.target.value = '' }} /></label>
              <label className="btn filebutton">Choose folder<input type="file" webkitdirectory="" multiple onChange={e => { addFiles(e.target.files); e.target.value = '' }} /></label></div>
          </div>
          {skipped > 0 && <p className="note-line" role="status">{plural(skipped, 'file')} skipped. FromRoll reads PNG, JPEG, and WebP images up to 10 MB.</p>}
          {queue.length > 0 && <div className="sheet__head"><span>{queue.length > MAX_IMAGES ? `Choose up to ${MAX_IMAGES} of ${queue.length}` : plural(queue.length, 'screenshot')}</span>
            {selectable.length > 1 && selectable.length <= MAX_IMAGES && <button type="button" className="textlink" disabled={busy} onClick={() => { const all = selectable.every(x => x.selected); setQueue(q => q.map(x => x.status === 'ready' || x.status === 'failed' ? { ...x, selected: !all } : x)) }}>{selectable.every(x => x.selected) ? 'Clear selection' : 'Select all'}</button>}</div>}
          <div className="sheet">{queue.map(item => {
            const open = item.status === 'ready' || item.status === 'failed'
            return <div className={'shotcell is-' + item.status + (item.selected && open ? ' is-selected' : '')} key={item.id}>
              <label><span className="shotcell__img"><ImagePreview file={item.file} thumbnail />{open && <input type="checkbox" aria-label={`Select ${item.file.name}`} checked={item.selected} disabled={busy || (!item.selected && count >= MAX_IMAGES)} onChange={e => toggle(item.id, e.target.checked)} />}</span>
                <span className="shotcell__name" title={item.file.name}>{item.file.name}</span></label>
              {item.status !== 'ready' && <span className="shotcell__status" role="status">{STATUS[item.status]}</span>}
              {item.status === 'done' && <button className="btn" onClick={() => setActive(item)}>Review</button>}
              {item.status === 'failed' && <button className="btn" disabled={busy} onClick={() => process([item])}>Retry</button>}
            </div>
          })}</div>
        </div>
        <div className="window__foot">
          {error && <p className="error" role="alert">{error}</p>}
          <p className="privacy-line">We’ll send the selected images to OpenAI to extract their details. This app doesn’t store the originals. You choose what to save.</p>
          {drafts.length > 0 && <button className={'btn' + (busy || !count ? ' btn--primary' : '')} onClick={() => setActive(drafts[0])}>Review {plural(drafts.length, 'draft')}</button>}
          {!(drafts.length > 0 && !count) && (batch.length && !busy && !count && !drafts.length
            ? <button className="btn btn--primary" onClick={closeImport}>See my memories</button>
            : <button className={'btn' + (drafts.length && busy ? '' : ' btn--primary')} disabled={busy || !count} onClick={() => process(queue.filter(toProcess))}>{busy ? 'Reading screenshots…' : count ? `Process ${plural(count, 'screenshot')}` : 'Process screenshots'}</button>)}
        </div>
      </Window>)}
    {selected && <SavedCard key={selected.id} card={selected} error={error} onClose={() => { setSelectedId(null); setError('') }} onSave={updateCard} onDelete={removeCard} />}
  </div>
}
