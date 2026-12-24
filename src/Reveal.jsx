const PAPERS = ['#f4b8b0', '#f8dd9a', '#bfe0b8', '#aed0ea', '#d9c2ee', '#f6c99c']

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

export default function Reveal({ notes, onSignOut }) {
  return (
    <main className="reveal">
      <h1>Your 2027</h1>

      {notes.length === 0 ? (
        <p className="sub">The jar was empty. There's always 2028.</p>
      ) : (
        <>
          <p className="sub">
            {notes.length} {notes.length === 1 ? 'memory' : 'memories'}, all yours again.
          </p>
          <ol className="notes">
            {notes.map((n, i) => (
              <li
                key={n.week}
                className="memory"
                style={{
                  '--tilt': `${i % 2 ? 1.2 : -1.4}deg`,
                  '--delay': `${Math.min(i, 12) * 0.12}s`,
                  '--tint': PAPERS[(n.week * 7) % PAPERS.length],
                }}
              >
                <span className="memory-week">Week {n.week}</span>
                <p>{n.content}</p>
                <time dateTime={n.created_at}>{formatDate(n.created_at)}</time>
              </li>
            ))}
          </ol>
        </>
      )}

      <button className="ghost" onClick={onSignOut}>
        Sign out
      </button>
    </main>
  )
}
