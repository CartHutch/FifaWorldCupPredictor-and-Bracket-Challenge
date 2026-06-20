import type { KnockoutMatch } from './types'
import { getFlagUrl } from './flags'

interface Props {
  match: KnockoutMatch
  borderColor?: string
}

function BracketMatch({ match, borderColor = '#333' }: Props) {
  const homeWon = match.winner === match.home_team
  const awayWon = match.winner === match.away_team

  return (
    <div style={{ ...styles.card, borderColor }}>
      <div style={{ ...styles.team, ...(homeWon ? styles.winner : styles.loser) }}>
        <span style={styles.name}>
          {getFlagUrl(match.home_team) && <img src={getFlagUrl(match.home_team)} alt="" style={{ marginRight: 3, verticalAlign: 'middle' }} />}
          {match.home_team}
        </span>
        <span style={styles.score}>{match.home_score}</span>
      </div>
      <div style={{ ...styles.team, ...(awayWon ? styles.winner : styles.loser) }}>
        <span style={styles.name}>
          {getFlagUrl(match.away_team) && <img src={getFlagUrl(match.away_team)} alt="" style={{ marginRight: 3, verticalAlign: 'middle' }} />}
          {match.away_team}
        </span>
        <span style={styles.score}>{match.away_score}</span>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    border: '2px solid',
    borderRadius: 6,
    overflow: 'hidden',
    background: '#fff',
    width: 140,
  },
  team: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '3px 6px',
    fontSize: 11,
  },
  winner: {
    background: '#e8f5e9',
    fontWeight: 'bold',
  },
  loser: {
    background: '#fff',
    color: '#999',
  },
  name: {
    flex: 1,
    marginRight: 8,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  score: {
    fontWeight: 'bold',
    minWidth: 16,
    textAlign: 'right',
  },
}

export default BracketMatch
