from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import SessionLocal
from app.enums import Stage
from app.models import User, UserGroupPick, UserKnockoutPick, RealResult
from app.schemas import UserCreate, UserResponse, GroupPickItem, KnockoutPickItem, RealResultCreate, LeaderboardEntry

router = APIRouter(prefix="/bracket", tags=["bracket"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/users", response_model=UserResponse)
def create_user(data: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.username == data.username).first()
    if existing:
        raise HTTPException(status_code=409, detail="Username already taken")
    user = User(username=data.username)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@router.get("/users/{username}", response_model=UserResponse)
def get_user(username: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == username).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.get("/users/{user_id}/picks")
def get_user_picks(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    group_picks = db.query(UserGroupPick).filter(UserGroupPick.user_id == user_id).all()
    knockout_picks = db.query(UserKnockoutPick).filter(UserKnockoutPick.user_id == user_id).all()
    return {
        "group_picks": [
            {"group_name": p.group_name, "position": p.position, "team_id": p.team_id}
            for p in group_picks
        ],
        "knockout_picks": [
            {"stage": p.stage.value, "match_index": p.match_index, "team_id": p.team_id}
            for p in knockout_picks
        ],
    }

@router.post("/users/{user_id}/group-picks", status_code=201)
def submit_group_picks(user_id: int, picks: List[GroupPickItem], db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    # delete any existing group picks for this user so they can resubmit
    db.query(UserGroupPick).filter(UserGroupPick.user_id == user_id).delete()
    for pick in picks:
        db.add(UserGroupPick(
            user_id=user_id,
            group_name=pick.group_name,
            position=pick.position,
            team_id=pick.team_id,
        ))
    db.commit()
    return {"saved": len(picks)}

@router.post("/users/{user_id}/knockout-picks", status_code=201)
def submit_knockout_picks(user_id: int, picks: List[KnockoutPickItem], db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    db.query(UserKnockoutPick).filter(UserKnockoutPick.user_id == user_id).delete()
    for pick in picks:
        db.add(UserKnockoutPick(
            user_id=user_id,
            stage=pick.stage,
            match_index=pick.match_index,
            team_id=pick.team_id,
        ))
    db.commit()
    return {"saved": len(picks)}

@router.get("/real-results")
def get_real_results(db: Session = Depends(get_db)):
    results = db.query(RealResult).all()
    return [
        {
            "id": r.id,
            "result_type": r.result_type,
            "group_name": r.group_name,
            "position": r.position,
            "stage": r.stage.value if r.stage else None,
            "match_index": r.match_index,
            "team_id": r.team_id,
        }
        for r in results
    ]

@router.post("/real-results", status_code=201)
def submit_real_result(data: RealResultCreate, db: Session = Depends(get_db)):
    result = RealResult(
        result_type=data.result_type,
        group_name=data.group_name,
        position=data.position,
        stage=data.stage,
        match_index=data.match_index,
        team_id=data.team_id,
    )
    db.add(result)
    db.commit()
    return {"ok": True}

@router.get("/leaderboard", response_model=List[LeaderboardEntry])
def get_leaderboard(db: Session = Depends(get_db)):
    GROUP_POINTS = {1: 25, 2: 15, 3: 10}
    KNOCKOUT_POINTS = {
        Stage.ROUND_OF_32: 5,
        Stage.ROUND_OF_16: 10,
        Stage.QUARTERFINALS: 20,
        Stage.SEMIFINALS: 40,
        Stage.FINAL: 80,
    }

    real_group = {
        (r.group_name, r.position): r.team_id
        for r in db.query(RealResult).filter(RealResult.result_type == "group").all()
    }
    real_knockout = {
        (r.stage, r.match_index): r.team_id
        for r in db.query(RealResult).filter(RealResult.result_type == "knockout").all()
    }

    entries = []
    for user in db.query(User).all():
        score = 0
        for pick in db.query(UserGroupPick).filter(UserGroupPick.user_id == user.id).all():
            if real_group.get((pick.group_name, pick.position)) == pick.team_id:
                score += GROUP_POINTS.get(pick.position, 0)
        for pick in db.query(UserKnockoutPick).filter(UserKnockoutPick.user_id == user.id).all():
            if real_knockout.get((pick.stage, pick.match_index)) == pick.team_id:
                score += KNOCKOUT_POINTS.get(pick.stage, 0)
        entries.append(LeaderboardEntry(username=user.username, score=score))

    return sorted(entries, key=lambda e: e.score, reverse=True)