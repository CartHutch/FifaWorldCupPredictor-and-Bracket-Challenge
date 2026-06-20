import type { GroupStanding, TeamStanding } from './types'
import { getFlagUrl } from './flags'

interface Props {
  group: GroupStanding
}

function GroupCard({ group }: Props) {
  return (
    <div style={styles.card}>
      <h3 style={styles.title}>Group {group.group}</h3>
      <table style={styles.table}>
        <thead>
          <tr>
            <th style={styles.teamCol}>Team</th>
            <th style={styles.statCol}>W</th>
            <th style={styles.statCol}>D</th>
            <th style={styles.statCol}>L</th>
            <th style={styles.statCol}>GD</th>
            <th style={styles.statCol}>Pts</th>
          </tr>
        </thead>
        <tbody>
          {group.teams.map((t: TeamStanding, i: number) => (
            <tr key={t.team_id} style={i < 2 ? styles.qualified : undefined}>
              <td style={styles.teamCol}>
                {getFlagUrl(t.name) && <img src={getFlagUrl(t.name)} alt="" style={{ marginRight: 4, verticalAlign: 'middle' }} />}
                {t.name}
              </td>
              <td style={styles.statCol}>{t.wins}</td>
              <td style={styles.statCol}>{t.draws}</td>
              <td style={styles.statCol}>{t.losses}</td>
              <td style={styles.statCol}>{t.gd > 0 ? `+${t.gd}` : t.gd}</td>
              <td style={{ ...styles.statCol, fontWeight: 'bold' }}>{t.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    border: '1px solid #ccc',
    borderRadius: 8,
    padding: '12px',
    background: '#fff',
    minWidth: 260,
  },
  title: {
    margin: '0 0 8px 0',
    fontSize: 16,
    fontWeight: 'bold',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: 13,
  },
  teamCol: {
    textAlign: 'left',
    padding: '3px 4px',
  },
  statCol: {
    textAlign: 'center',
    padding: '3px 4px',
    width: 32,
  },
  qualified: {
    background: '#e8f5e9',
  },
}

export default GroupCard
