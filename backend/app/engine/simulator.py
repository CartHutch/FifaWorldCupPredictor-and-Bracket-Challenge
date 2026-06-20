import numpy as np
from datetime import datetime
from sqlalchemy.orm import Session
from app.models import Team, Group, SimulationRun, Match
from app.enums import Stage
from app.engine.elo import simulate_scoreline, win_probability


def _sort_key(stats: dict) -> tuple:
    return (-stats["points"], -stats["gd"], -stats["gf"])


def _play_match(ta: Team, tb: Team, rng: np.random.Generator, knockout: bool = False):
    goals_a, goals_b = simulate_scoreline(ta.elo_rating, tb.elo_rating, rng)

    if goals_a > goals_b:
        winner, loser = ta, tb
    elif goals_b > goals_a:
        winner, loser = tb, ta
    else:
        if knockout:
            p = win_probability(ta.elo_rating, tb.elo_rating)
            if rng.random() < p:
                winner, loser = ta, tb
            else:
                winner, loser = tb, ta
        else:
            winner, loser = None, None

    return goals_a, goals_b, winner, loser


def run_simulation(db: Session, seed: int) -> SimulationRun:
    rng = np.random.default_rng(seed)

    run = SimulationRun(created_at=datetime.utcnow(), seed=seed, champion_id=None)
    db.add(run)
    db.flush()

    teams = {t.id: t for t in db.query(Team).all()}
    groups = {g.id: g for g in db.query(Group).all()}

    group_teams: dict[str, list[Team]] = {}
    for team in teams.values():
        g = groups[team.group_id]
        group_teams.setdefault(g.name, []).append(team)

    # --- Group stage ---
    standings: dict[str, list[dict]] = {}

    for gname, gteams in group_teams.items():
        stats = {t.id: {"team_id": t.id, "points": 0, "gd": 0, "gf": 0} for t in gteams}

        for i in range(len(gteams)):
            for j in range(i + 1, len(gteams)):
                ta, tb = gteams[i], gteams[j]
                goals_a, goals_b, winner, _ = _play_match(ta, tb, rng, knockout=False)

                stats[ta.id]["gd"] += goals_a - goals_b
                stats[ta.id]["gf"] += goals_a
                stats[tb.id]["gd"] += goals_b - goals_a
                stats[tb.id]["gf"] += goals_b

                if winner is ta:
                    stats[ta.id]["points"] += 3
                    winner_id = ta.id
                elif winner is tb:
                    stats[tb.id]["points"] += 3
                    winner_id = tb.id
                else:
                    stats[ta.id]["points"] += 1
                    stats[tb.id]["points"] += 1
                    winner_id = None

                db.add(Match(
                    run_id=run.id,
                    stage=Stage.GROUP_STAGE,
                    home_team_id=ta.id,
                    away_team_id=tb.id,
                    home_slot=None,
                    away_slot=None,
                    home_score=goals_a,
                    away_score=goals_b,
                    winner_id=winner_id,
                ))

        standings[gname] = sorted(stats.values(), key=_sort_key)

    # Build a flat slot_map: slot_name -> team_id
    slot_map: dict[str, int] = {}

    for gname, sorted_teams in standings.items():
        slot_map[f"W:{gname}"] = sorted_teams[0]["team_id"]
        slot_map[f"R:{gname}"] = sorted_teams[1]["team_id"]

    # Best 8 third-place teams ranked T1-T8 (no overlap possible)
    thirds = [(gname, st[2]) for gname, st in standings.items()]
    thirds.sort(key=lambda x: _sort_key(x[1]))
    for i, (_, stats) in enumerate(thirds[:8]):
        slot_map[f"T{i+1}"] = stats["team_id"]

    # --- Round of 32 bracket ---
    r32_slots = [
        ("W:A", "R:C"), ("W:C", "R:A"),
        ("W:B", "R:D"), ("W:D", "R:B"),
        ("W:E", "R:G"), ("W:G", "R:E"),
        ("W:F", "R:H"), ("W:H", "R:F"),
        ("W:I", "R:K"), ("W:K", "R:I"),
        ("W:J", "R:L"), ("W:L", "R:J"),
        ("T1", "T2"), ("T3", "T4"), ("T5", "T6"), ("T7", "T8"),
    ]

    def play_round(slot_pairs, stage) -> tuple[list[int], list[int]]:
        winner_ids, loser_ids = [], []
        for home_slot, away_slot in slot_pairs:
            tid_a = slot_map[home_slot]
            tid_b = slot_map[away_slot]
            ta, tb = teams[tid_a], teams[tid_b]
            goals_a, goals_b, winner, loser = _play_match(ta, tb, rng, knockout=(stage != Stage.GROUP_STAGE))
            winner_ids.append(winner.id)
            loser_ids.append(loser.id if loser else None)

            db.add(Match(
                run_id=run.id,
                stage=stage,
                home_team_id=tid_a,
                away_team_id=tid_b,
                home_slot=home_slot,
                away_slot=away_slot,
                home_score=goals_a,
                away_score=goals_b,
                winner_id=winner.id,
            ))
        return winner_ids, loser_ids

    # Round of 32
    r32_winners, _ = play_round(r32_slots, Stage.ROUND_OF_32)
    for i, wid in enumerate(r32_winners):
        slot_map[f"WR32:{i}"] = wid

    # Round of 16
    r16_slots = [(f"WR32:{2*i}", f"WR32:{2*i+1}") for i in range(8)]
    r16_winners, _ = play_round(r16_slots, Stage.ROUND_OF_16)
    for i, wid in enumerate(r16_winners):
        slot_map[f"WR16:{i}"] = wid

    # Quarterfinals
    qf_slots = [(f"WR16:{2*i}", f"WR16:{2*i+1}") for i in range(4)]
    qf_winners, qf_losers = play_round(qf_slots, Stage.QUARTERFINALS)
    for i, wid in enumerate(qf_winners):
        slot_map[f"WQF:{i}"] = wid
    for i, lid in enumerate(qf_losers):
        slot_map[f"LQF:{i}"] = lid

    # Semifinals
    sf_slots = [(f"WQF:{2*i}", f"WQF:{2*i+1}") for i in range(2)]
    sf_winners, sf_losers = play_round(sf_slots, Stage.SEMIFINALS)
    for i, wid in enumerate(sf_winners):
        slot_map[f"WSF:{i}"] = wid
    for i, lid in enumerate(sf_losers):
        slot_map[f"LSF:{i}"] = lid

    # Third place
    play_round([("LSF:0", "LSF:1")], Stage.THIRD_PLACE)

    # Final
    final_winners, _ = play_round([("WSF:0", "WSF:1")], Stage.FINAL)

    run.champion_id = final_winners[0]
    db.commit()

    return run
