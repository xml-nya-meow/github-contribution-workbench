"""Compare the pinned fixhunt classifier on the same public documents offline."""
import hashlib
import json
import sys
import types
from pathlib import Path


def checked(path, digest):
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError(f"Unexpected digest for {path.name}")
    return raw


if not (sys.flags.isolated and sys.flags.no_site and sys.flags.dont_write_bytecode):
    raise SystemExit("Run with python -I -B -S")
round_name, source, corpus = sys.argv[1:]
if round_name not in ("A", "B", "C", "D", "E"):
    raise SystemExit("Specify A, B, C, D or E")
# Same public revision as ../compare_fixhunt.py. No package import.
raw = checked(Path(source), "77c3f1f53e31be16b3fd5b18b9c4c80c6d613766350fd6966691897ce5e5ca5e")
module = types.ModuleType("fixhunt_policy")
sys.modules[module.__name__] = module
exec(compile(raw, "policy.py", "exec"), module.__dict__)
rows = json.loads((Path(__file__).parent / round_name / "policies.json").read_text(encoding="utf-8"))
output = {}
for row in rows:
    files = {p: checked(Path(corpus) / row["repo"] / p, sha).decode("utf-8")
             for p, sha in row["digests"].items()}
    result = module.classify(files)
    output[row["repo"]] = {"label": result.label, "signals": len(result.evidence)}
print(json.dumps(output, indent=2))
