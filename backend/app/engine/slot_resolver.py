class SlotResolver:
    def __init__(self, standings: dict[str, list[dict]]):
        """
        standings: maps group name (e.g. "A") to a list of 4 team dicts sorted 1st-4th.
        Each dict must have: {"team_id": int, "points": int, "gd": int, "gf": int}
        """
        self._standings = standings
        self._qualified_thirds: dict[str, int] = {}  # group -> team_id for best 8 third-place teams
        self._compute_qualified_thirds()

    def _sort_key(self, stats: dict) -> tuple:
        return (-stats["points"], -stats["gd"], -stats["gf"])

    def _compute_qualified_thirds(self):
        thirds = [(group, teams[2]) for group, teams in self._standings.items()]
        thirds.sort(key=lambda x: self._sort_key(x[1]))
        for group, stats in thirds[:8]:
            self._qualified_thirds[group] = stats["team_id"]

    def resolve(self, slot: str) -> int:
        prefix, group_chars = slot.split(":")

        if prefix == "W":
            return self._standings[group_chars][0]["team_id"]

        elif prefix == "R":
            return self._standings[group_chars][1]["team_id"]

        elif prefix == "3":
            # Find the one qualifying 3rd-place team that came from one of these groups
            candidates = [
                (g, self._qualified_thirds[g])
                for g in group_chars
                if g in self._qualified_thirds
            ]
            if not candidates:
                raise ValueError(f"No qualified 3rd-place team found for slot '{slot}'")
            # Return the strongest candidate
            best = min(candidates, key=lambda x: self._sort_key(self._standings[x[0]][2]))
            return best[1]

        else:
            raise ValueError(f"Unknown slot prefix '{prefix}' in slot '{slot}'")
