import math
import numpy as np

def win_probability(elo_a: float, elo_b: float):
    return 1/(1+10**((elo_b - elo_a)/ 400))


def expected_goals(elo_a: float, elo_b:float):
    p = win_probability(elo_a, elo_b)
    lambda_a = 1.3 * (p / 0.5)
    lambda_b = 1.3 * ((1 - p) / 0.5)
    return lambda_a, lambda_b

def simulate_scoreline(elo_a: float, elo_b: float, rng: np.random.Generator) -> tuple[int, int]:
    lambda_a, lambda_b = expected_goals(elo_a, elo_b)
    goals_a = int(rng.poisson(lambda_a))
    goals_b = int(rng.poisson(lambda_b))
    return goals_a, goals_b
