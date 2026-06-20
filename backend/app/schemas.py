from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional
from app.enums import Confederation, Stage

class GroupResponse(BaseModel):
    # id, name
    id: int
    name: str
    model_config = {"from_attributes": True}

class TeamResponse(BaseModel):
    # id, name, confederation, fifa_rank, elo_rating, group_id
    id: int
    name: str
    confederation: Confederation
    fifa_rank: Optional[int]
    elo_rating: float
    group_id: int
    model_config = {"from_attributes": True}

class MatchResponse(BaseModel):
    # id, run_id, stage, home_team_id, away_team_id, home_slot, away_slot, home_score, away_score, winner_id
    id: int
    run_id:int
    stage: Stage
    home_team_id: Optional[int]
    away_team_id: Optional[int]
    home_slot:Optional[str]
    away_slot: Optional[str]
    home_score: Optional[int]
    away_score: Optional[int]
    winner_id: Optional[int]
    model_config = {"from_attributes": True}

class SimulationRunResponse(BaseModel):
    # id, created_at, seed, champion_id
    id: int
    created_at:datetime
    seed: int
    champion_id: Optional[int]
    model_config = {"from_attributes": True}

class SimulationRequest(BaseModel):
    seed: Optional[int] = None

class TeamStanding(BaseModel):
    team_id: int
    name: str
    points: int
    wins: int
    draws: int
    losses: int
    gd: int
    gf: int

class GroupStanding(BaseModel):
    group: str
    teams: list[TeamStanding]

class KnockoutMatch(BaseModel):
    match_number: int
    home_team: str
    away_team: str
    home_score: int
    away_score: int
    winner: str

class UserCreate(BaseModel):
    username: str

class GroupPickItem(BaseModel):
    group_name: str
    position: int
    team_id: int

class KnockoutPickItem(BaseModel):
    stage: Stage 
    match_index: int
    team_id: int

class RealResultCreate(BaseModel):
    result_type: str          # "group" or "knockout"
    group_name: str | None = None    # only for group results
    position: int | None = None      # only for group results (1, 2, or 3)
    stage: Stage | None = None       # only for knockout results
    match_index: int | None = None   # only for knockout results
    team_id: int              # the actual team that won/finished there

class UserResponse(BaseModel):
    id: int
    username: str
    model_config = ConfigDict(from_attributes=True)

class LeaderboardEntry(BaseModel):
    username: str
    score: int


