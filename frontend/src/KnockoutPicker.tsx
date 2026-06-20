import { useState, useMemo } from 'react'
import type { Team } from './types'
import { getFlagUrl } from './flags'

const API = 'http://localhost:8000'

interface Props {
  userId: number
  teams: Team[]
  groupPicks: Record<string, number[]>  // group letter → [1st_id, 2nd_id, 3rd_id]
  onComplete: () => void
}

// Official FIFA 2026 R32 bracket slot definitions (from the published bracket)
// '1X' = Group X winner, '2X' = runner-up, '3ABCDE' = 3rd-place qualifier from one of those groups
const R32_SLOTS: [string, string][] = [
  ['1E', '3ABCDF'],   // 0
  ['1I', '3CDFGH'],   // 1
  ['2A', '2B'],       // 2
  ['1F', '2C'],       // 3
  ['2K', '2L'],       // 4
  ['1H', '2J'],       // 5
  ['1D', '3BEFIJ'],   // 6
  ['1G', '3AEHIJ'],   // 7
  ['1C', '2F'],       // 8
  ['2E', '2I'],       // 9
  ['1A', '3CEFHI'],   // 10
  ['1L', '3EHIJK'],   // 11
  ['1J', '2H'],       // 12
  ['2D', '2G'],       // 13
  ['1B', '3EFGIJ'],   // 14
  ['1K', '3DEIJL'],   // 15
]

// The 8 R32 matches that have a third-place slot
const THIRD_SLOTS = R32_SLOTS
  .map(([h, a], i) => {
    if (h.startsWith('3')) return { matchIdx: i, thirdCode: h, otherCode: a }
    if (a.startsWith('3')) return { matchIdx: i, thirdCode: a, otherCode: h }
    return null
  })
  .filter((x): x is { matchIdx: number; thirdCode: string; otherCode: string } => x !== null)

const COLORS = {
  r32: '#222222',
  r16: '#c0392b',
  qf: '#27ae60',
  sf: '#2980b9',
  final: '#e67e22',
}

const BASE = 80        // px allocated per R32 match slot
const TOTAL = BASE * 8 // total bracket height: 640px
const CARD_W = 150

// Resolve '1X' or '2X' slot codes to a team ID from the user's group picks
function resolveFixed(code: string, groupPicks: Record<string, number[]>): number | null {
  if (code[0] === '1') return groupPicks[code[1]]?.[0] ?? null
  if (code[0] === '2') return groupPicks[code[1]]?.[1] ?? null
  return null
}

// MatchCard: shows two teams, click one to pick the winner
function MatchCard({
  home, away, winnerId, color, onPick,
}: {
  home: Team | null
  away: Team | null
  winnerId: number | null
  color: string
  onPick: (id: number) => void
}) {
  const canPick = home !== null && away !== null

  function teamRow(team: Team | null) {
    const isWinner = team !== null && winnerId === team.id
    const isLoser = team !== null && winnerId !== null && winnerId !== team.id
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 5,
          padding: '5px 7px',
          fontSize: 11,
          fontWeight: isWinner ? 'bold' : 'normal',
          background: isWinner ? '#e8f5e9' : '#fff',
          opacity: isLoser ? 0.4 : 1,
          cursor: canPick && team ? 'pointer' : 'default',
          userSelect: 'none',
        }}
        onClick={() => { if (canPick && team) onPick(team.id) }}
      >
        {team ? (
          <>
            {getFlagUrl(team.name) && (
              <img
                src={getFlagUrl(team.name)}
                alt=""
                style={{ width: 18, height: 12, objectFit: 'cover', flexShrink: 0 }}
              />
            )}
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {team.name}
            </span>
          </>
        ) : (
          <span style={{ color: '#ccc', fontStyle: 'italic' }}>TBD</span>
        )}
      </div>
    )
  }

  return (
    <div style={{
      border: `2px solid ${color}`,
      borderRadius: 6,
      width: CARD_W,
      overflow: 'hidden',
      background: '#fff',
    }}>
      {teamRow(home)}
      <div style={{ height: 1, background: color }} />
      {teamRow(away)}
    </div>
  )
}

export default function KnockoutPicker({ userId, teams, groupPicks, onComplete }: Props) {
  const teamMap = useMemo(
    () => Object.fromEntries(teams.map(t => [t.id, t])) as Record<number, Team>,
    [teams]
  )

  // Phase 1: which third-place team fills each of the 8 conditional R32 slots
  const [thirdPicks, setThirdPicks] = useState<Record<number, number>>({})

  // Phase 2: winner picks at each knockout stage (match index → winning team ID)
  const [r32w, setR32w] = useState<Record<number, number>>({})
  const [r16w, setR16w] = useState<Record<number, number>>({})
  const [qfw, setQfw] = useState<Record<number, number>>({})
  const [sfw, setSfw] = useState<Record<number, number>>({})
  const [finalw, setFinalw] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const thirdsComplete = THIRD_SLOTS.every(s => thirdPicks[s.matchIdx] !== undefined)
  const assignedThirds = new Set(Object.values(thirdPicks))

  // Pick a winner and cascade-reset all downstream picks that depended on this match
  function pickWinner(round: 'r32' | 'r16' | 'qf' | 'sf' | 'final', matchIdx: number, teamId: number) {
    if (round === 'r32') {
      const r16i = Math.floor(matchIdx / 2)
      const qfi = Math.floor(r16i / 2)
      const sfi = Math.floor(qfi / 2)
      setR32w(p => ({ ...p, [matchIdx]: teamId }))
      setR16w(p => { const n = { ...p }; delete n[r16i]; return n })
      setQfw(p => { const n = { ...p }; delete n[qfi]; return n })
      setSfw(p => { const n = { ...p }; delete n[sfi]; return n })
      setFinalw(null)
    } else if (round === 'r16') {
      const qfi = Math.floor(matchIdx / 2)
      const sfi = Math.floor(qfi / 2)
      setR16w(p => ({ ...p, [matchIdx]: teamId }))
      setQfw(p => { const n = { ...p }; delete n[qfi]; return n })
      setSfw(p => { const n = { ...p }; delete n[sfi]; return n })
      setFinalw(null)
    } else if (round === 'qf') {
      const sfi = Math.floor(matchIdx / 2)
      setQfw(p => ({ ...p, [matchIdx]: teamId }))
      setSfw(p => { const n = { ...p }; delete n[sfi]; return n })
      setFinalw(null)
    } else if (round === 'sf') {
      setSfw(p => ({ ...p, [matchIdx]: teamId }))
      setFinalw(null)
    } else {
      setFinalw(teamId)
    }
  }

  // Resolve both team IDs for a given match in each round
  function r32Teams(i: number): [number | null, number | null] {
    const [hCode, aCode] = R32_SLOTS[i]
    return [
      hCode.startsWith('3') ? (thirdPicks[i] ?? null) : resolveFixed(hCode, groupPicks),
      aCode.startsWith('3') ? (thirdPicks[i] ?? null) : resolveFixed(aCode, groupPicks),
    ]
  }
  function r16Teams(i: number): [number | null, number | null] {
    return [r32w[i * 2] ?? null, r32w[i * 2 + 1] ?? null]
  }
  function qfTeams(i: number): [number | null, number | null] {
    return [r16w[i * 2] ?? null, r16w[i * 2 + 1] ?? null]
  }
  function sfTeams(i: number): [number | null, number | null] {
    return [qfw[i * 2] ?? null, qfw[i * 2 + 1] ?? null]
  }

  async function handleSubmit() {
    if (finalw === null) return
    setSubmitting(true)
    const picks: { stage: string; match_index: number; team_id: number }[] = []
    for (let i = 0; i < 16; i++) if (r32w[i]) picks.push({ stage: 'round_of_32',   match_index: i, team_id: r32w[i] })
    for (let i = 0; i < 8;  i++) if (r16w[i]) picks.push({ stage: 'round_of_16',   match_index: i, team_id: r16w[i] })
    for (let i = 0; i < 4;  i++) if (qfw[i])  picks.push({ stage: 'quarterfinals', match_index: i, team_id: qfw[i] })
    for (let i = 0; i < 2;  i++) if (sfw[i])  picks.push({ stage: 'semifinals',    match_index: i, team_id: sfw[i] })
    picks.push({ stage: 'final', match_index: 0, team_id: finalw })
    await fetch(`${API}/bracket/users/${userId}/knockout-picks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(picks),
    })
    setSubmitting(false)
    onComplete()
  }

  // ── Phase 1: Assign 8 third-place qualifiers to their bracket slots ──────────

  if (!thirdsComplete) {
    return (
      <div style={{ padding: '0 16px' }}>
        <h2 style={s.title}>Assign Third-Place Qualifiers</h2>
        <p style={s.sub}>
          8 of the 12 third-place teams advance to the R32. For each slot below, pick which
          3rd-place team you predict will qualify there.
        </p>
        <div style={s.thirdsGrid}>
          {THIRD_SLOTS.map(({ matchIdx, thirdCode, otherCode }) => {
            const eligibleGroups = thirdCode.slice(1).split('')
            const opponentId = resolveFixed(otherCode, groupPicks)
            const opponent = opponentId ? teamMap[opponentId] : null
            const picked = thirdPicks[matchIdx]

            const eligible = eligibleGroups
              .map(g => {
                const id = groupPicks[g]?.[2]
                return id ? teamMap[id] : null
              })
              .filter(
                (t): t is Team =>
                  t != null && (thirdPicks[matchIdx] === t.id || !assignedThirds.has(t.id))
              )

            return (
              <div key={matchIdx} style={s.thirdCard}>
                <div style={{ fontSize: 13 }}>
                  vs <strong>{opponent?.name ?? '?'}</strong>
                </div>
                <div style={{ fontSize: 11, color: '#888' }}>
                  3rd from: {eligibleGroups.join(', ')}
                </div>
                {eligible.map(team => (
                  <button
                    key={team.id}
                    style={{ ...s.thirdBtn, ...(picked === team.id ? s.thirdBtnOn : {}) }}
                    onClick={() => setThirdPicks(p => ({ ...p, [matchIdx]: team.id }))}
                  >
                    {team.name}
                  </button>
                ))}
                {eligible.length === 0 && picked && (
                  <span style={{ fontSize: 12, color: '#555' }}>{teamMap[picked]?.name}</span>
                )}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // ── Phase 2: Interactive bracket picker ──────────────────────────────────────

  const colStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-around',
    height: TOTAL,
    flexShrink: 0,
  }

  // Render a column of match cards for the given round + match indices
  function bracketCol(
    round: 'r32' | 'r16' | 'qf' | 'sf',
    indices: number[],
    color: string,
    resolver: (i: number) => [number | null, number | null],
    winMap: Record<number, number>,
  ) {
    return (
      <div style={colStyle}>
        {indices.map(i => {
          const [hId, aId] = resolver(i)
          return (
            <MatchCard
              key={i}
              home={hId ? teamMap[hId] : null}
              away={aId ? teamMap[aId] : null}
              winnerId={winMap[i] ?? null}
              color={color}
              onPick={id => pickWinner(round, i, id)}
            />
          )
        })}
      </div>
    )
  }

  const fhId = sfw[0] ?? null
  const faId = sfw[1] ?? null

  return (
    <div style={{ padding: '0 16px' }}>
      <h2 style={s.title}>Pick Your Bracket</h2>
      <p style={s.sub}>
        Click a team to pick them as the match winner — they'll auto-advance to the next round.
      </p>
      <div style={{ overflowX: 'auto', paddingBottom: 16 }}>
        <div style={{
          display: 'flex',
          gap: 4,
          width: 'max-content',
          margin: '0 auto',
          padding: '8px 16px',
        }}>
          {/* Left side: R32 → R16 → QF → SF flowing inward */}
          {bracketCol('r32', [0, 1, 2, 3, 4, 5, 6, 7],       COLORS.r32, r32Teams, r32w)}
          {bracketCol('r16', [0, 1, 2, 3],                   COLORS.r16, r16Teams, r16w)}
          {bracketCol('qf',  [0, 1],                         COLORS.qf,  qfTeams,  qfw)}
          {bracketCol('sf',  [0],                            COLORS.sf,  sfTeams,  sfw)}

          {/* Final — center column, vertically centered between both SF slots */}
          <div style={colStyle}>
            <MatchCard
              home={fhId ? teamMap[fhId] : null}
              away={faId ? teamMap[faId] : null}
              winnerId={finalw}
              color={COLORS.final}
              onPick={id => pickWinner('final', 0, id)}
            />
          </div>

          {/* Right side: SF → QF → R16 → R32 flowing outward */}
          {bracketCol('sf',  [1],                            COLORS.sf,  sfTeams,  sfw)}
          {bracketCol('qf',  [2, 3],                         COLORS.qf,  qfTeams,  qfw)}
          {bracketCol('r16', [4, 5, 6, 7],                   COLORS.r16, r16Teams, r16w)}
          {bracketCol('r32', [8, 9, 10, 11, 12, 13, 14, 15], COLORS.r32, r32Teams, r32w)}
        </div>
      </div>

      {finalw !== null && (
        <div style={{ textAlign: 'center', marginTop: 32, paddingBottom: 48 }}>
          <p style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 12 }}>
            Your Champion: {teamMap[finalw]?.name}
          </p>
          <button style={s.submitBtn} onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Bracket →'}
          </button>
        </div>
      )}
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  title: { textAlign: 'center', fontSize: 24, fontWeight: 'bold', marginBottom: 8 },
  sub: { textAlign: 'center', color: '#888', fontSize: 14, marginBottom: 24 },
  thirdsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 16,
    maxWidth: 900,
    margin: '0 auto',
  },
  thirdCard: {
    border: '1px solid #ccc',
    borderRadius: 8,
    padding: 12,
    background: '#fff',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  thirdBtn: {
    padding: '5px 10px',
    fontSize: 12,
    border: '1px solid #ccc',
    borderRadius: 6,
    cursor: 'pointer',
    background: '#fff',
    textAlign: 'left',
  },
  thirdBtnOn: {
    background: '#1a6b2a',
    color: '#fff',
    borderColor: '#1a6b2a',
  },
  submitBtn: {
    padding: '12px 32px',
    fontSize: 16,
    fontWeight: 'bold',
    background: '#1a6b2a',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
  },
}
