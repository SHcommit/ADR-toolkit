import importlib.util
from pathlib import Path

import pytest

SPEC = importlib.util.spec_from_file_location(
    "workspace_evaluator", Path(__file__).parents[2] / "scripts/evaluate_workspace_search.py"
)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def test_metrics_distinguish_relevant_queries_and_no_answer(tmp_path):
    root = tmp_path / "source"
    root.mkdir()
    (root / "a.md").write_text("# Choice\nEvidence", encoding="utf-8")
    result = MODULE.evaluate(root, tmp_path / "index.sqlite", [
        {"query": "Evidence", "relevant": ["a.md"]},
        {"query": "unknown question", "relevant": []},
    ])
    for key in ("recall5", "recall10", "mrr10", "ndcg10", "noAnswerCorrect"):
        assert result["metrics"][key] == 1
    assert result["sourceHashesUnchanged"]
    assert result["metrics"]["p95ms"] >= result["metrics"]["p50ms"]
    with pytest.raises(ValueError, match="outside"):
        MODULE.evaluate(root, tmp_path / "index.sqlite", [{"query": "Evidence", "relevant": ["missing.md"]}])
