import { useState, useEffect } from 'react'
import GroupPicker from './GroupPicker'
import KnockoutPicker from './KnockoutPicker'
import BracketView from './BracketView'
import type { Team } from './types'

const API = 'http://localhost:8000'

type Step = 'username' | 'groups' | 'knockout' | 'done' | 'view'

function BracketPage() {
  const [username, setUsername] = useState('')
  const [userId, setUserId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState<Step>('username')
  const [teams, setTeams] = useState<Team[]>([])
  const [groupPicks, setGroupPicks] = useState<Record<string, number[]>>({})

  useEffect(() => {
    fetch(`${API}/teams/`)
      .then(r => r.json())
      .then(setTeams)
  }, [])

  async function handleStart() {
    if (!username.trim()) return
    setLoading(true)
    setError(null)
    const trimmed = username.trim()

    try {
      // Check if the user already exists
      const getRes = await fetch(`${API}/bracket/users/${encodeURIComponent(trimmed)}`)
      if (getRes.ok) {
        const user = await getRes.json()
        setUserId(user.id)
        setStep('view')
        setLoading(false)
        return
      }

      // Not found — create a new account
      const createRes = await fetch(`${API}/bracket/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmed }),
      })

      if (!createRes.ok) {
        setError('Something went wrong. Please try again.')
        setLoading(false)
        return
      }

      const user = await createRes.json()
      setUserId(user.id)
      setStep('groups')
    } catch {
      setError('Something went wrong. Please try again.')
    }

    setLoading(false)
  }

  if (step === 'view' && userId !== null) {
    return <BracketView userId={userId} username={username.trim()} teams={teams} />
  }

  if (step === 'groups' && userId !== null) {
    return <GroupPicker userId={userId} teams={teams} onComplete={(picks) => { setGroupPicks(picks); setStep('knockout') }} />
  }

  if (step === 'knockout' && userId !== null) {
    return <KnockoutPicker userId={userId} teams={teams} groupPicks={groupPicks} onComplete={() => setStep('done')} />
  }

  if (step === 'done') {
    return (
      <div style={styles.wrapper}>
        <h2 style={styles.title}>Bracket submitted!</h2>
        <p style={styles.sub}>Your picks are saved. Check back as the tournament progresses to see your score.</p>
      </div>
    )
  }

  return (
    <div style={styles.wrapper}>
      <h2 style={styles.title}>Pick Your Bracket</h2>
      <p style={styles.sub}>
        New here? Enter a username to create your bracket.<br />
        Already submitted? Enter your username to check your score.
      </p>
      <div style={styles.form}>
        <input
          style={styles.input}
          type="text"
          placeholder="Enter username"
          value={username}
          onChange={e => setUsername(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleStart()}
        />
        <button style={styles.button} onClick={handleStart} disabled={loading || !username.trim()}>
          {loading ? 'Loading...' : 'Continue'}
        </button>
      </div>
      {error && <p style={styles.error}>{error}</p>}
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    textAlign: 'center',
    marginTop: 80,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  sub: {
    fontSize: 16,
    color: '#888',
    marginBottom: 24,
  },
  form: {
    display: 'flex',
    justifyContent: 'center',
    gap: 12,
  },
  input: {
    padding: '10px 16px',
    fontSize: 15,
    border: '2px solid #ccc',
    borderRadius: 8,
    width: 240,
    outline: 'none',
  },
  button: {
    padding: '10px 24px',
    fontSize: 15,
    fontWeight: 'bold',
    background: '#1a6b2a',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
  },
  error: {
    color: '#c0392b',
    marginTop: 16,
    fontSize: 14,
  },
}

export default BracketPage
