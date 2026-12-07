"""Applies a verified research file (data/research/*.json) to players.json.
Stat lines in older research files are ignored: the site no longer shows season stats.
Only fields present in the research file change; everything else in the player record is kept."""
import json, sys, os
ROOT = os.path.join(os.path.dirname(__file__), "..", "data")
res = json.load(open(sys.argv[1]))
day = res["collected"]
players = json.load(open(os.path.join(ROOT, "players.json")))
byid = {p["id"]: p for p in players}
for pid, r in res["players"].items():
    p = byid[pid]
    if "birthday" in r: p["birthday"], p["birthdaySource"] = r["birthday"], r.get("bsrc")
    if r.get("number") is not None: p["number"] = r["number"]
    for k in ("teamId", "lastTeamId", "status", "position", "overview"):
        if k in r: p[k] = r[k]
    if "b" in r:
        assert len(r["b"]) == 3, pid
        p["highlights"] = [{"text": t, "source": s} for t, s in r["b"]]
    p["sources"] = sorted({s for _, s in r.get("b", [])} | ({r["bsrc"]} if r.get("bsrc") else set()))
    p["lastVerified"] = day
json.dump(players, open(os.path.join(ROOT, "players.json"), "w"), indent=2, ensure_ascii=False)
print("applied", len(res["players"]), "players from", sys.argv[1])
