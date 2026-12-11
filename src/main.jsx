import '@fontsource-variable/instrument-sans'
import './base.css'
import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createClient } from '@supabase/supabase-js'
import Welcome from './Welcome'
import Dashboard from './Dashboard'

// The defaults are the public browser credentials for this deployment.
const db = createClient(
  import.meta.env.VITE_SUPABASE_URL || 'https://ennauijyggehetpkyarc.supabase.co',
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_X0kOdvadehzjW1jDGbmIZQ_WyA3IQ93',
)

function App() {
  const [session, setSession] = useState(undefined)
  const [authError, setAuthError] = useState('')
  const [initialMode] = useState(() => location.pathname === '/memories' ? 'signin' : null)
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      const route = next ? '/memories' : '/'
      if (location.pathname !== route) history.replaceState(null, '', route)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  async function onAuth(mode, email, password) {
    setAuthError('')
    const auth = mode === 'signup' ? await db.auth.signUp({email, password}) : await db.auth.signInWithPassword({email, password})
    if (auth.error) throw auth.error
    return auth.data.session ? null : 'Check your email to confirm your account, then sign in.'
  }
  async function signOut() {
    const {error} = await db.auth.signOut({scope:'local'})
    if (error) setAuthError('Could not sign out. Please try again.')
  }
  if (session === undefined) return <div className="app-boot" role="status">Opening FromRoll…</div>
  return <>{authError && <div className="app-error" role="alert">{authError}</div>}
    {session ? <Dashboard key={session.user.id} db={db} user={session.user} onSignOut={signOut}/> : <Welcome initialMode={initialMode} onAuth={onAuth}/>}
  </>
}
createRoot(document.getElementById('root')).render(<App/>)
