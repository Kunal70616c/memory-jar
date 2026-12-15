import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import JarPage from './JarPage'
import Gist from './Gist'

export default function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  // Track the login session
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => subscription.unsubscribe()
  }, [])

  const signInWithGoogle = () =>
    supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })

  if (loading) {
    return (
      <main className="page">
        <p className="sub">Loading...</p>
      </main>
    )
  }

  if (!session) {
    return (
      <main className="page">
        <h1>Memory Jar</h1>
        <Gist />
        <button className="primary" onClick={signInWithGoogle}>
          Continue with Google
        </button>
      </main>
    )
  }

  return <JarPage key={session.user.id} />
}
