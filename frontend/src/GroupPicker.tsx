import { useState } from 'react'
import type { Team } from './types'
import { getFlagUrl } from './flags'

interface Props {
  userId: number
  teams: Team[]
  onComplete: (picks: Record<string, number[]>) => void
}

const GROUP_LETTERS = 'ABCDEFGHIJKL'
const POSITION_COLORS = ['#f39c12', '#7f8c8d', '#cd7f32']
const POSITION_LABELS = ['1st', '2nd', '3rd']
const API = 'http://localhost:8000'

function groupTeams(teams: Team[]): Record<string, Team[]> {
  const result: Record<string, Team[]> = {}
  for (const team of teams) {
    const letter = GROUP_LETTERS[team.group_id - 1]
    if (!result[letter]) result[letter] = []
    result[letter].push(team)
  }
  return result
}

export default function GroupPicker({ userId, teams, onComplete }: Props) {
  const [picks, setPicks] = useState<Record<string, number[]>>({})
  const [submitting, setSubmitting] = useState(false)

  const groups = groupTeams(teams)
  const allComplete = Object.keys(groups).every(g => (picks[g] || []).length === 3)

  function handleClick(group: string, teamId: number) {
    const current = picks[group] || []
    if (current.includes(teamId)) {
      setPicks({ ...picks, [group]: current.filter(id => id !== teamId) })
    } else if (current.length < 3) {
      setPicks({ ...picks, [group]: [...current, teamId] })
    }
  }

  async function handleSubmit() {
    setSubmitting(true)
    const pickItems: { group_name: string; position: number; team_id: number }[] = []
    for (const [group, teamIds] of Object.entries(picks)) {
      teamIds.forEach((teamId, i) => {
        pickItems.push({ group_name: group, position: i + 1, team_id: teamId })
      })
    }
    await fetch(`${API}/bracket/users/${userId}/group-picks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pickItems),
    })
    setSubmitting(false)
    onComplete(picks)
  }

  return (
    <div>
      <h2 style={styles.title}>Pick Group Stage Finishers</h2>
      <p style={styles.sub}>Click teams to rank them — 1st click = 1st, 2nd click = 2nd, 3rd click = 3rd. Click again to deselect.</p>
      <div style={styles.grid}>
        {Object.entries(groups).sort().map(([letter, groupTeams]) => (
          <div key={letter} style={styles.card}>
            <h4 style={styles.groupTitle}>Group {letter}</h4>
            {groupTeams.map(team => {
              const pickIndex = (picks[letter] || []).indexOf(team.id)
              const isPicked = pickIndex !== -1
              const isEliminated = (picks[letter] || []).length === 3 && !isPicked
              return (
                <div
                  key={team.id}
                  onClick={() => !isEliminated && handleClick(letter, team.id)}
                  style={{
                    ...styles.teamRow,
                    background: isPicked ? POSITION_COLORS[pickIndex] + '22' : '#fff',
                    opacity: isEliminated ? 0.35 : 1,
                    cursor: isEliminated ? 'default' : 'pointer',
                  }}
                >
                  <span style={styles.teamName}>
                    {getFlagUrl(team.name) && (
                      <img src={getFlagUrl(team.name)} alt="" style={{ marginRight: 4, verticalAlign: 'middle' }} />
                    )}
                    {team.name}
                  </span>
                  {isPicked && (
                    <span style={{ ...styles.badge, background: POSITION_COLORS[pickIndex] }}>
                      {POSITION_LABELS[pickIndex]}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      {allComplete && (
        <div style={styles.submitWrapper}>
          <button style={styles.button} onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Saving...' : 'Submit Group Picks →'}
          </button>
        </div>
      )}
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  title: {
    textAlign: 'center',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  sub: {
    textAlign: 'center',
    color: '#888',
    fontSize: 14,
    marginBottom: 24,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 16,
  },
  card: {
    border: '1px solid #ccc',
    borderRadius: 8,
    padding: 12,
    background: '#fff',
  },
  groupTitle: {
    margin: '0 0 8px 0',
    fontSize: 15,
    fontWeight: 'bold',
  },
  teamRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '6px 8px',
    borderRadius: 6,
    marginBottom: 4,
  },
  teamName: {
    fontSize: 13,
  },
  badge: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#fff',
    padding: '2px 7px',
    borderRadius: 10,
  },
  submitWrapper: {
    textAlign: 'center',
    marginTop: 32,
    paddingBottom: 48,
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
}
