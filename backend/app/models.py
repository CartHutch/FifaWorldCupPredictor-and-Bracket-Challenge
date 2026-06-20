from sqlalchemy import Column, Integer, String, Float, ForeignKey, Enum, DateTime
from sqlalchemy.orm import declarative_base
from app.enums import Confederation, Stage

Base = declarative_base()

class Group(Base):
    __tablename__ = "groups"

    id= Column(Integer, primary_key = True)
    name = Column(String, nullable = False)

class Team(Base):
    __tablename__ = "team"
    id = Column(Integer, primary_key = True)
    name = Column(String, nullable = False)
    confederation = Column(Enum(Confederation), nullable = False)
    fifa_rank = Column(Integer, nullable = True)
    elo_rating =  Column(Float, nullable = False)
    group_id = Column(Integer, ForeignKey("groups.id"), nullable = False)

class SimulationRun(Base):
    __tablename__ = "simulation_runs"
    id = Column(Integer, primary_key = True)
    created_at = Column(DateTime, nullable = False)
    seed = Column(Integer, nullable = False)
    champion_id = Column(Integer, ForeignKey("team.id"), nullable = True)

class Match(Base):
    __tablename__ = "matches"
    id = Column(Integer, primary_key = True)
    run_id = Column(Integer, ForeignKey("simulation_runs.id"), nullable = False)
    stage = Column(Enum(Stage), nullable = False)
    home_team_id = Column(Integer, ForeignKey("team.id"), nullable = True)
    away_team_id = Column(Integer, ForeignKey("team.id"), nullable = True)
    home_slot = Column(String, nullable = True)
    away_slot = Column(String, nullable = True)
    home_score = Column(Integer, nullable = True)
    away_score = Column(Integer, nullable = True)
    winner_id = Column(Integer, ForeignKey("team.id"), nullable = True)

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key = True)
    username = Column(String, unique=True, nullable=False)

class UserGroupPick(Base):
    __tablename__ = "user_group_picks"
    id = Column(Integer, primary_key = True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable = False)
    group_name = Column(String, nullable = False)
    position = Column(Integer, nullable = False)
    team_id = Column(Integer, ForeignKey("team.id"), nullable = False)

class UserKnockoutPick(Base):
    __tablename__ = "user_knockout_picks"
    id = Column(Integer, primary_key = True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable = False)
    stage = Column(Enum(Stage), nullable = False)
    match_index = Column(Integer, nullable = False)
    team_id = Column(Integer, ForeignKey("team.id"), nullable = False)

class RealResult(Base):
    __tablename__ = "real_result"
    id = Column(Integer, primary_key = True)
    result_type = Column(String, nullable = False)
    group_name = Column(String, nullable = True)
    position = Column(Integer, nullable = True)
    stage = Column(Enum(Stage), nullable = True)
    match_index = Column(Integer, nullable = True)
    team_id = Column(Integer, ForeignKey("team.id"), nullable = False)
