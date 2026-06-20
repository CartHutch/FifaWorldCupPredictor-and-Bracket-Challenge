# FIFA World Cup 2026 Predictor — Project Context

## Overview
A full-stack web app that simulates the 2026 FIFA World Cup using an ELO-based prediction engine. The user can simulate the full tournament and view results in a bracket-style UI. Supports Monte Carlo-style repeated simulation to compute win probabilities for each team.

## Collaboration Style
The user does the main coding. Claude's role is to explain architecture, scaffold when asked, and review code. Do not write implementations unprompted.

---

## Tech Stack

### Backend
- **Language:** Python 3.13
- **Framework:** FastAPI
- **ORM:** SQLAlchemy 2.0
- **Database:** PostgreSQL (local, database name: `worldcup`)
- **Migrations:** Alembic (installed, not yet used — tables created via `Base.metadata.create_all`)
- **Math/Simulation:** NumPy (Poisson sampling for scorelines)
- **Other:** `python-dotenv`, `psycopg2-binary`, `uvicorn`, `pydantic v2`

### Frontend
- **Language:** TypeScript
- **Framework:** React (via Vite)
- **Styling:** Inline styles (no CSS framework yet)

---

## Project Structure

```
FifaWorldCupPredictor/
├── .gitignore
├── PROJECT_CONTEXT.md          ← this file
├── backend/
│   ├── .env                    ← DATABASE_URL (not committed)
│   ├── requirements.txt
│   ├── venv/
│   ├── app/
│   │   ├── main.py             ← FastAPI app entry point
│   │   ├── database.py         ← SQLAlchemy engine + SessionLocal
│   │   ├── models.py           ← SQLAlchemy ORM models
│   │   ├── enums.py            ← Confederation + Stage enums
│   │   ├── schemas.py          ← Pydantic request/response schemas
│   │   ├── engine/
│   │   │   ├── elo.py          ← ELO math: win probability, expected goals, scoreline sampling
│   │   │   ├── simulator.py    ← Full tournament simulation logic
│   │   │   └── slot_resolver.py ← Resolves bracket slot strings (W:A, R:B, T1-T8) to team IDs
│   │   ├── routers/
│   │   │   ├── teams.py        ← GET /teams/, GET /teams/{id}
│   │   │   └── predictions.py  ← POST /simulate, GET /runs/{id}, GET /runs/{id}/groups, GET /runs/{id}/round-of-32
│   │   └── seed/
│   │       ├── data.py         ← All 48 teams + 12 groups (hardcoded from Dec 2025 draw)
│   │       └── seed.py         ← Seeds groups and teams into the database
│   └── tests/
│       └── test_slot_resolver.py ← pytest tests for slot resolver
└── frontend/
    ├── src/
    │   ├── main.tsx            ← React entry point
    │   ├── App.tsx             ← Main component: group grid + simulate button
    │   ├── GroupCard.tsx       ← Single group card with standings table
    │   └── types.ts            ← TypeScript interfaces (Team, GroupStanding, etc.)
    └── ...vite config etc.
```

---

## Database Schema

### `groups`
| Column | Type    |
|--------|---------|
| id     | Integer PK |
| name   | String (A–L) |

### `teams`
| Column        | Type    |
|---------------|---------|
| id            | Integer PK |
| name          | String |
| confederation | Enum (UEFA, CONMEBOL, CONCACAF, CAF, AFC, OFC) |
| fifa_rank     | Integer (nullable) |
| elo_rating    | Float |
| group_id      | FK → groups |

### `simulation_runs`
| Column      | Type    |
|-------------|---------|
| id          | Integer PK |
| created_at  | DateTime |
| seed        | Integer |
| champion_id | FK → teams (nullable) |

### `matches`
| Column        | Type    |
|---------------|---------|
| id            | Integer PK |
| run_id        | FK → simulation_runs |
| stage         | Enum (group_stage, round_of_32, round_of_16, quarterfinals, semifinals, third_place, final) |
| home_team_id  | FK → teams (nullable) |
| away_team_id  | FK → teams (nullable) |
| home_slot     | String (nullable) |
| away_slot     | String (nullable) |
| home_score    | Integer (nullable) |
| away_score    | Integer (nullable) |
| winner_id     | FK → teams (nullable) |

---

## Tournament Format (2026 — 48 teams)
- 12 groups (A–L) of 4 teams
- 72 group-stage matches (round-robin within each group)
- Top 2 from each group (24) + best 8 third-place teams = 32 advance
- Knockout: Round of 32 → R16 → QF → SF → 3rd place + Final
- Group tiebreakers: Points → GD → GF
- Knockouts: draws resolved by weighted coin flip (simulating penalties)

## The 12 Groups
- A: Mexico, South Africa, Korea Republic, Czechia
- B: Canada, Bosnia and Herzegovina, Qatar, Switzerland
- C: Brazil, Morocco, Haiti, Scotland
- D: United States, Paraguay, Australia, Türkiye
- E: Germany, Curaçao, Ivory Coast, Ecuador
- F: Netherlands, Japan, Sweden, Tunisia
- G: Belgium, Egypt, Iran, New Zealand
- H: Spain, Cape Verde, Saudi Arabia, Uruguay
- I: France, Senegal, Iraq, Norway
- J: Argentina, Algeria, Austria, Jordan
- K: Portugal, DR Congo, Uzbekistan, Colombia
- L: England, Croatia, Ghana, Panama

---

## Prediction Engine

### ELO System (`engine/elo.py`)
- `win_probability(elo_a, elo_b)` → standard ELO formula: `1 / (1 + 10^((elo_b - elo_a) / 400))`
- `expected_goals(elo_a, elo_b)` → scales a base rate of 1.3 goals by win probability ratio
- `simulate_scoreline(elo_a, elo_b, rng)` → Poisson samples goals for each team using NumPy

### Slot Resolver (`engine/slot_resolver.py`)
Resolves bracket position strings to team IDs:
- `W:A` → winner of group A
- `R:A` → runner-up of group A
- `T1`–`T8` → best 8 third-place teams ranked by points/GD/GF

### Simulator (`engine/simulator.py`)
1. Runs full round-robin group stage (72 matches), records all results
2. Builds a flat `slot_map` (slot string → team_id)
3. Best 8 third-place teams assigned T1–T8 (avoids double-assignment bug)
4. Runs R32 → R16 → QF → SF → 3rd place → Final using `slot_map`
5. Commits all 104 matches + champion to the database

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/teams/` | All 48 teams |
| GET | `/teams/{id}` | Single team |
| POST | `/predictions/simulate` | Run a full simulation (optional seed) |
| GET | `/predictions/runs/{id}` | Get a simulation run |
| GET | `/predictions/runs/{id}/groups` | Group stage standings for a run |
| GET | `/predictions/runs/{id}/round-of-32` | Round of 32 results for a run |
| GET | `/predictions/runs/{id}/round-of-16` | Round of 16 results for a run |
| GET | `/predictions/runs/{id}/quarterfinals` | Quarterfinal results for a run |
| GET | `/predictions/runs/{id}/semifinals` | Semifinal results for a run |
| GET | `/predictions/runs/{id}/final` | Final + 3rd place results for a run |

---

## Frontend (current state)
- Page loads → fetches all teams, shows 12 group cards in a 4×3 grid
- Each group card shows team names (pre-sim) or standings with W/D/L/GD/Pts (post-sim)
- Top 2 teams in each group highlighted green after simulation
- "Simulate Group Stage" button runs the full tournament simulation, updates group cards, and auto-scrolls to bracket
- Full tournament bracket appears below group stage — fills in round by round:
  - R32 (black) revealed immediately after group stage
  - "Simulate Round of 16" → red boxes fill in
  - "Simulate Quarterfinals" → green boxes fill in
  - "Simulate Semifinals" → blue boxes fill in
  - "Simulate Final" → orange final + purple 3rd place fill in
- Champion name only shown after Final is revealed
- Bracket cards are compact (140px wide) to fit on screen without horizontal scrolling
- Country flags displayed via `flagcdn.com` images in both group cards and bracket matches (`src/flags.ts` maps team names to ISO codes)
- Connecting lines between bracket rounds using CSS `BracketPair` technique — slot heights double each round so match centers align across columns

## Full Bracket UI (built)

### Design (from user sketch)
A full tournament bracket that fills in from outside inward, one round at a time:
- **Black boxes** = Round of 32 (revealed first)
- **Red boxes** = Round of 16 (revealed after "Simulate Round of 16" button)
- **Green boxes** = Quarterfinals
- **Blue boxes** = Semifinals
- **Yellow box** = Final (center)
- **Pink box** = 3rd place match (below final)

Left side (8 R32 matches) flows right → inward. Right side (8 R32 matches) flows left → inward. Both sides meet in the center for the final.

### Approach
- **All at once + reveal**: Full tournament is simulated in one shot. Each subsequent round button just fetches already-stored results and fills in the next column of brackets. No re-simulation needed.
- After group stage simulates, page auto-scrolls to the bracket view.
- Each round has its own "Simulate [Round]" button that appears only after the previous round is revealed.

### New backend endpoints needed
- `GET /predictions/runs/{id}/round-of-16`
- `GET /predictions/runs/{id}/quarterfinals`
- `GET /predictions/runs/{id}/semifinals`
- `GET /predictions/runs/{id}/final` (returns both final + 3rd place match)

### New frontend components needed
- `TournamentBracket.tsx` — full bracket shell with all round columns
- `BracketColumn.tsx` — one round's worth of match slots
- Update `BracketMatch.tsx` — reuse for all rounds
- Update `App.tsx` — manage which rounds are revealed, auto-scroll after group stage

---

---

## Pick Your Bracket Feature (complete)

A second page where users submit their own tournament predictions and compete on a leaderboard. The simulator stays untouched.

### Navigation
- React Router (`react-router-dom`): `/` = Simulator, `/bracket` = Pick Your Bracket, `/leaderboard` = Leaderboard
- Nav bar at top of every page with all three tabs, active tab highlighted

### User Flow
1. Enter username → existing users go to bracket view (score + picks); new users go to bracket creation
2. **Group picks**: pick 1st, 2nd, 3rd for each of 12 groups (36 total picks)
3. **Third-place assignment**: assign 8 qualifying third-place teams to their conditional R32 slots
4. **Knockout bracket**: click through R32 → Final picking match winners; winners auto-advance
5. As real results come in (admin POSTs to `/bracket/real-results`), scores update automatically
6. Leaderboard shows all users ranked by score with a Refresh button

### Scoring (ESPN-style, perfect bracket = 1000 pts)
| Pick | Points |
|------|--------|
| Correct group winner | 25 pts |
| Correct group runner-up | 15 pts |
| Correct group 3rd place | 10 pts |
| Correct R32 pick | 5 pts |
| Correct R16 pick | 10 pts |
| Correct QF pick | 20 pts |
| Correct SF pick | 40 pts |
| Correct champion | 80 pts |

### Database Models (in `models.py`)
- `User` — id, username (unique)
- `UserGroupPick` — user_id, group_name, position (1/2/3), team_id
- `UserKnockoutPick` — user_id, stage (Stage enum), match_index, team_id
- `RealResult` — result_type ("group"/"knockout"), group_name (nullable), position (nullable), stage (nullable), match_index (nullable), team_id

### API Endpoints (`/bracket/` router)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/bracket/users` | Create a new user |
| GET | `/bracket/users/{username}` | Look up user by username (used for returning user sign-in) |
| GET | `/bracket/users/{user_id}/picks` | Get all of a user's picks (group + knockout) |
| POST | `/bracket/users/{user_id}/group-picks` | Submit group stage picks |
| POST | `/bracket/users/{user_id}/knockout-picks` | Submit knockout picks |
| POST | `/bracket/real-results` | Enter actual match results (admin) |
| GET | `/bracket/leaderboard` | Get all users ranked by score |

### Important implementation notes
- `Stage` enum uses UPPERCASE member names (`Stage.ROUND_OF_32`, `Stage.FINAL`, etc.) — values are lowercase strings. The leaderboard `KNOCKOUT_POINTS` dict must use the enum members, not the string values.
- `GET /users/{username}` vs `GET /users/{user_id}/picks` — no routing conflict; the `/picks` suffix makes them distinct paths.
- Knockout picks cascade-reset: changing a pick in round N clears all downstream picks in rounds N+1 through Final so the bracket stays consistent.
- R32 third-place slots use official FIFA 2026 conditional notation (e.g. `3ABCDF` = 3rd from one of groups A,B,C,D,F). The 8 slot definitions are hardcoded in `KnockoutPicker.tsx`.

### Frontend files
| File | Purpose |
|------|---------|
| `BracketPage.tsx` | Entry point: username input → detects new vs returning user |
| `GroupPicker.tsx` | Group stage picking UI (12 groups, gold/silver/bronze) |
| `KnockoutPicker.tsx` | Phase 1: assign 8 third-place slots; Phase 2: full interactive bracket |
| `BracketView.tsx` | Read-only view of a returning user's picks + score + leaderboard rank |
| `Leaderboard.tsx` | Full leaderboard table at `/leaderboard` |

### Build Status
- [x] Models, schemas, router — all complete
- [x] React Router + nav bar (Simulator / Pick Bracket / Leaderboard tabs)
- [x] Username entry with new vs returning user detection
- [x] `GroupPicker.tsx` — 12 group cards, click-to-rank, submit 36 picks
- [x] `KnockoutPicker.tsx` — third-place assignment phase + full interactive bracket
- [x] `BracketView.tsx` — returning user bracket view with score banner and picks display
- [x] `Leaderboard.tsx` — ranked leaderboard table with Refresh button

---

## What to Build Next

### Possible next features
- **Admin results UI** — a simple protected page to enter real match results without hitting the API manually
- **Score breakdown** — show per-round breakdown in BracketView (group pts vs knockout pts)
- **Correct pick highlighting** — once real results exist, highlight correct/incorrect picks green/red in BracketView

### Medium term
- **Monte Carlo mode** — run N simulations, show each team's win % as a probability bar
- Better styling (CSS framework or Tailwind)
- Mobile-friendly layout

### Possible v2 features
- Live FIFA ranking scraper to keep ELO ratings current
- Per-team historical avg goals scored as individual base rates (instead of shared 1.3)
- Alembic migrations instead of `create_all`

---

## Running the Project

### Backend
```bash
cd backend
venv\Scripts\activate
uvicorn app.main:app --reload
```
API available at `http://localhost:8000`  
Interactive docs at `http://localhost:8000/docs`

### Seed the database (first time only)
```bash
cd backend
venv\Scripts\activate
python -m app.seed.seed
```

### Frontend
```bash
cd frontend
npm run dev
```
UI available at `http://localhost:5173`

### Tests
```bash
cd backend
venv\Scripts\activate
python -m pytest tests/ -v
```
