import { useState, useEffect } from 'react'

const API = 'http://localhost:8000'

interface Entry {
  username: string
  score: number
}

export default function Leaderboard() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  function load() {
    setLoading(true)
    setError(null)
    fetch(`${API}/bracket/leaderboard`)
      .then(r => {
        if (!r.ok) throw new Error(`Server error ${r.status}`)
        return r.json()
      })
      .then(data => { setEntries(data); setLoading(false) })
      .catch(() => { setError('Could not load leaderboard. Make sure the backend is running.'); setLoading(false) })
  }

  useEffect(load, [])

  return (
    <div style={s.wrapper}>
      <div style={s.header}>
        <h2 style={s.title}>Leaderboard</h2>
        <button style={s.refresh} onClick={load}>Refresh</button>
      </div>

      {loading ? (
        <p style={s.empty}>Loading...</p>
      ) : error ? (
        <p style={{ ...s.empty, color: '#c0392b' }}>{error}</p>
      ) : entries.length === 0 ? (
        <p style={s.empty}>No predictions submitted yet.</p>
      ) : (
        <table style={s.table}>
          <thead>
            <tr>
              <th style={{ ...s.th, width: 60 }}>Rank</th>
              <th style={s.th}>Username</th>
              <th style={{ ...s.th, textAlign: 'right' }}>Score</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e, i) => (
              <tr key={e.username} style={{ background: i % 2 === 0 ? '#fff' : '#f9f9f9' }}>
                <td style={{ ...s.td, color: i < 3 ? MEDAL[i] : '#999', fontWeight: 'bold' }}>
                  {RANK_LABEL[i] ?? `#${i + 1}`}
                </td>
                <td style={s.td}>{e.username}</td>
                <td style={{ ...s.td, textAlign: 'right', fontWeight: 'bold', color: '#1a6b2a' }}>
                  {e.score}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

const MEDAL = ['#f39c12', '#7f8c8d', '#cd7f32']
const RANK_LABEL = ['#1', '#2', '#3']

const s: Record<string, React.CSSProperties> = {
  wrapper: { maxWidth: 640, margin: '40px auto', padding: '0 16px' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 28, fontWeight: 'bold', margin: 0 },
  refresh: {
    padding: '6px 16px', fontSize: 13, border: '1px solid #ccc',
    borderRadius: 6, cursor: 'pointer', background: '#fff',
  },
  empty: { textAlign: 'center', color: '#888', marginTop: 48 },
  table: {
    width: '100%', borderCollapse: 'collapse',
    borderRadius: 8, overflow: 'hidden',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
  },
  th: {
    padding: '12px 16px', textAlign: 'left',
    background: '#1a6b2a', color: '#fff', fontSize: 14,
  },
  td: { padding: '10px 16px', fontSize: 14, borderBottom: '1px solid #eee' },
}
