"""General-purpose incremental Z3 Optimize baseline, independent encoding.

Retains an Optimize instance and structural constraints. Snapshot facts, grant
validity, history, costs and limits are scoped parameter equalities. No graph
component decomposition or production feasibility code is used.
"""
import json
import os
import sys
import time

import z3
from residual_wire import hashed, CANONICAL_VERSION


def authorized(w, a):
    keys = sorted(set(a["evidenceKeys"] + [g["key"] for g in a["guards"]]))
    b = {"version": w["version"], "workflowId": w["id"], "epoch": w["authority"]["epoch"],
        "action": {k: a[k] for k in ["id", "effect", "evidenceKeys", "guards", "requires", "anyOf", "uses", "goals"]},
        "evidence": {k: {"value": w["facts"][k]} if k in w["facts"] else {"missing": True} for k in keys},
        "limits": [{"id": r["id"], "limit": r["limit"]} for r in w["resources"] if r["id"] in a["uses"]],
        "mutex": [m for m in w["mutex"] if a["id"] in m["actions"]]}
    g = a["grant"]
    return bool(w["authority"]["active"] and g and g["reviewer"] and not g["consumed"] and
        g["epoch"] == w["authority"]["epoch"] and g["expiresAt"] > w["now"] and g["binding"] == hashed(b))


def structure(w):
    return {"actions": [{k: a[k] for k in ["id", "requires", "anyOf", "goals"]} | {"uses": sorted(a["uses"])} for a in w["actions"]],
        "resources": [r["id"] for r in w["resources"]], "goals": [g["id"] for g in w["goals"]],
        "reviews": [{"id": r["id"], "actions": r["actions"]} for r in w["reviews"]], "mutex": w["mutex"]}


class Program:
    def __init__(self, w):
        self.s = z3.Optimize()
        self.s.set(timeout=int(os.environ.get("RESIDUAL_SOLVER_TIMEOUT_MS", "15000")), priority="lex")
        self.x = {a["id"]: z3.Bool("action:" + a["id"]) for a in w["actions"]}
        self.r = {r["id"]: z3.Bool("review:" + r["id"]) for r in w["reviews"]}
        self.params = {}

        def param(name, boolean=False):
            if name not in self.params:
                self.params[name] = z3.Bool(name) if boolean else z3.Int(name)
            return self.params[name]
        self.param = param
        for a in w["actions"]:
            name, selected = a["id"], self.x[a["id"]]
            coverage = z3.Or([self.r[r["id"]] for r in w["reviews"] if name in r["actions"]])
            self.s.add(z3.Implies(selected, z3.And(param("eligible:"+name, True), z3.Not(param("past:"+name, True)),
                z3.Or(param("grant:"+name, True), z3.And(param("reviewable:"+name, True), coverage)))))
            for parent in a["requires"]:
                self.s.add(z3.Implies(selected, z3.Or(self.x[parent], param("done:"+parent, True))))
            if a["anyOf"]:
                self.s.add(z3.Implies(selected, z3.Or([z3.Or(self.x[p], param("done:"+p, True)) for p in a["anyOf"]])))
        for resource in w["resources"]:
            name = resource["id"]
            self.s.add(z3.Sum([z3.If(self.x[a["id"]], param("use:"+json.dumps([a["id"], name])), 0)
                for a in w["actions"] if name in a["uses"]]) + param("historical:"+name) <= param("available:"+name))
        for m in w["mutex"]:
            self.s.add(z3.Sum([z3.If(self.x[a], 1, 0) + z3.If(param("past:"+a, True), 1, 0) for a in m["actions"]]) <= 1)
        self.progress = z3.Sum([z3.If(z3.And(z3.Not(param("oldgoal:"+g["id"], True)),
            z3.Or([self.x[a["id"]] for a in w["actions"] if g["id"] in a["goals"]])), param("weight:"+g["id"]), 0) for g in w["goals"]])
        self.review_cost = z3.Sum([z3.If(self.r[r["id"]], param("cost:"+r["id"]), 0) for r in w["reviews"]])
        self.effort = z3.Sum([z3.If(self.x[a["id"]], param("effort:"+a["id"]), 0) for a in w["actions"]])
        self.handles = [self.s.maximize(self.progress), self.s.minimize(self.review_cost), self.s.minimize(self.effort)]

    def solve(self, w):
        values = {}
        confirmed = [h for h in w["history"] if h["status"] == "confirmed"]
        possible = [h for h in w["history"] if h["status"] != "no_effect"]
        done, past = {h["actionId"] for h in confirmed}, {h["actionId"] for h in possible}
        old_goals = {g for h in confirmed for g in h["goals"]}
        for a in w["actions"]:
            name = a["id"]
            values["eligible:"+name] = bool(w["authority"]["active"] and a["enabled"] and
                all(k in w["facts"] for k in a["evidenceKeys"]) and
                all(g["key"] in w["facts"] and hashed(w["facts"][g["key"]]) == hashed(g["value"]) for g in a["guards"]))
            values["past:"+name], values["done:"+name] = name in past, name in done
            values["grant:"+name], values["reviewable:"+name] = authorized(w, a), a["reviewable"]
            values["effort:"+name] = a["effort"]
            for key, use in a["uses"].items():
                values["use:"+json.dumps([name, key])] = use
        for r in w["resources"]:
            values["historical:"+r["id"]] = sum(h["uses"].get(r["id"], 0) for h in possible)
            values["available:"+r["id"]] = r["limit"] - r["used"]
        for r in w["reviews"]:
            values["cost:"+r["id"]] = r["cost"]
        for g in w["goals"]:
            values["weight:"+g["id"]], values["oldgoal:"+g["id"]] = g["weight"], g["id"] in old_goals
        self.s.push()
        try:
            self.s.add([v == values[k] for k, v in self.params.items()])
            if self.s.check() != z3.sat:
                return {"status": "hold", "optimal": False, "reason": self.s.reason_unknown()}
            if any(str(h.lower()) != str(h.upper()) for h in self.handles):
                return {"status": "hold", "optimal": False, "reason": "Optimality bounds did not close"}
            model = self.s.model()
            selected = {name for name, v in self.x.items() if z3.is_true(model.eval(v, model_completion=True))}
            ordered, left = [], set(self.x)
            while left:
                ready = sorted(a["id"] for a in w["actions"] if a["id"] in left and
                    not any(p in left for p in a["requires"] + a["anyOf"]))
                if not ready:
                    raise ValueError("Cycle")
                ordered.extend(a for a in ready if a in selected)
                left.difference_update(ready)
            return {"status": "planned", "optimal": True, "actions": ordered,
                "reviews": [name for name, v in self.r.items() if z3.is_true(model.eval(v, model_completion=True))],
                "progress": model.eval(self.progress).as_long(), "reviewCost": model.eval(self.review_cost).as_long(),
                "effort": model.eval(self.effort).as_long()}
        finally:
            self.s.pop()


cache = {}
print(json.dumps({"ready": True, "z3": z3.get_version_string(), "canonicalization": CANONICAL_VERSION}), flush=True)
for line in sys.stdin:
    start = time.perf_counter()
    try:
        request = json.loads(line)
        w = request["workflow"]
        if request["strategy"] == "z3_incremental_reset":
            cache.clear()
        key = hashed(structure(w))
        incremental = request["strategy"] in ["z3_incremental", "z3_incremental_reset"]
        reused = incremental and key in cache
        program = cache.get(key) if reused else Program(w)
        if incremental:
            cache[key] = program
            if len(cache) > 32:
                del cache[next(iter(cache))]
        result = program.solve(w)
        result.update({"latencyMs": (time.perf_counter() - start) * 1000, "reusedProgram": reused})
        print(json.dumps(result), flush=True)
    except Exception as error:
        print(json.dumps({"error": type(error).__name__ + ": " + str(error)}), flush=True)
