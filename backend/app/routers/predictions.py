import random
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app.models import SimulationRun, Match, Team, Group
from app.enums import Stage
from app.engine.simulator import run_simulation
from app.schemas import SimulationRunResponse, SimulationRequest, GroupStanding, TeamStanding, KnockoutMatch


router = APIRouter(prefix="/predictions", tags=["predictions"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/simulate", response_model = SimulationRunResponse)
def simulate(req: SimulationRequest, db: Session = Depends(get_db)):
    if(req.seed == None):
        seed = random.randint(0, 2**31)
    else:
        seed = req.seed
    return run_simulation(db,seed)

    

@router.get("/runs/{run_id}", response_model=SimulationRunResponse)
def get_run(run_id: int, db: Session = Depends(get_db)):
    run = db.query(SimulationRun).filter(SimulationRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    return run


@router.get("/runs/{run_id}/groups", response_model=list[GroupStanding])
def get_group_standings(run_id: int, db: Session = Depends(get_db)):
    run = db.query(SimulationRun).filter(SimulationRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    matches = db.query(Match).filter(
        Match.run_id == run_id,
        Match.stage == Stage.GROUP_STAGE,
    ).all()

    teams = {t.id: t for t in db.query(Team).all()}
    groups = {g.id: g for g in db.query(Group).all()}

    # Build empty stats for every team
    stats: dict[int, dict] = {
        t.id: {"wins": 0, "draws": 0, "losses": 0, "gd": 0, "gf": 0}
        for t in teams.values()
    }

    for m in matches:
        ha, hb = m.home_score, m.away_score
        hid, aid = m.home_team_id, m.away_team_id

        stats[hid]["gf"] += ha
        stats[hid]["gd"] += ha - hb
        stats[aid]["gf"] += hb
        stats[aid]["gd"] += hb - ha

        if ha > hb:
            stats[hid]["wins"] += 1
            stats[aid]["losses"] += 1
        elif hb > ha:
            stats[aid]["wins"] += 1
            stats[hid]["losses"] += 1
        else:
            stats[hid]["draws"] += 1
            stats[aid]["draws"] += 1

    # Group teams by group name
    group_map: dict[str, list] = {}
    for team in teams.values():
        gname = groups[team.group_id].name
        s = stats[team.id]
        points = s["wins"] * 3 + s["draws"]
        group_map.setdefault(gname, []).append(TeamStanding(
            team_id=team.id,
            name=team.name,
            points=points,
            wins=s["wins"],
            draws=s["draws"],
            losses=s["losses"],
            gd=s["gd"],
            gf=s["gf"],
        ))

    # Sort each group by points, then GD, then GF
    result = []
    for gname in sorted(group_map.keys()):
        sorted_teams = sorted(
            group_map[gname],
            key=lambda t: (-t.points, -t.gd, -t.gf)
        )
        result.append(GroupStanding(group=gname, teams=sorted_teams))

    return result


def _knockout_matches(run_id: int, stage: Stage, db: Session) -> list[KnockoutMatch]:
    matches = db.query(Match).filter(
        Match.run_id == run_id,
        Match.stage == stage,
    ).order_by(Match.id).all()
    teams = {t.id: t for t in db.query(Team).all()}
    return [
        KnockoutMatch(
            match_number=i + 1,
            home_team=teams[m.home_team_id].name,
            away_team=teams[m.away_team_id].name,
            home_score=m.home_score,
            away_score=m.away_score,
            winner=teams[m.winner_id].name,
        )
        for i, m in enumerate(matches)
    ]


@router.get("/runs/{run_id}/round-of-16", response_model=list[KnockoutMatch])
def get_round_of_16(run_id: int, db: Session = Depends(get_db)):
    if not db.query(SimulationRun).filter(SimulationRun.id == run_id).first():
        raise HTTPException(status_code=404, detail="Run not found")
    return _knockout_matches(run_id, Stage.ROUND_OF_16, db)


@router.get("/runs/{run_id}/quarterfinals", response_model=list[KnockoutMatch])
def get_quarterfinals(run_id: int, db: Session = Depends(get_db)):
    if not db.query(SimulationRun).filter(SimulationRun.id == run_id).first():
        raise HTTPException(status_code=404, detail="Run not found")
    return _knockout_matches(run_id, Stage.QUARTERFINALS, db)


@router.get("/runs/{run_id}/semifinals", response_model=list[KnockoutMatch])
def get_semifinals(run_id: int, db: Session = Depends(get_db)):
    if not db.query(SimulationRun).filter(SimulationRun.id == run_id).first():
        raise HTTPException(status_code=404, detail="Run not found")
    return _knockout_matches(run_id, Stage.SEMIFINALS, db)


@router.get("/runs/{run_id}/final", response_model=list[KnockoutMatch])
def get_final(run_id: int, db: Session = Depends(get_db)):
    if not db.query(SimulationRun).filter(SimulationRun.id == run_id).first():
        raise HTTPException(status_code=404, detail="Run not found")
    final = _knockout_matches(run_id, Stage.FINAL, db)
    third = _knockout_matches(run_id, Stage.THIRD_PLACE, db)
    return final + third


@router.get("/runs/{run_id}/round-of-32", response_model=list[KnockoutMatch])
def get_round_of_32(run_id: int, db: Session = Depends(get_db)):
    run = db.query(SimulationRun).filter(SimulationRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    matches = db.query(Match).filter(
        Match.run_id == run_id,
        Match.stage == Stage.ROUND_OF_32,
    ).order_by(Match.id).all()

    teams = {t.id: t for t in db.query(Team).all()}

    result = []
    for i, m in enumerate(matches):
        result.append(KnockoutMatch(
            match_number=i + 1,
            home_team=teams[m.home_team_id].name,
            away_team=teams[m.away_team_id].name,
            home_score=m.home_score,
            away_score=m.away_score,
            winner=teams[m.winner_id].name,
        ))

    return result



    


