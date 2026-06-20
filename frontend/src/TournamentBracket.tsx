import { useRef, useEffect } from 'react'
import BracketMatch from './BracketMatch'
import type { KnockoutMatch } from './types'

interface Props {
  runId: number
  r32: KnockoutMatch[]
  r16: KnockoutMatch[] | null
  qf: KnockoutMatch[] | null
  sf: KnockoutMatch[] | null
  final: KnockoutMatch[] | null
  onReveal: (round: 'r16' | 'qf' | 'sf' | 'final') => void
  loadingRound: string | null
}

const ROUND_COLORS: Record<string, string> = {
  r32: '#333',
  r16: '#c0392b',
  qf: '#27ae60',
  sf: '#2980b9',
  final: '#e67e22',
  third: '#9b59b6',
}

// BASE_SLOT doubles each round so match centers align across columns.
// CONNECTOR_W must equal the side column gap so the connector arm reaches the next column.
const BASE_SLOT = 60
const CONNECTOR_W = 10

function MatchSlot({ match, color }: { match: KnockoutMatch | null; color: string }) {
  if (!match) {
    return (
      <div style={{ ...slotStyles.empty, borderColor: color }}>
        <div style={slotStyles.emptyRow} />
        <div style={slotStyles.emptyRow} />
      </div>
    )
  }
  return <BracketMatch match={match} borderColor={color} />
}

function BracketPair({ top, bottom, color, slotHeight, connectRight }: {
  top: KnockoutMatch | null
  bottom: KnockoutMatch | null
  color: string
  slotHeight: number
  connectRight: boolean
}) {
  const connector: React.CSSProperties = {
    position: 'absolute',
    top: slotHeight / 2,   // starts at center of top match
    height: slotHeight,    // ends at center of bottom match
    width: CONNECTOR_W,
    borderTop: `2px solid ${color}`,
    borderBottom: `2px solid ${color}`,
    ...(connectRight
      ? { right: -CONNECTOR_W, borderRight: `2px solid ${color}` }
      : { left: -CONNECTOR_W, borderLeft: `2px solid ${color}` }),
  }

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ height: slotHeight, display: 'flex', alignItems: 'center' }}>
        <MatchSlot match={top} color={color} />
      </div>
      <div style={{ height: slotHeight, display: 'flex', alignItems: 'center' }}>
        <MatchSlot match={bottom} color={color} />
      </div>
      <div style={connector} />
    </div>
  )
}

function BracketColumn({ matches, color, label, slotHeight, connectRight }: {
  matches: (KnockoutMatch | null)[]
  color: string
  label: string
  slotHeight: number
  connectRight?: boolean
}) {
  const renderMatches = () => {
    if (connectRight !== undefined && matches.length > 1) {
      return Array.from({ length: Math.ceil(matches.length / 2) }, (_, i) => (
        <BracketPair
          key={i}
          top={matches[i * 2] ?? null}
          bottom={matches[i * 2 + 1] ?? null}
          color={color}
          slotHeight={slotHeight}
          connectRight={connectRight}
        />
      ))
    }
    return matches.map((m, i) => (
      <div key={i} style={{ height: slotHeight, display: 'flex', alignItems: 'center' }}>
        <MatchSlot match={m} color={color} />
      </div>
    ))
  }

  return (
    <div style={colStyles.wrapper}>
      <div style={{ ...colStyles.label, color }}>{label}</div>
      <div style={{ overflow: 'visible' }}>{renderMatches()}</div>
    </div>
  )
}

function TournamentBracket({ r32, r16, qf, sf, final, onReveal, loadingRound }: Props) {
  const bracketRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bracketRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  const leftR32 = r32.slice(0, 8)
  const rightR32 = r32.slice(8, 16)
  const leftR16 = r16 ? r16.slice(0, 4) : Array(4).fill(null)
  const rightR16 = r16 ? r16.slice(4, 8) : Array(4).fill(null)
  const leftQF = qf ? qf.slice(0, 2) : Array(2).fill(null)
  const rightQF = qf ? qf.slice(2, 4) : Array(2).fill(null)
  const leftSF = sf ? sf.slice(0, 1) : [null]
  const rightSF = sf ? sf.slice(1, 2) : [null]
  const finalMatch = final ? final[0] : null
  const thirdMatch = final ? final[1] : null

  return (
    <div ref={bracketRef} style={styles.wrapper}>
      <h2 style={styles.title}>Tournament Bracket</h2>

      <div style={styles.bracket}>
        {/* LEFT SIDE */}
        <div style={styles.side}>
          <BracketColumn matches={leftR32} color={ROUND_COLORS.r32} label="R32" slotHeight={BASE_SLOT} connectRight={true} />
          <BracketColumn matches={leftR16} color={ROUND_COLORS.r16} label="R16" slotHeight={BASE_SLOT * 2} connectRight={true} />
          <BracketColumn matches={leftQF} color={ROUND_COLORS.qf} label="QF" slotHeight={BASE_SLOT * 4} connectRight={true} />
          <BracketColumn matches={leftSF} color={ROUND_COLORS.sf} label="SF" slotHeight={BASE_SLOT * 8} />
        </div>

        {/* CENTER */}
        <div style={styles.center}>
          <div style={styles.centerLabel}>Final</div>
          <MatchSlot match={finalMatch} color={ROUND_COLORS.final} />
          <div style={{ ...styles.centerLabel, marginTop: 24, fontSize: 13, color: '#888' }}>3rd Place</div>
          <MatchSlot match={thirdMatch} color={ROUND_COLORS.third} />
        </div>

        {/* RIGHT SIDE */}
        <div style={{ ...styles.side, flexDirection: 'row-reverse' }}>
          <BracketColumn matches={rightR32} color={ROUND_COLORS.r32} label="R32" slotHeight={BASE_SLOT} connectRight={false} />
          <BracketColumn matches={rightR16} color={ROUND_COLORS.r16} label="R16" slotHeight={BASE_SLOT * 2} connectRight={false} />
          <BracketColumn matches={rightQF} color={ROUND_COLORS.qf} label="QF" slotHeight={BASE_SLOT * 4} connectRight={false} />
          <BracketColumn matches={rightSF} color={ROUND_COLORS.sf} label="SF" slotHeight={BASE_SLOT * 8} />
        </div>
      </div>

      {/* ROUND BUTTONS */}
      <div style={styles.buttons}>
        {!r16 && (
          <RoundButton label="Simulate Round of 16" loading={loadingRound === 'r16'} color={ROUND_COLORS.r16} onClick={() => onReveal('r16')} />
        )}
        {r16 && !qf && (
          <RoundButton label="Simulate Quarterfinals" loading={loadingRound === 'qf'} color={ROUND_COLORS.qf} onClick={() => onReveal('qf')} />
        )}
        {qf && !sf && (
          <RoundButton label="Simulate Semifinals" loading={loadingRound === 'sf'} color={ROUND_COLORS.sf} onClick={() => onReveal('sf')} />
        )}
        {sf && !final && (
          <RoundButton label="Simulate Final" loading={loadingRound === 'final'} color={ROUND_COLORS.final} onClick={() => onReveal('final')} />
        )}
      </div>
    </div>
  )
}

function RoundButton({ label, loading, color, onClick }: { label: string; loading: boolean; color: string; onClick: () => void }) {
  return (
    <button
      style={{ ...styles.btn, background: color }}
      onClick={onClick}
      disabled={loading}
    >
      {loading ? 'Loading...' : label}
    </button>
  )
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    marginTop: 48,
    paddingBottom: 48,
  },
  title: {
    textAlign: 'center',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 24,
  },
  bracket: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
    padding: '0 8px',
    overflow: 'visible',
  },
  side: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: CONNECTOR_W,
    overflow: 'visible',
  },
  center: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
    minWidth: 160,
  },
  centerLabel: {
    fontWeight: 'bold',
    fontSize: 15,
    color: '#333',
    textAlign: 'center',
  },
  buttons: {
    display: 'flex',
    justifyContent: 'center',
    gap: 16,
    marginTop: 32,
  },
  btn: {
    padding: '12px 28px',
    fontSize: 15,
    fontWeight: 'bold',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
  },
}

const colStyles: Record<string, React.CSSProperties> = {
  wrapper: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
    overflow: 'visible',
  },
  label: {
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
}

const slotStyles: Record<string, React.CSSProperties> = {
  empty: {
    border: '2px dashed',
    borderRadius: 6,
    width: 140,
    padding: '4px 0',
    background: '#fafafa',
  },
  emptyRow: {
    height: 18,
    margin: '3px 6px',
    background: '#eee',
    borderRadius: 3,
  },
}

export default TournamentBracket
