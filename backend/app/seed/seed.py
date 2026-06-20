from app.database import SessionLocal
from app.models import Group, Team
from app.seed.data import GROUPS, TEAMS
from app.enums import Confederation

def seed():
    db = SessionLocal()

    group_map = {}
    for name in GROUPS:
        g = Group(name=name)
        db.add(g)
        db.flush()
        group_map[name] = g.id
    
    
    for td in TEAMS:
        t = Team(
            name=td["name"],
            confederation=Confederation[td["confederation"]],
            fifa_rank=td["fifa_rank"],
            elo_rating=td["elo_rating"],
            group_id=group_map[td["group"]],
        )
        db.add(t)
    db.commit()
    db.close()

if __name__ == "__main__":
    seed()

