import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import Jar from './Jar'
import Gist from './Gist'
import Reveal from './Reveal'
import Countdown from './Countdown'
import { START_AT } from './config'

const MAX_LENGTH = 500
const BREAK_MS = 2800
const fetchStatus = () => supabase.rpc('jar_status')

export default function JarPage() {
  const [status, setStatus] = useState(null)
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [dropping, setDropping] = useState(false)
  const [error, setError] = useState('')
  const [phase, setPhase] = useState('sealed') // sealed | breaking | open
  const [notes, setNotes] = useState([])

  // Load the jar status (counts and flags only, never note text)
  useEffect(() => {
    fetchStatus().then(({ data, error }) => {
      if (error) setError('Could not load your jar. Try refreshing.')
      else setStatus(data)
    })
  }, [])

  // Ask the server again (used when the countdown reaches zero)
  const refreshStatus = () =>
    fetchStatus().then(({ data }) => {
      if (data) setStatus(data)
    })

  const submit = async (e) => {
    e.preventDefault()
    const content = text.trim()
    if (!content || saving) return
    setSaving(true)
    setError('')

    // No .select() here on purpose: the database does not let you read notes back
    const { error } = await supabase.from('notes').insert({ content })

    if (error) {
      setSaving(false)
      if (error.code === '23505') {
        setError('You already added a memory this week.')
        const { data } = await fetchStatus()
        if (data) setStatus(data)
      } else {
        setError(error.message)
      }
      return
    }

    setText('')
    setDropping(true)

    // Let the drop animation finish, then refresh the jar
    setTimeout(async () => {
      const { data } = await fetchStatus()
      if (data) setStatus(data)
      setDropping(false)
      setSaving(false)
    }, 1700)
  }

  // Only works once the reveal date has passed: the database refuses before that
  const breakJar = async () => {
    if (phase !== 'sealed') return
    setPhase('breaking')
    setError('')

    const [{ data, error }] = await Promise.all([
      supabase.from('notes').select('week, content, created_at').order('week'),
      new Promise((resolve) => setTimeout(resolve, BREAK_MS)),
    ])

    if (error) {
      setError('The jar would not open. Try again.')
      setPhase('sealed')
      return
    }
    setNotes(data)
    setPhase('open')
  }

  if (!status) {
    return (
      <main className="page">
        <p className="sub">{error || 'Loading...'}</p>
      </main>
    )
  }

  if (phase === 'open') {
    return <Reveal notes={notes} onSignOut={() => supabase.auth.signOut()} />
  }

  const {
    current_week: week,
    notes_count: count,
    wrote_this_week: wrote,
    revealed,
  } = status
  const inPlay = !revealed && week >= 1 && week <= 52

  let body
  if (revealed) {
    body =
      phase === 'breaking' ? (
        <p className="sub">Careful. Glass.</p>
      ) : (
        <>
          <p className="sub">
            It's the end of the year. Your jar is full of things you'd already forgotten.
          </p>
          <button className="primary" onClick={breakJar}>
            Break the jar
          </button>
        </>
      )
  } else if (week < 1) {
    body = (
      <>
        <Countdown
          label="The jar opens in"
          target={status.start_at ?? START_AT}
          onElapsed={refreshStatus}
        />
        <p className="sub">
          Friday, 1 January 2027. Come back then and add your first memory.
        </p>
      </>
    )
  } else if (week > 52) {
    body = <p className="sub">The year is over. The jar opens soon.</p>
  } else if (dropping) {
    body = <p className="sub">In it goes.</p>
  } else if (wrote) {
    body = (
      <p className="sub">
        This week's memory is sealed in the jar. Come back next week.
      </p>
    )
  } else {
    body = (
      <form className="note" onSubmit={submit}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MAX_LENGTH}
          placeholder="One happy thing from this week"
          rows={4}
          disabled={saving}
          autoFocus
        />
        <div className="row">
          <span>
            {text.length} / {MAX_LENGTH}
          </span>
          <button className="primary" disabled={saving || !text.trim()}>
            Drop it in the jar
          </button>
        </div>
        <p className="sub">
          Once it's in, you can't read or change it until the jar breaks. No take-backs.
        </p>
      </form>
    )
  }

  return (
    <main className="page">
      <h1>Memory Jar</h1>
      {inPlay && (
        <span className="week">
          Week {week} of 52 · {count} in the jar
        </span>
      )}
      <Jar count={count} dropping={dropping} breaking={phase === 'breaking'} />
      {body}
      <Gist />
      {error && <p className="error">{error}</p>}
      <button className="ghost" onClick={() => supabase.auth.signOut()}>
        Sign out
      </button>
    </main>
  )
}
