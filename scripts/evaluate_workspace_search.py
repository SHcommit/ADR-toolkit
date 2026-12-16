#!/usr/bin/env python3
"""Evaluate explicit relevance labels against read-only workspace section search.

An evaluator does not generate its own relevance labels from search results.
Pass a JSON array with query/relevant/kind; an empty relevant array is no-answer.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import statistics
import sys
import time

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "skills/adr-toolkit"))
from scripts.core import workspace


def evaluate(root, index, cases):
    snapshot = workspace.scan(root, index)
    hashes = {r["path"]: r["contentHash"] for r in snapshot["records"]}
    rows = []
    for case in cases:
        relevant = set(case["relevant"])
        if not relevant <= hashes.keys():
            raise ValueError("Relevance labels contain a path outside the scanned corpus")
        started = time.perf_counter()
        result = workspace.search(root, index, case["query"], status=case.get("status"), folder=case.get("folder"))
        milliseconds = (time.perf_counter() - started) * 1000
        retrieved = [r["path"] for r in result["results"][:10]]
        ranks = [i for i, value in enumerate(retrieved, 1) if value in relevant]
        dcg = sum(1 / math.log2(i + 1) for i in ranks)
        ideal = sum(1 / math.log2(i + 1) for i in range(1, min(10, len(relevant)) + 1))
        rows.append({"query": case["query"], "kind": case.get("kind", "unspecified"), "retrieved": retrieved,
                     "recall5": len(set(retrieved[:5]) & relevant) / len(relevant) if relevant else None,
                     "recall10": len(set(retrieved) & relevant) / len(relevant) if relevant else None,
                     "mrr10": 1 / min(ranks) if ranks else 0 if relevant else None,
                     "ndcg10": dcg / ideal if ideal else None,
                     "noAnswerCorrect": not retrieved if not relevant else None, "milliseconds": round(milliseconds, 3)})
    after = {r["path"]: r["contentHash"] for r in workspace.scan(root)["records"]}
    if hashes != after:
        raise ValueError("Source files changed during evaluation")
    times = sorted(r["milliseconds"] for r in rows)
    metrics = {}
    for key in ("recall5", "recall10", "mrr10", "ndcg10", "noAnswerCorrect"):
        values = [r[key] for r in rows if r[key] is not None]
        metrics[key] = round(statistics.mean(values), 4) if values else None
    metrics["p50ms"] = statistics.median(times) if times else None
    metrics["p95ms"] = times[max(0, math.ceil(len(times) * .95) - 1)] if times else None
    return {"documents": len(hashes), "queries": len(cases), "metrics": metrics, "results": rows,
            "scanWarnings": snapshot["warnings"],
            "sourceHashesUnchanged": True, "labelDigest": hashlib.sha256(json.dumps(cases, sort_keys=True).encode()).hexdigest(),
            "scope": "Local core query timing only; excludes Python startup, IPC and UI. Label quality requires human review."}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", required=True)
    parser.add_argument("--cache", required=True)
    parser.add_argument("--cases", required=True)
    args = parser.parse_args()
    cases = json.loads(Path(args.cases).read_text(encoding="utf-8"))
    print(json.dumps(evaluate(args.root, args.cache, cases), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
