import { useState, useEffect, useMemo } from 'react'
import type { Team } from './types'

const API = 'http://localhost:8000'

interface GroupPick { group_name: string; position: number; team_id: number }
interface KnockoutPick { stage: string; match_index: number; team_id: number }
interface LeaderboardEntry { username: string; score: number }

interface Props {
  userId: number
  username: string
  teams: Team[]
}

const STAGE_ORDER = ['round_of_32', 'round_of_16', 'quarterfinals', 'semifinals', 'final']
const STAGE_LABELS: Record<string, string> = {
  round_of_32: 'Round of 32',
  round_of_16: 'Round of 16',
  quarterfinals: 'Quarterfinals',
  semifinals: 'Semifinals',
  final: 'Final',
}
const STAGE_POINTS: Record<string, number> = {
  round_of_32: 5, round_of_16: 10, quarterfinals: 20, semifinals: 40, final: 80,
}
const POS_COLORS = ['', '#f39c12', '#7f8c8d', '#cd7f32']
const POS_LABELS = ['', '1st', '2nd', '3rd']

export default function BracketView({ userId, username, teams }: Props) {
  const [groupPicks, setGroupPicks] = useState<GroupPick[]>([])
  const [knockoutPicks, setKnockoutPicks] = useState<KnockoutPick[]>([])
  const [score, setScore] = useState<number>(0)
  const [rank, setRank] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const teamMap = useMemo(
    () => Object.fromEntries(teams.map(t => [t.id, t])) as Record<number, Team>,
    [teams]
  )

  useEffect(() => {
    Promise.all([
      fetch(`${API}/bracket/users/${userId}/picks`).then(r => {
        if (!r.ok) throw new Error(`picks ${r.status}`)
        return r.json()
      }),
      fetch(`${API}/bracket/leaderboard`).then(r => {
        if (!r.ok) throw new Error(`leaderboard ${r.status}`)
        return r.json()
      }),
    ])
      .then(([picks, board]: [{ group_picks: GroupPick[]; knockout_picks: KnockoutPick[] }, LeaderboardEntry[]]) => {
        setGroupPicks(picks.group_picks ?? [])
        setKnockoutPicks(picks.knockout_picks ?? [])
        const idx = board.findIndex(e => e.username === username)
        if (idx !== -1) { setScore(board[idx].score); setRank(idx + 1) }
        setLoading(false)
      })
      .catch((err: Error) => {
        setError(`Failed to load bracket: ${err.message}`)
        setLoading(false)
      })
  }, [userId, username])

  if (loading) return <p style={s.center}>Loading your bracket...</p>
  if (error) return <p style={{ ...s.center, color: '#c0392b' }}>{error}</p>

  // Group picks by group letter
  const groupMap: Record<string, GroupPick[]> = {}
  for (const p of groupPicks) {
    if (!groupMap[p.group_name]) groupMap[p.group_name] = []
    groupMap[p.group_name].push(p)
  }

  // Knockout picks by stage
  const knockoutByStage: Record<string, KnockoutPick[]> = {}
  for (const p of knockoutPicks) {
    if (!knockoutByStage[p.stage]) knockoutByStage[p.stage] = []
    knockoutByStage[p.stage].push(p)
  }

  return (
    <div style={s.wrapper}>
      <h2 style={s.pageTitle}>Your Bracket — {username}</h2>

      {/* Score banner */}
      <div style={s.scoreBanner}>
        <div>
          <div style={s.scoreLabel}>Current Score</div>
          <div style={s.scoreValue}>{score}</div>
        </div>
        {rank !== null && (
          <div style={{ textAlign: 'right' }}>
            <div style={s.scoreLabel}>Leaderboard Rank</div>
            <div style={s.scoreValue}>#{rank}</div>
          </div>
        )}
      </div>

      {/* Group stage picks */}
      {groupPicks.length > 0 && (
        <section style={s.section}>
          <h3 style={s.sectionTitle}>Group Stage Picks</h3>
          <div style={s.groupGrid}>
            {Object.entries(groupMap).sort().map(([letter, picks]) => (
              <div key={letter} style={s.groupCard}>
                <div style={s.groupLabel}>Group {letter}</div>
                {[1, 2, 3].map(pos => {
                  const pick = picks.find(p => p.position === pos)
                  const team = pick ? teamMap[pick.team_id] : null
                  return (
                    <div key={pos} style={{ ...s.pickRow, borderLeft: `3px solid ${POS_COLORS[pos]}` }}>
                      <span style={{ ...s.badge, background: POS_COLORS[pos] }}>{POS_LABELS[pos]}</span>
                      <span style={s.pickName}>{team?.name ?? '—'}</span>
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Knockout picks */}
      {knockoutPicks.length > 0 && (
        <section style={s.section}>
          <h3 style={s.sectionTitle}>Knockout Picks</h3>
          {STAGE_ORDER.filter(st => (knockoutByStage[st]?.length ?? 0) > 0).map(stage => (
            <div key={stage} style={s.stageBlock}>
              <div style={s.stageHeader}>
                <span>{STAGE_LABELS[stage]}</span>
                <span style={s.stagePoints}>{STAGE_POINTS[stage]} pts each</span>
              </div>
              <div style={s.chips}>
                {knockoutByStage[stage]
                  .sort((a, b) => a.match_index - b.match_index)
                  .map(p => (
                    <span key={p.match_index} style={s.chip}>
                      {teamMap[p.team_id]?.name ?? '?'}
                    </span>
                  ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {groupPicks.length === 0 && knockoutPicks.length === 0 && (
        <p style={s.center}>No picks found. This user hasn't submitted a bracket yet.</p>
      )}
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrapper: { maxWidth: 960, margin: '0 auto', padding: '0 16px 48px' },
  pageTitle: { textAlign: 'center', fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  center: { textAlign: 'center', marginTop: 60, color: '#888' },
  scoreBanner: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    background: '#1a6b2a', color: '#fff', borderRadius: 12,
    padding: '20px 32px', marginBottom: 32,
  },
  scoreLabel: { fontSize: 13, opacity: 0.8, marginBottom: 4 },
  scoreValue: { fontSize: 42, fontWeight: 'bold', lineHeight: 1 },
  section: { marginBottom: 32 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 14, color: '#333' },
  groupGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 },
  groupCard: { background: '#fff', border: '1px solid #ddd', borderRadius: 8, padding: 10 },
  groupLabel: { fontWeight: 'bold', fontSize: 13, marginBottom: 6 },
  pickRow: {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '3px 6px', marginBottom: 3, borderRadius: 4, background: '#f9f9f9',
  },
  badge: { fontSize: 9, fontWeight: 'bold', color: '#fff', padding: '1px 5px', borderRadius: 8, flexShrink: 0 },
  pickName: { fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  stageBlock: { marginBottom: 14 },
  stageHeader: { display: 'flex', alignItems: 'center', gap: 10, fontWeight: 'bold', fontSize: 14, marginBottom: 6, color: '#444' },
  stagePoints: { fontSize: 11, color: '#aaa', fontWeight: 'normal' },
  chips: { display: 'flex', flexWrap: 'wrap', gap: 6 },
  chip: { background: '#fff', border: '1px solid #ddd', borderRadius: 16, padding: '3px 10px', fontSize: 12 },
}
