import pytest
from app.engine.slot_resolver import SlotResolver

def make_team(team_id, points, gd, gf):
    return {"team_id": team_id, "points": points, "gd": gd, "gf": gf}

# 12 groups, each with 4 teams sorted 1st-4th
# Third-place points are staggered so groups A-H have the best 8 third-place teams
fake_standings = {
    "A": [make_team(1, 9, 5, 7), make_team(2, 6, 1, 4), make_team(3, 4, 1, 3), make_team(4, 0, -7, 0)],
    "B": [make_team(5, 9, 4, 6), make_team(6, 6, 2, 5), make_team(7, 4, 0, 3), make_team(8, 0, -6, 1)],
    "C": [make_team(9, 9, 6, 8), make_team(10, 6, 1, 4), make_team(11, 4, -1, 2), make_team(12, 0, -6, 0)],
    "D": [make_team(13, 9, 3, 5), make_team(14, 6, 1, 4), make_team(15, 4, -1, 2), make_team(16, 0, -3, 1)],
    "E": [make_team(17, 9, 5, 7), make_team(18, 4, 2, 4), make_team(19, 4, -1, 3), make_team(20, 0, -6, 0)],
    "F": [make_team(21, 9, 4, 6), make_team(22, 6, 1, 3), make_team(23, 4, -1, 2), make_team(24, 0, -4, 0)],
    "G": [make_team(25, 9, 5, 6), make_team(26, 6, 2, 4), make_team(27, 4, -2, 2), make_team(28, 0, -5, 0)],
    "H": [make_team(29, 9, 3, 5), make_team(30, 6, 1, 3), make_team(31, 4, -1, 2), make_team(32, 0, -3, 0)],
    # Groups I-L have weaker 3rd-place teams (3 points) — these 4 won't qualify
    "I": [make_team(33, 9, 4, 6), make_team(34, 6, 1, 4), make_team(35, 3, -2, 2), make_team(36, 0, -3, 0)],
    "J": [make_team(37, 9, 5, 7), make_team(38, 6, 2, 4), make_team(39, 3, -3, 1), make_team(40, 0, -4, 0)],
    "K": [make_team(41, 9, 4, 6), make_team(42, 6, 1, 3), make_team(43, 3, -2, 2), make_team(44, 0, -3, 0)],
    "L": [make_team(45, 9, 6, 8), make_team(46, 6, 1, 4), make_team(47, 3, -3, 1), make_team(48, 0, -4, 0)],
}

@pytest.fixture
def resolver():
    return SlotResolver(fake_standings)


def test_winner(resolver):
    assert resolver.resolve("W:A") == 1
    assert resolver.resolve("W:L") == 45

def test_runner_up(resolver):
    assert resolver.resolve("R:A") == 2
    assert resolver.resolve("R:L") == 46

def test_third_place_returns_qualifying_team(resolver):
    # Groups A-H have 4-point 3rd-place teams, all qualify
    # 3:AB should return the better of team 3 (4pts, gd=1) and team 7 (4pts, gd=0) → team 3
    result = resolver.resolve("3:AB")
    assert result == 3

def test_third_place_non_qualifying_group_ignored(resolver):
    # Group I's 3rd place (team 35, 3pts) did not qualify
    # 3:I should raise since no qualifying team from group I
    with pytest.raises(ValueError):
        resolver.resolve("3:I")

def test_bad_prefix_raises(resolver):
    with pytest.raises(ValueError):
        resolver.resolve("X:A")
