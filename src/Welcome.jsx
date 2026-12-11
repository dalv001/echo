import React, { memo, useEffect, useRef, useState } from 'react';
import MemoryCard from './MemoryCard';
import './welcome.css';

const examples = [
  {
    id: 'flight', filename: 'flight.png', category: 'trip', title: 'Houston → Monterrey',
    summary: 'Viva flies nonstop from Houston to Monterrey.',
    details: [{ label: 'Departure', value: 'Thu Aug 13 · 11:10 PM' }, { label: 'Stops', value: 'Nonstop' }, { label: 'Total', value: '$808.24' }],
    alt: 'Example flight confirmation: Viva, Houston to Monterrey, Thursday August 13, 11:10 PM, $808.24.',
  },
  {
    id: 'tickets', filename: 'tickets.png', category: 'event_expense', title: 'FIFA tickets at Dallas Stadium',
    summary: 'Two tickets cost $5,410 in total.',
    details: [{ label: 'Match day', value: 'Tue Jul 14' }, { label: 'Quantity', value: '2 tickets' }, { label: 'Total', value: '$5,410' }],
    alt: 'Example ticket confirmation: two FIFA tickets at Dallas Stadium, Tuesday July 14, $5,410.',
  },
  {
    id: 'invite', filename: 'invite.png', category: 'reminder', title: 'Supabase Builder Day',
    summary: 'The Austin event takes place at Antler.',
    details: [{ label: 'Date', value: 'Thu Dec 10' }, { label: 'Time', value: '5:30–8:30 PM' }, { label: 'Venue', value: 'Antler' }],
    alt: 'Example invite: Supabase Builder Day at Antler in Austin, Thursday December 10, 5:30 to 8:30 PM.',
  },
];

// Redacted example screenshots. Sizes are in container units, so one drawing serves the file and the window.
function Shot({ id }) {
  return <span className={'shot shot--' + id} aria-hidden="true"><span className="shot__in">
    <span className="shot__status"><b>9:41</b><i /></span>
    {id === 'flight' && <>
      <span className="shot__brand">Viva</span>
      <span className="shot__paper">
        <span className="shot__route"><b>HOU</b><em /><b>MTY</b></span>
        <span className="shot__pair"><span>Thu Aug 13</span><span>11:10 PM</span></span>
        <span className="shot__redact" /><span className="shot__redact shot__redact--s" />
        <span className="shot__total"><span>Total</span><b>$808.24</b></span>
      </span></>}
    {id === 'tickets' && <>
      <span className="shot__brand">FIFA</span>
      <span className="shot__pitch"><i /></span>
      <span className="shot__big">Dallas<br />Stadium</span>
      <span className="shot__pair"><span>Tue Jul 14</span><span>2 tickets</span></span>
      <span className="shot__total"><span>Total</span><b>$5,410</b></span></>}
    {id === 'invite' && <>
      <span className="shot__brand">supabase</span>
      <span className="shot__big shot__big--xl">Builder<br />Day</span>
      <span className="shot__lines"><span>Thu Dec 10</span><span>5:30–8:30 PM</span><span>Antler, Austin</span></span></>}
  </span></span>;
}

function Folder({ className = '' }) {
  return <svg className={'folder ' + className} viewBox="0 0 96 76" aria-hidden="true">
    <path d="M4 12a7 7 0 0 1 7-7h22c3 0 4 1 6 3l4 4h42a7 7 0 0 1 7 7v45H4z" fill="#3f6fd8" />
    <rect x="14" y="13" width="66" height="40" rx="3" fill="#fff" /><rect x="19" y="18" width="34" height="4" rx="2" fill="#cfd6e2" />
    <path d="M2 27a6 6 0 0 1 6-6h80a6 6 0 0 1 6 6l-2 39a7 7 0 0 1-7 7H11a7 7 0 0 1-7-7z" fill="#78a9f7" /><path d="M3 27a5 5 0 0 1 5-5h80a5 5 0 0 1 5 5" fill="none" stroke="#b6d1ff" strokeWidth="1.5" />
  </svg>;
}

function Dots() { return <span className="win__dots" aria-hidden="true"><i /><i /><i /></span>; }

// A file on the desktop: click to open it, or drag it onto the FromRoll window.
function DesktopFile({ example, selected, onOpen, onHover, dropRef }) {
  const start = useRef(null), moved = useRef(false);
  const [pos, setPos] = useState(null);
  function over(e) {
    const r = dropRef.current?.getBoundingClientRect();
    return !!r && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
  }
  function down(e) {
    if (e.button !== 0 || e.pointerType === 'touch') return;
    start.current = [e.clientX, e.clientY]; moved.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (!start.current) return;
    const x = e.clientX - start.current[0], y = e.clientY - start.current[1];
    if (!moved.current && Math.hypot(x, y) < 6) return;
    moved.current = true; setPos([x, y]); onHover(over(e));
  }
  function end(e) {
    if (!start.current) return;
    start.current = null; setPos(null); onHover(false);
    if (moved.current && e.type === 'pointerup' && over(e)) onOpen();
  }
  return <button type="button" className={'file file--' + example.id + (pos ? ' is-dragging' : '')} aria-pressed={selected}
    aria-label={'Open example ' + example.filename}
    style={pos ? { transform: `translate(${pos[0]}px,${pos[1]}px)` } : undefined}
    onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
    onClick={() => { if (moved.current) { moved.current = false; return; } onOpen(); }}>
    <Shot id={example.id} /><span className="file__name">{example.filename}</span>
  </button>;
}

function AuthForm({ mode, changeMode, onAuth }) {
  const signup = mode === 'signup';
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus(); scrollTo(0, 0); }, [mode]);
  async function submit(ev) {
    ev.preventDefault();
    if (busy) return;
    const data = new FormData(ev.currentTarget);
    setBusy(true); setNotice(''); setError('');
    try {
      const message = await onAuth(mode, String(data.get('email')).trim(), String(data.get('password')));
      if (message) setNotice(message);
    } catch (e) { setError(e?.message || 'Could not sign in. Please try again.'); }
    finally { setBusy(false); }
  }
  return <div className="win auth">
    <div className="win__bar"><Dots /><span>FromRoll</span><span /></div>
    <div className="win__body auth__body">
      <h1 ref={heading} tabIndex="-1">{signup ? 'Create your account' : 'Sign in to FromRoll'}</h1>
      <form onSubmit={submit}>
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <label>Password<input name="password" type="password" minLength={signup ? 8 : 1} autoComplete={signup ? 'new-password' : 'current-password'} aria-describedby={signup ? 'pw-hint' : undefined} required /></label>
        {signup && <p className="auth__hint" id="pw-hint">At least 8 characters. Your email stays unverified in this demo, and a lost password can’t be recovered.</p>}
        {error && <p className="auth__error" role="alert">{error}</p>}
        {notice && <p className="auth__notice" role="status">{notice}</p>}
        <button disabled={busy} className="btn btn--primary" type="submit">{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}</button>
      </form>
      <div className="auth__foot">
        <button type="button" className="textlink" onClick={() => changeMode(null)}>Back to examples</button>
        <button type="button" className="textlink" onClick={() => changeMode(signup ? 'signin' : 'signup')}>{signup ? 'Sign in instead' : 'Create account'}</button>
      </div>
    </div>
  </div>;
}

function SearchDemo() {
  const [query, setQuery] = useState('Antler');
  const q = query.trim().toLowerCase();
  const hit = c => [c.title, c.summary, ...c.details.flatMap(d => [d.label, d.value])].join(' ').toLowerCase().includes(q);
  const found = examples.filter(hit);
  return <div className="win finder">
    <div className="win__bar"><Dots /><span>My memories</span><span>Examples</span></div>
    <div className="win__body finder__body">
      <label className="searchfield"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4.5 4.5" /></svg>
        <span className="sr">Search the example cards</span><input type="search" value={query} placeholder="Search" onChange={e => setQuery(e.target.value)} /></label>
      <div className="finder__tries">{['Antler', 'Monterrey', '$5,410'].map(t => <button type="button" key={t} aria-pressed={q === t.toLowerCase()} onClick={() => setQuery(q === t.toLowerCase() ? '' : t)}>{t}</button>)}
        <span role="status">{found.length} of {examples.length} cards</span></div>
      <div className="finder__cards">{examples.map(c => <div key={c.id} className={'finder__card' + (q && hit(c) ? ' is-hit' : hit(c) ? '' : ' is-miss')} aria-hidden={!hit(c)}><MemoryCard card={c} titleAs="h3" showSummary={false} /></div>)}</div>
    </div>
  </div>;
}

// Static on purpose: the highlight script wraps these words, so React must not re-render them.
const Privacy = memo(function Privacy() {
  useEffect(() => {
    if (document.querySelector('script[data-moments]')) return;
    const script = Object.assign(document.createElement('script'), { type: 'module', src: '/assets/moments/moments.js' });
    script.dataset.moments = '';
    document.head.append(script);
  }, []);
  return <section className="privacy" id="privacy" data-moment="word-highlight" aria-labelledby="privacy-h">
    <div className="wrap">
      <h2 id="privacy-h">Your screenshots, your account</h2>
      <div className="win note"><div className="win__bar"><Dots /><span>Notes</span><span /></div>
        <div className="win__body"><p className="mo-wh__text">Pick the screenshots you want read. FromRoll sends those images to OpenAI, keeps no originals, and saves <strong>only the cards you approve.</strong></p></div>
      </div>
    </div>
  </section>;
});

export default function Welcome({ onAuth, initialMode }) {
  const [mode, setMode] = useState(() => ['signin', 'signup'].includes(initialMode) ? initialMode : null);
  const [selected, setSelected] = useState(0);
  const [hot, setHot] = useState(false);
  const drop = useRef(null);
  const card = examples[selected];
  return <div className="desktop welcome">
    <header className="menubar nav"><div className="menubar__in">
      <a className="skip" href="#content">Skip to content</a>
      <a className="brand" href="/" onClick={e => { e.preventDefault(); setMode(null); scrollTo(0, 0); }}><img src="/brand/mark.svg" alt="" width="26" height="26" />FromRoll</a>
      <a className="menubar__item menubar__item--wide" href="#search">Search</a>
      <a className="menubar__item menubar__item--wide" href="#privacy">Privacy</a>
      <button className="menubar__item menubar__item--strong" type="button" onClick={() => setMode('signin')}>Sign in</button>
    </div></header>
    <main id="content">
      <section className="hero" data-enter="" aria-label="FromRoll"><div className="wrap hero__in">
        {mode ? <AuthForm key={mode} mode={mode} changeMode={setMode} onAuth={onAuth} /> : <>
          <div className="hero__copy">
            <h1>Find that screenshot again.</h1>
            <p>Turn flight confirmations, tickets, and invites into searchable cards.</p>
            <button type="button" className="btn btn--primary" onClick={() => setMode('signup')}>Create account</button>
          </div>
          <div className="files" role="group" aria-label="Examples">
            {examples.map((ex, i) => <DesktopFile key={ex.id} example={ex} selected={i === selected} dropRef={drop} onHover={setHot} onOpen={() => setSelected(i)} />)}
          </div>
          <div className={'win preview' + (hot ? ' is-hot' : '')} ref={drop}>
            <div className="win__bar"><Dots /><span>{card.filename}</span><span>Examples</span></div>
            <div className="win__body preview__body">
              <div className="preview__source" role="img" aria-label={card.alt}><Shot id={card.id} /></div>
              <div className="preview__card" key={card.id} aria-live="polite"><MemoryCard card={card} big /></div>
              {hot && <span className="preview__drop">Drop to open</span>}
            </div>
          </div>
          <span className="deskicon" aria-hidden="true"><Folder /><span className="file__name">Screenshots</span></span>
          <div className="win sticky" aria-hidden="true"><div className="win__bar"><Dots /><span>Notes</span><span /></div>
            <div className="win__body"><b>{card.title}</b>{card.details.map(d => <span key={d.label}>{d.label}: {d.value}</span>)}</div></div>
        </>}
      </div></section>
      <section className="search" id="search" aria-labelledby="search-h"><div className="wrap">
        <h2 id="search-h">Search for the detail you remember</h2>
        <SearchDemo />
      </div></section>
      <Privacy />
    </main>
    <footer className="foot"><div className="wrap"><Folder className="foot__folder" /><h2>Bring your screenshots</h2>
      <button type="button" className="btn btn--primary" onClick={() => setMode('signup')}>Create account</button>
      <p>FromRoll, 2026</p></div></footer>
  </div>;
}
