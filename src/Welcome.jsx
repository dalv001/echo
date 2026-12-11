import React, { useEffect, useRef, useState } from 'react';
import './welcome.css';

const examples = [
  {
    id: 'flight', name: 'Flight', category: 'Trip', title: 'Houston → Monterrey',
    summary: 'Viva flies nonstop from Houston to Monterrey.',
    details: [{ key: 'departure', label: 'Departure', value: 'Thu Aug 13 · 11:10 PM' }, { key: 'total', label: 'Total', value: '$808.24' }],
    filename: 'flight-confirmation.png',
  },
  {
    id: 'tickets', name: 'Tickets', category: 'Event', title: 'FIFA tickets at Dallas Stadium',
    summary: 'Two tickets to the match in Dallas.',
    details: [{ key: 'date', label: 'Match day', value: 'Tue Jul 14' }, { key: 'total', label: '2 tickets', value: '$5,410 total' }],
    filename: 'match-tickets.png',
  },
  {
    id: 'invite', name: 'Invite', category: 'Reminder', title: 'Supabase Builder Day',
    summary: 'An evening building in Austin.',
    details: [{ key: 'date', label: 'When', value: 'Dec 10 · 5:30–8:30 PM' }, { key: 'place', label: 'Venue', value: 'Antler' }],
    filename: 'builder-day-invite.png',
  },
];

function SymbolIcon({ name, size = 16 }) {
  const paths = {
    arrow: <><path d="M4 12h15m-6-6 6 6-6 6" /></>,
    file: <><path d="M6 3h8l4 4v14H6zM14 3v5h4" /></>,
    flight: <path d="m2 13 8 1 8-8c1.8-1.8 3.5-.1 1.8 1.8l-6.7 8 1.1 5-2 1-3.4-6-5.8-1zM11 12 5 7l2-1 7.2 3.2" />,
    tickets: <><path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM15 7v2m0 2v2m0 2v2" /></>,
    invite: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v5m10-5v5M3 10h18m-13 5h3" /></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    check: <path d="m4 12 5 5L20 6" />,
    back: <path d="M20 12H5m6-6-6 6 6 6" />,
    stack: <><rect x="7" y="4" width="13" height="13" rx="2"/><path d="M4 8v12h12"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function SourceTicket({ example }) {
  if (example.id === 'flight') return (
    <div className="fr-source fr-boarding" aria-label="Example flight confirmation. Viva, Houston to Monterrey, August 13, 11:10 PM, nonstop, $808.24.">
      <div className="fr-ticket-head"><strong>Viva</strong><span>FLIGHT CONFIRMATION</span></div>
      <div className="fr-boarding-route">
        <div><b>HOU</b><small>Houston</small></div>
        <i className="fr-airline"><span>✈︎</span></i>
        <div><b>MTY</b><small>Monterrey</small></div>
      </div>
      <div className="fr-ticket-foot"><span>THU AUG 13</span><span>11:10 PM</span><span>NONSTOP</span><span>$808.24</span></div>
    </div>
  );
  if (example.id === 'tickets') return (
    <div className="fr-source fr-match" aria-label="Example ticket confirmation. Two FIFA tickets at Dallas Stadium, July 14, $5,410.">
      <div className="fr-ticket-head"><strong>FIFA</strong><span>MATCH TICKETS</span></div>
      <div className="fr-match-body"><span>Dallas<br />Stadium</span><i aria-hidden="true" /></div>
      <div className="fr-ticket-foot"><span>TUE JUL 14</span><span>2 TICKETS</span><span>$5,410.00</span></div>
    </div>
  );
  return (
    <div className="fr-source fr-builder" aria-label="Example event invitation. Supabase Builder Day, December 10 at Antler in Austin, 5:30 to 8:30 PM.">
      <div className="fr-ticket-head"><strong>Supabase</strong><span>EVENT INVITE</span></div>
      <div className="fr-builder-body"><span>Builder<br />Day</span><i aria-hidden="true">↗</i></div>
      <div className="fr-ticket-foot"><span>THU DEC 10</span><span>5:30–8:30 PM</span><span>ANTLER, AUSTIN</span></div>
    </div>
  );
}

function ExampleTray() {
  const [selected, setSelected] = useState(0);
  const tabs = useRef([]);
  const card = examples[selected];
  function navigate(e, index) {
    const keys = { ArrowRight: (index + 1) % 3, ArrowLeft: (index + 2) % 3, Home: 0, End: 2 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const next = keys[e.key];
    setSelected(next);
    tabs.current[next]?.focus();
  }
  return <div className="fr-stage">
    <div className="fr-stage-toolbar">
      <span className="fr-stage-label"><i aria-hidden="true" />Examples</span>
      <div role="tablist" aria-label="Example screenshots" className="fr-tabs">
        {examples.map((ex, i) => <button type="button" key={ex.id} role="tab" id={'tab-' + ex.id} aria-controls="fr-example-panel" aria-selected={selected === i} tabIndex={selected === i ? 0 : -1} onKeyDown={e => navigate(e, i)} ref={el => { tabs.current[i] = el; }} onClick={() => setSelected(i)}>{ex.name}</button>)}
      </div>
    </div>
    <div role="tabpanel" aria-labelledby={'tab-' + card.id} id="fr-example-panel" className="fr-tray" tabIndex="0">
      <div className="fr-tray-inner" key={card.id}>
        <div className="fr-file"><SymbolIcon name="file" size={15}/>{card.filename}</div>
        <SourceTicket example={card}/>
        <div className="fr-memory">
          <div className="fr-memory-top"><span className="fr-category"><SymbolIcon name={card.id} size={14}/>{card.category}</span><span className="fr-reviewed"><SymbolIcon name="check" size={12}/>Saved card</span></div>
          <h2>{card.title}</h2>
          <dl>{card.details.map(d => <div key={d.key}><dt>{d.label}</dt><dd>{d.value}</dd></div>)}</dl>
        </div>
      </div>
    </div>
  </div>;
}

function AuthForm({ mode, changeMode, onAuth }) {
  const signup = mode === 'signup';
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus(); }, [mode]);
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
  return <div className="fr-auth">
    <button type="button" className="fr-back" onClick={() => changeMode(null)}><SymbolIcon name="back" size={15}/>Back to examples</button>
    <h1 ref={heading} tabIndex="-1">{signup ? 'Create your account.' : 'Welcome back.'}</h1>
    <form onSubmit={submit}>
      <label>Email<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></label>
      <label>Password<input name="password" type="password" minLength={signup ? 8 : 1} autoComplete={signup ? 'new-password' : 'current-password'} required placeholder={signup ? 'At least 8 characters' : 'Enter your password'} /></label>
      {signup && <small>Email is unverified for this demo. Keep your password safe; password recovery is unavailable.</small>}
      {error && <p className="fr-form-error" role="alert">{error}</p>}
      {notice && <p className="fr-form-notice" role="status">{notice}</p>}
      <button disabled={busy} className="fr-primary" type="submit">{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}<SymbolIcon name="arrow" size={18}/></button>
    </form>
    <p className="fr-mode-switch">{signup ? 'Already have an account?' : 'New to FromRoll?'} <button type="button" onClick={() => changeMode(signup ? 'signin' : 'signup')}>{signup ? 'Sign in' : 'Create account'}</button></p>
  </div>;
}

export default function Welcome({ onAuth, initialMode }) {
  const [mode, setMode] = useState(() => ['signin','signup'].includes(initialMode) ? initialMode : null);
  return <div className="fr-welcome">
    <a className="fr-skip" href="#fr-content">Skip to content</a>
    <header className="fr-header"><div className="fr-wrap fr-nav">
      <a className="fr-brand" href="/" aria-label="FromRoll home" onClick={e => {e.preventDefault(); setMode(null);}}><img src="/brand/mark.svg" alt="" width="34" height="34" />FromRoll</a>
      <button className="fr-signin" type="button" onClick={() => setMode('signin')}>Sign in<SymbolIcon name="arrow" size={16}/></button>
    </div></header>
    <main id="fr-content"><section className="fr-hero" aria-label="FromRoll screenshot organizer" data-enter="">
      <div className="fr-wrap fr-hero-grid">
        <div className="fr-copy">
        {mode ? <AuthForm key={mode} mode={mode} changeMode={setMode} onAuth={onAuth}/> : <>
          <h1>Find that<br/><em>screenshot</em><br/>again.</h1>
          <p className="fr-intro">Turn flight confirmations, tickets, and invites into searchable cards.</p>
          <button type="button" className="fr-primary" onClick={() => setMode('signup')}>Create account<SymbolIcon name="arrow" size={19}/></button>
          <p className="fr-private"><SymbolIcon name="lock" size={14}/>Your account. Your private cards.</p>
        </>}
        </div>
        <ExampleTray/>
      </div>
    </section></main>
    <footer className="fr-wrap fr-footer"><span>FromRoll</span><span>Screenshots into memories</span></footer>
  </div>;
}
