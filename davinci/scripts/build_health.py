"""Write data/health.json: counts and timestamps calculated from the data files."""
import datetime, json, subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[1]
d = root / "data"


def last_commit(path):
    try:
        return subprocess.run(["git", "log", "-1", "--format=%cI", "--", str(path)], capture_output=True,
                              text=True, cwd=root).stdout.strip() or None
    except Exception:
        return None


bulk = json.loads((d / "bulk.json").read_text())
leads = json.loads((d / "leads.json").read_text())
tests = json.loads((d / "lead_tests.json").read_text())
state = json.loads((root / "research" / "state.json").read_text())
health = dict(
    generated_at=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
    corpus=dict(records=len(bulk["records"]), source=bulk.get("source"), updated=last_commit(d / "bulk.json")),
    leads=dict(candidates=leads["candidate_count"], scanned=leads["records_scanned"], updated=last_commit(d / "leads.json")),
    lead_tests=dict(pairs=tests["pairs_tested"], exceeding_null=tests["pairs_exceeding_null"], method=tests["method"]),
    research=dict(cycles=len(state["cycles"]), investigations=len(state["investigations"]),
                  agenda=len(state["agenda"]), discoveries=len(state["discoveries"]),
                  updated=last_commit(root / "research" / "state.json")),
)
(d / "health.json").write_text(json.dumps(health, indent=1))
print(json.dumps(health, indent=1))
