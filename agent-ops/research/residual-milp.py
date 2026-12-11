"""Independent robust MILP baseline, SciPy/HiGHS. JSON-lines worker, no network.

All binaries and constraints are rebuilt per snapshot. No planner decisions or
production feasibility functions are used. Three solves implement lexicographic
progress / review cost / effort without numerically unsafe giant weights.
"""
import itertools
import json
import os
import platform
import sys
import time

import numpy as np
import scipy
from scipy.optimize import Bounds, LinearConstraint, milp
from residual_wire import hashed, CANONICAL_VERSION


def authorized(w, a):
    keys = sorted(set(a["evidenceKeys"] + [g["key"] for g in a["guards"]]))
    disclosure = {"version": w["version"], "workflowId": w["id"], "epoch": w["authority"]["epoch"],
        "action": {k: a[k] for k in ["id", "effect", "evidenceKeys", "guards", "requires", "anyOf", "uses", "goals"]},
        "evidence": {k: {"value": w["facts"][k]} if k in w["facts"] else {"missing": True} for k in keys},
        "limits": [{"id": r["id"], "limit": r["limit"]} for r in w["resources"] if r["id"] in a["uses"]],
        "mutex": [m for m in w["mutex"] if a["id"] in m["actions"]]}
    g = a["grant"]
    return bool(w["authority"]["active"] and g and g["reviewer"] and not g["consumed"]
        and g["epoch"] == w["authority"]["epoch"] and g["expiresAt"] > w["now"] and g["binding"] == hashed(disclosure))


def solve(w):
    deadline = time.perf_counter() + int(os.environ.get("RESIDUAL_SOLVER_TIMEOUT_MS", "15000")) / 1000
    actions, reviews, goals = w["actions"], w["reviews"], w["goals"]
    n, p, q = len(actions), len(reviews), len(goals)
    variables = n + p + q
    index = {a["id"]: i for i, a in enumerate(actions)}
    rows, lower, upper = [], [], []

    def constraint(terms, lo=-np.inf, hi=np.inf):
        row = np.zeros(variables)
        for i, value in terms:
            row[i] += value
        rows.append(row)
        lower.append(lo)
        upper.append(hi)

    for i, a in enumerate(actions):
        eligible = w["authority"]["active"] and a["enabled"] and all(k in w["facts"] for k in a["evidenceKeys"])
        eligible = eligible and all(g["key"] in w["facts"] and hashed(w["facts"][g["key"]]) == hashed(g["value"]) for g in a["guards"])
        eligible = eligible and not any(h["actionId"] == a["id"] and h["status"] != "no_effect" for h in w["history"])
        if not eligible:
            constraint([(i, 1)], hi=0)
        if not authorized(w, a):
            if not a["reviewable"]:
                constraint([(i, 1)], hi=0)
            else:
                constraint([(i, 1)] + [(n+j, -1) for j, r in enumerate(reviews) if a["id"] in r["actions"]], hi=0)

    confirmed = [h for h in w["history"] if h["status"] == "confirmed"]
    unknown = [h for h in w["history"] if h["status"] == "unknown"]
    old_goals = set(g for h in confirmed for g in h["goals"])
    for choices in itertools.product([False, True], repeat=len(unknown)):
        events = confirmed + [h for h, yes in zip(unknown, choices) if yes]
        done = {h["actionId"] for h in events}
        present_goals = {g for h in events for g in h["goals"]}
        for i, a in enumerate(actions):
            for parent in a["requires"]:
                constraint([(i, 1), (index[parent], -1)], hi=int(parent in done))
            if a["anyOf"]:
                constraint([(i, 1)] + [(index[parent], -1) for parent in a["anyOf"]],
                    hi=sum(parent in done for parent in a["anyOf"]))
        for resource in w["resources"]:
            key = resource["id"]
            constraint([(i, a["uses"].get(key, 0)) for i, a in enumerate(actions)],
                hi=resource["limit"] - resource["used"] - sum(h["uses"].get(key, 0) for h in events))
        for group in w["mutex"]:
            constraint([(index[a], 1) for a in group["actions"]], hi=1 - sum(a in done for a in group["actions"]))
        for k, goal in enumerate(goals):
            constraint([(n+p+k, 1)] + [(i, -1) for i, a in enumerate(actions) if goal["id"] in a["goals"]],
                hi=int(goal["id"] in present_goals))

    progress = np.array([0.] * (n+p) + [float(g["weight"]) if g["id"] not in old_goals else 0. for g in goals])
    review = np.array([0.] * n + [float(r["cost"]) for r in reviews] + [0.] * q)
    effort = np.array([float(a["effort"]) for a in actions] + [0.] * (p+q))
    solution = None
    for objective in [-progress, review, effort]:
        remaining = deadline - time.perf_counter()
        if remaining <= 0:
            return {"status": "hold", "optimal": False, "reason": "MILP total deadline reached"}
        result = milp(objective, integrality=np.ones(variables), bounds=Bounds(np.zeros(variables), np.ones(variables)),
            constraints=LinearConstraint(np.array(rows), np.array(lower), np.array(upper)),
            options={"time_limit": remaining, "mip_rel_gap": 0.})
        if result.status != 0:
            return {"status": "hold", "optimal": False, "reason": result.message}
        solution = result.x
        value = round(float(np.dot(objective, solution)))
        constraint(list(enumerate(objective)), lo=value, hi=value)

    selected = {actions[i]["id"] for i in range(n) if solution[i] > .5}
    # Independent topological output ordering.
    ordered, left = [], set(index)
    while left:
        ready = sorted(a["id"] for a in actions if a["id"] in left and
            not any(k in left for k in a["requires"] + a["anyOf"]))
        if not ready:
            raise ValueError("Cyclic workflow")
        ordered.extend(a for a in ready if a in selected)
        left.difference_update(ready)
    return {"status": "planned", "optimal": True, "actions": ordered,
        "reviews": [r["id"] for j, r in enumerate(reviews) if solution[n+j] > .5],
        "progress": round(float(np.dot(progress, solution))), "reviewCost": round(float(np.dot(review, solution))),
        "effort": round(float(np.dot(effort, solution)))}


print(json.dumps({"ready": True, "python": platform.python_version(), "scipy": scipy.__version__, "canonicalization": CANONICAL_VERSION, "engine": "HiGHS via scipy.optimize.milp"}), flush=True)
for line in sys.stdin:
    start = time.perf_counter()
    try:
        result = solve(json.loads(line))
        result["latencyMs"] = (time.perf_counter() - start) * 1000
        print(json.dumps(result), flush=True)
    except Exception as error:
        print(json.dumps({"error": type(error).__name__ + ": " + str(error)}), flush=True)
