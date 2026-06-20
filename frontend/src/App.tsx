import { useState, useEffect } from 'react'
import { Routes, Route, Link, useLocation } from 'react-router-dom'
import GroupCard from './GroupCard'
import TournamentBracket from './TournamentBracket'
import BracketPage from './BracketPage'
import Leaderboard from './Leaderboard'
import AdminPage from './AdminPage'
import type { GroupStanding, Team, KnockoutMatch } from './types'

const API = 'http://localhost:8000'

function Nav() {
  const location = useLocation()
  return (
    <nav style={navStyles.bar}>
      <span style={navStyles.brand}>⚽ FIFA 2026 Predictor</span>
      <div style={navStyles.links}>
        <Link to="/" style={{ ...navStyles.link, ...(location.pathname === '/' ? navStyles.active : {}) }}>Simulator</Link>
        <Link to="/bracket" style={{ ...navStyles.link, ...(location.pathname === '/bracket' ? navStyles.active : {}) }}>Pick Bracket</Link>
        <Link to="/leaderboard" style={{ ...navStyles.link, ...(location.pathname === '/leaderboard' ? navStyles.active : {}) }}>Leaderboard</Link>
        <Link to="/admin" style={{ ...navStyles.link, ...(location.pathname === '/admin' ? navStyles.active : {}) }}>Admin</Link>
      </div>
    </nav>
  )
}

const navStyles: Record<string, React.CSSProperties> = {
  bar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 24px',
    background: '#1a6b2a',
    color: '#fff',
    marginBottom: 24,
    borderRadius: 8,
  },
  brand: {
    fontWeight: 'bold',
    fontSize: 18,
  },
  links: {
    display: 'flex',
    gap: 24,
  },
  link: {
    color: '#fff',
    textDecoration: 'none',
    fontSize: 15,
    fontWeight: 'bold',
    opacity: 0.75,
  },
  active: {
    opacity: 1,
    borderBottom: '2px solid #fff',
    paddingBottom: 2,
  },
}

function App() {
  const [teams, setTeams] = useState<Team[]>([])
  const [standings, setStandings] = useState<GroupStanding[] | null>(null)
  const [champion, setChampion] = useState<string | null>(null)
  const [runId, setRunId] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)

  const [r32, setR32] = useState<KnockoutMatch[] | null>(null)
  const [r16, setR16] = useState<KnockoutMatch[] | null>(null)
  const [qf, setQF] = useState<KnockoutMatch[] | null>(null)
  const [sf, setSF] = useState<KnockoutMatch[] | null>(null)
  const [finalMatches, setFinal] = useState<KnockoutMatch[] | null>(null)
  const [loadingRound, setLoadingRound] = useState<string | null>(null)

  useEffect(() => {
    fetch(`${API}/teams/`)
      .then(r => r.json())
      .then(setTeams)
  }, [])

  async function simulate() {
    setLoading(true)
    setStandings(null)
    setChampion(null)
    setRunId(null)
    setR32(null)
    setR16(null)
    setQF(null)
    setSF(null)
    setFinal(null)

    const runRes = await fetch(`${API}/predictions/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })
    const run = await runRes.json()

    const [standingsRes, championRes, r32Res] = await Promise.all([
      fetch(`${API}/predictions/runs/${run.id}/groups`),
      fetch(`${API}/teams/${run.champion_id}`),
      fetch(`${API}/predictions/runs/${run.id}/round-of-32`),
    ])

    setRunId(run.id)
    setStandings(await standingsRes.json())
    setR32(await r32Res.json())
    const championTeam = await championRes.json()
    setChampion(championTeam.name)
    setLoading(false)
  }

  async function revealRound(round: 'r16' | 'qf' | 'sf' | 'final') {
    if (!runId) return
    setLoadingRound(round)

    const urls: Record<string, string> = {
      r16: `${API}/predictions/runs/${runId}/round-of-16`,
      qf: `${API}/predictions/runs/${runId}/quarterfinals`,
      sf: `${API}/predictions/runs/${runId}/semifinals`,
      final: `${API}/predictions/runs/${runId}/final`,
    }

    const res = await fetch(urls[round])
    const data = await res.json()

    if (round === 'r16') setR16(data)
    else if (round === 'qf') setQF(data)
    else if (round === 'sf') setSF(data)
    else if (round === 'final') setFinal(data)

    setLoadingRound(null)
  }

  const preSimGroups = buildPreSimGroups(teams)

  return (
    <div style={styles.page}>
      <Nav />
      <Routes>
        <Route path="/" element={
          <>
            <div style={styles.grid}>
              {standings
                ? standings.map(g => <GroupCard key={g.group} group={g} />)
                : preSimGroups.map(g => <GroupCard key={g.group} group={g} />)
              }
            </div>

            <div style={styles.footer}>
              <button style={styles.button} onClick={simulate} disabled={loading}>
                {loading ? 'Simulating...' : 'Simulate Group Stage'}
              </button>
              {finalMatches && champion && (
                <p style={styles.champion}>🏆 Champion: {champion}</p>
              )}
            </div>

            {r32 && runId && (
              <TournamentBracket
                runId={runId}
                r32={r32}
                r16={r16}
                qf={qf}
                sf={sf}
                final={finalMatches}
                onReveal={revealRound}
                loadingRound={loadingRound}
              />
            )}
          </>
        } />
        <Route path="/bracket" element={<BracketPage />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </div>
  )
}

function buildPreSimGroups(teams: Team[]): GroupStanding[] {
  const groupMap: Record<string, GroupStanding> = {}
  const groupLetters = 'ABCDEFGHIJKL'

  for (const team of teams) {
    const letter = groupLetters[team.group_id - 1]
    if (!groupMap[letter]) {
      groupMap[letter] = { group: letter, teams: [] }
    }
    groupMap[letter].teams.push({
      team_id: team.id,
      name: team.name,
      points: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      gd: 0,
      gf: 0,
    })
  }

  return Object.values(groupMap).sort((a, b) => a.group.localeCompare(b.group))
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    fontFamily: 'sans-serif',
    maxWidth: 1400,
    margin: '0 auto',
    padding: '16px',
    background: '#f5f5f5',
    minHeight: '100vh',
  },
  header: {
    textAlign: 'center',
    marginBottom: 24,
  },
  heading: {
    fontSize: 28,
    fontWeight: 'bold',
    margin: 0,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 16,
  },
  footer: {
    textAlign: 'center',
    marginTop: 32,
  },
  button: {
    padding: '12px 32px',
    fontSize: 16,
    fontWeight: 'bold',
    background: '#1a6b2a',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
  },
  champion: {
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 16,
    color: '#1a6b2a',
  },
}

export default App
