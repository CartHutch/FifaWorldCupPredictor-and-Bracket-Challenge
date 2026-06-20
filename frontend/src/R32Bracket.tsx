import BracketMatch from './BracketMatch'
import type { KnockoutMatch } from './types'

interface Props {
  matches: KnockoutMatch[]
}

function R32Bracket({ matches }: Props) {
  const left = matches.slice(0, 8)
  const right = matches.slice(8, 16)

  return (
    <div style={styles.wrapper}>
      <h2 style={styles.title}>Round of 32</h2>
      <div style={styles.bracket}>
        <div style={styles.side}>
          {left.map(m => (
            <BracketMatch key={m.match_number} match={m} />
          ))}
        </div>
        <div style={styles.divider} />
        <div style={styles.side}>
          {right.map(m => (
            <BracketMatch key={m.match_number} match={m} />
          ))}
        </div>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    marginTop: 40,
  },
  title: {
    textAlign: 'center',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  bracket: {
    display: 'flex',
    justifyContent: 'center',
    gap: 40,
    alignItems: 'flex-start',
  },
  side: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  divider: {
    width: 2,
    background: '#ccc',
    alignSelf: 'stretch',
  },
}

export default R32Bracket
