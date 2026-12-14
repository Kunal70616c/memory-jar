import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

export default function App() {
  const [session, setSession] = useState(null)
  const [status, setStatus] = useState(null)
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

  // Once signed in, ask the database for the jar status (no note text, ever)
  useEffect(() => {
    if (!session) return
    supabase.rpc('jar_status').then(({ data, error }) => {
      if (error) console.error(error)
      else setStatus(data)
    })
  }, [session])

  const signInWithGoogle = () =>
    supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })

  const signOut = async () => {
    await supabase.auth.signOut()
    setStatus(null)
  }

  if (loading) return <p>Loading...</p>

  if (!session) {
    return (
      <main>
        <h1>Memory Jar</h1>
        <button onClick={signInWithGoogle}>Continue with Google</button>
      </main>
    )
  }

  return (
    <main>
      <h1>Memory Jar</h1>
      <p>Signed in as {session.user.email}</p>
      <pre>{JSON.stringify(status, null, 2)}</pre>
      <button onClick={signOut}>Sign out</button>
    </main>
  )
}
