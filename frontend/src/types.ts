export interface TeamStanding {
  team_id: number
  name: string
  points: number
  wins: number
  draws: number
  losses: number
  gd: number
  gf: number
}

export interface GroupStanding {
  group: string
  teams: TeamStanding[]
}

export interface KnockoutMatch {
  match_number: number
  home_team: string
  away_team: string
  home_score: number
  away_score: number
  winner: string
}

export interface Team {
  id: number
  name: string
  confederation: string
  fifa_rank: number | null
  elo_rating: number
  group_id: number
}
