import { useState, useEffect } from 'react'
import type { Team } from './types'

const API = 'http://localhost:8000'
const GROUP_LETTERS = 'ABCDEFGHIJKL'

const STAGES = [
  { value: 'round_of_32', label: 'Round of 32', matches: 16 },
  { value: 'round_of_16', label: 'Round of 16', matches: 8 },
  { value: 'quarterfinals', label: 'Quarterfinals', matches: 4 },
  { value: 'semifinals', label: 'Semifinals', matches: 2 },
  { value: 'final', label: 'Final', matches: 1 },
]

const POSITIONS = [
  { value: 1, label: '1st Place' },
  { value: 2, label: '2nd Place' },
  { value: 3, label: '3rd Place' },
]

interface RealResult {
  id: number
  result_type: string
  group_name: string | null
  position: number | null
  stage: string | null
  match_index: number | null
  team_id: number
}

export default function AdminPage() {
  const [teams, setTeams] = useState<Team[]>([])
  const [results, setResults] = useState<RealResult[]>([])
  const [tab, setTab] = useState<'group' | 'knockout'>('group')

  const [gGroup, setGGroup] = useState('A')
  const [gPosition, setGPosition] = useState(1)
  const [gTeamId, setGTeamId] = useState<number | ''>('')

  const [kStage, setKStage] = useState('round_of_32')
  const [kMatchIndex, setKMatchIndex] = useState(0)
  const [kTeamId, setKTeamId] = useState<number | ''>('')

  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null)

  useEffect(() => {
    fetch(`${API}/teams/`).then(r => r.json()).then(setTeams)
    loadResults()
  }, [])

  function loadResults() {
    fetch(`${API}/bracket/real-results`)
      .then(r => r.json())
      .then(setResults)
      .catch(() => {})
  }

  const teamMap = Object.fromEntries(teams.map(t => [t.id, t])) as Record<number, Team>
  const groupTeams = teams.filter(t => GROUP_LETTERS[t.group_id - 1] === gGroup)
  const stageInfo = STAGES.find(s => s.value === kStage) ?? STAGES[0]
  const matchIndices = Array.from({ length: stageInfo.matches }, (_, i) => i)

  async function submitGroup() {
    if (!gTeamId) return
    setSubmitting(true)
    setFeedback(null)
    try {
      const r = await fetch(`${API}/bracket/real-results`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ result_type: 'group', group_name: gGroup, position: gPosition, team_id: gTeamId }),
      })
      if (!r.ok) throw new Error(`${r.status}`)
      const posLabel = POSITIONS.find(p => p.value === gPosition)?.label
      setFeedback({ ok: true, msg: `Saved: Group ${gGroup} ${posLabel} → ${teamMap[gTeamId]?.name}` })
      loadResults()
    } catch {
      setFeedback({ ok: false, msg: 'Failed to save result.' })
    }
    setSubmitting(false)
  }

  async function submitKnockout() {
    if (!kTeamId) return
    setSubmitting(true)
    setFeedback(null)
    try {
      const r = await fetch(`${API}/bracket/real-results`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ result_type: 'knockout', stage: kStage, match_index: kMatchIndex, team_id: kTeamId }),
      })
      if (!r.ok) throw new Error(`${r.status}`)
      const stageLabel = STAGES.find(s => s.value === kStage)?.label
      setFeedback({ ok: true, msg: `Saved: ${stageLabel} Match ${kMatchIndex} → ${teamMap[kTeamId as number]?.name}` })
      loadResults()
    } catch {
      setFeedback({ ok: false, msg: 'Failed to save result.' })
    }
    setSubmitting(false)
  }

  const groupResults = results.filter(r => r.result_type === 'group')
  const knockoutResults = results.filter(r => r.result_type === 'knockout')

  return (
    <div style={s.wrapper}>
      <h2 style={s.title}>Admin — Enter Results</h2>
      <p style={s.subtitle}>Results entered here update all user scores on the leaderboard.</p>

      <div style={s.tabs}>
        <button style={{ ...s.tab, ...(tab === 'group' ? s.tabActive : {}) }} onClick={() => { setTab('group'); setFeedback(null) }}>
          Group Results
        </button>
        <button style={{ ...s.tab, ...(tab === 'knockout' ? s.tabActive : {}) }} onClick={() => { setTab('knockout'); setFeedback(null) }}>
          Knockout Results
        </button>
      </div>

      {feedback && (
        <div style={{ ...s.feedback, background: feedback.ok ? '#d4edda' : '#f8d7da', color: feedback.ok ? '#155724' : '#721c24' }}>
          {feedback.msg}
        </div>
      )}

      {tab === 'group' && (
        <div style={s.panel}>
          <h3 style={s.panelTitle}>Enter Group Finish</h3>
          <div style={s.row}>
            <label style={s.label}>Group</label>
            <select style={s.select} value={gGroup} onChange={e => { setGGroup(e.target.value); setGTeamId('') }}>
              {Array.from('ABCDEFGHIJKL').map(l => <option key={l} value={l}>Group {l}</option>)}
            </select>
          </div>
          <div style={s.row}>
            <label style={s.label}>Position</label>
            <select style={s.select} value={gPosition} onChange={e => setGPosition(Number(e.target.value))}>
              {POSITIONS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
          <div style={s.row}>
            <label style={s.label}>Team</label>
            <select style={s.select} value={gTeamId} onChange={e => setGTeamId(Number(e.target.value))}>
              <option value="">— select team —</option>
              {groupTeams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <button style={{ ...s.btn, opacity: !gTeamId || submitting ? 0.5 : 1 }} disabled={!gTeamId || submitting} onClick={submitGroup}>
            {submitting ? 'Saving...' : 'Save Result'}
          </button>

          {groupResults.length > 0 && (
            <div style={s.resultSection}>
              <div style={s.resultsTitle}>Entered Group Results ({groupResults.length})</div>
              <table style={s.table}>
                <thead>
                  <tr>
                    <th style={s.th}>Group</th>
                    <th style={s.th}>Position</th>
                    <th style={s.th}>Team</th>
                  </tr>
                </thead>
                <tbody>
                  {groupResults
                    .sort((a, b) => (a.group_name ?? '').localeCompare(b.group_name ?? '') || (a.position ?? 0) - (b.position ?? 0))
                    .map(r => (
                      <tr key={r.id} style={{ background: '#fafafa' }}>
                        <td style={s.td}>Group {r.group_name}</td>
                        <td style={s.td}>{POSITIONS.find(p => p.value === r.position)?.label ?? r.position}</td>
                        <td style={s.td}>{teamMap[r.team_id]?.name ?? `Team ${r.team_id}`}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'knockout' && (
        <div style={s.panel}>
          <h3 style={s.panelTitle}>Enter Knockout Winner</h3>
          <div style={s.row}>
            <label style={s.label}>Stage</label>
            <select style={s.select} value={kStage} onChange={e => { setKStage(e.target.value); setKMatchIndex(0) }}>
              {STAGES.map(st => <option key={st.value} value={st.value}>{st.label}</option>)}
            </select>
          </div>
          <div style={s.row}>
            <label style={s.label}>Match #</label>
            <select style={s.select} value={kMatchIndex} onChange={e => setKMatchIndex(Number(e.target.value))}>
              {matchIndices.map(i => <option key={i} value={i}>Match {i}</option>)}
            </select>
          </div>
          <div style={s.row}>
            <label style={s.label}>Winner</label>
            <select style={s.select} value={kTeamId} onChange={e => setKTeamId(Number(e.target.value))}>
              <option value="">— select team —</option>
              {[...teams].sort((a, b) => a.name.localeCompare(b.name)).map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          <button style={{ ...s.btn, opacity: !kTeamId || submitting ? 0.5 : 1 }} disabled={!kTeamId || submitting} onClick={submitKnockout}>
            {submitting ? 'Saving...' : 'Save Result'}
          </button>

          {knockoutResults.length > 0 && (
            <div style={s.resultSection}>
              <div style={s.resultsTitle}>Entered Knockout Results ({knockoutResults.length})</div>
              <table style={s.table}>
                <thead>
                  <tr>
                    <th style={s.th}>Stage</th>
                    <th style={s.th}>Match</th>
                    <th style={s.th}>Winner</th>
                  </tr>
                </thead>
                <tbody>
                  {knockoutResults
                    .sort((a, b) => {
                      const si = STAGES.findIndex(s => s.value === a.stage) - STAGES.findIndex(s => s.value === b.stage)
                      return si !== 0 ? si : (a.match_index ?? 0) - (b.match_index ?? 0)
                    })
                    .map(r => (
                      <tr key={r.id} style={{ background: '#fafafa' }}>
                        <td style={s.td}>{STAGES.find(st => st.value === r.stage)?.label ?? r.stage}</td>
                        <td style={s.td}>Match {r.match_index}</td>
                        <td style={s.td}>{teamMap[r.team_id]?.name ?? `Team ${r.team_id}`}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrapper: { maxWidth: 640, margin: '0 auto', padding: '0 16px 48px' },
  title: { textAlign: 'center', fontSize: 24, fontWeight: 'bold', marginBottom: 6 },
  subtitle: { textAlign: 'center', color: '#888', fontSize: 14, marginBottom: 24 },
  tabs: { display: 'flex', gap: 8, marginBottom: 20 },
  tab: {
    flex: 1, padding: '10px', fontSize: 14, fontWeight: 'bold',
    border: '1px solid #ccc', borderRadius: 6, cursor: 'pointer', background: '#fff',
  },
  tabActive: { background: '#1a6b2a', color: '#fff', border: '1px solid #1a6b2a' },
  feedback: { padding: '10px 16px', borderRadius: 6, marginBottom: 16, fontSize: 14 },
  panel: { background: '#fff', border: '1px solid #ddd', borderRadius: 8, padding: 24 },
  panelTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 16, marginTop: 0, color: '#333' },
  row: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 },
  label: { width: 80, fontSize: 14, color: '#555', flexShrink: 0 },
  select: { flex: 1, padding: '8px 10px', fontSize: 14, border: '1px solid #ccc', borderRadius: 6 },
  btn: {
    marginTop: 8, padding: '10px 24px', fontSize: 14, fontWeight: 'bold',
    background: '#1a6b2a', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer',
  },
  resultSection: { marginTop: 24, borderTop: '1px solid #eee', paddingTop: 16 },
  resultsTitle: { fontSize: 13, fontWeight: 'bold', color: '#555', marginBottom: 10 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th: { padding: '8px 12px', textAlign: 'left', background: '#f5f5f5', borderBottom: '1px solid #ddd', fontWeight: 'bold' },
  td: { padding: '7px 12px', borderBottom: '1px solid #f0f0f0' },
}
