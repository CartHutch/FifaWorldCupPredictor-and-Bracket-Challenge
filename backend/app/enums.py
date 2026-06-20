import enum

class Confederation(enum.Enum):
    UEFA = "UEFA"
    CONMEBOL = "CONMEBOL"
    CONCACAF = "CONCACAF"
    CAF = "CAF"
    AFC = "AFC"
    OFC = "OFC"

class Stage(enum.Enum):
    GROUP_STAGE = "group_stage"
    ROUND_OF_32 = "round_of_32"
    ROUND_OF_16 = "round_of_16"
    QUARTERFINALS= "quarterfinals"
    SEMIFINALS = "semifinals"
    THIRD_PLACE = "third_place"
    FINAL= "final"