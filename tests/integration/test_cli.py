import json
import subprocess
import sys
from pathlib import Path

ADR_PY = Path(__file__).resolve().parent.parent.parent / "skills" / "adr-toolkit" / "scripts" / "adr.py"


def _run(args, cwd):
    return subprocess.run(
        [sys.executable, str(ADR_PY), *args], cwd=cwd, capture_output=True, text=True,
    )


def test_optional_workspace_section_search_json_contract(tmp_path):
    root = tmp_path / "source"
    root.mkdir()
    (root / "note.md").write_text("# Decision\n## Evidence\n결제취소시 C++", encoding="utf-8")
    cache = tmp_path / "index.sqlite"
    scanned = _run(["workspace", "scan", "--root", str(root), "--cache", str(cache)], tmp_path)
    assert scanned.returncode == 0
    assert json.loads(scanned.stdout)["search"]["available"]
    found = _run(["workspace", "search", "--root", str(root), "--cache", str(cache), "--query", "결제"], tmp_path)
    result = json.loads(found.stdout)
    assert found.returncode == 0 and result["total"] == 1
    assert result["results"][0]["matchLine"] == 3
    rejected = _run(["workspace", "scan", "--root", str(root), "--cache", str(root / "bad.sqlite")], tmp_path)
    assert rejected.returncode == 1
    assert json.loads(rejected.stdout)["errors"][0]["code"] == "WORKSPACE_ERROR"


def test_preflight_returns_valid_json(tmp_path):
    result = _run(["preflight", "--json"], cwd=tmp_path)
    assert result.returncode == 0
    payload = json.loads(result.stdout)
    assert payload["operation"] == "preflight"
    assert payload["ok"] is True


def test_init_then_validate_round_trip(tmp_path):
    init_result = _run(["init", "--dir", "docs/decisions", "--json"], cwd=tmp_path)
    assert init_result.returncode == 0

    validate_result = _run(["validate", "--dir", "docs/decisions", "--json"], cwd=tmp_path)
    payload = json.loads(validate_result.stdout)
    assert validate_result.returncode == 0
    assert payload["ok"] is True
    assert payload["checked"] == 1


def test_unknown_subcommand_exits_nonzero(tmp_path):
    result = _run(["not-a-real-command"], cwd=tmp_path)
    assert result.returncode != 0


def test_preflight_output_is_json_even_without_the_json_flag(tmp_path):
    """The CLI has one output contract — JSON to stdout — regardless of --json.

    --json is accepted for documentation clarity and backward compatibility,
    but every command has always printed JSON whether or not it's passed.
    """
    result = _run(["preflight"], cwd=tmp_path)
    assert result.returncode == 0
    payload = json.loads(result.stdout)
    assert payload["operation"] == "preflight"
    assert payload["ok"] is True


def test_search_via_cli(tmp_path):
    init_result = _run(["init", "--dir", "docs/decisions", "--json"], cwd=tmp_path)
    assert init_result.returncode == 0

    result = _run(["search", "--keyword", "architecture", "--dir", "docs/decisions", "--json"], cwd=tmp_path)

    payload = json.loads(result.stdout)
    assert result.returncode == 0
    assert payload["ok"] is True
    assert payload["count"] >= 1


def test_significance_via_cli(tmp_path):
    scores_path = tmp_path / "scores.json"
    scores_path.write_text(
        '{"reversal_cost": 2, "quality_attribute_impact": 2}', encoding="utf-8",
    )
    result = _run(["significance", "--input", str(scores_path), "--json"], cwd=tmp_path)
    payload = json.loads(result.stdout)
    assert result.returncode == 0
    assert payload["total"] == 4


def test_custom_root_module_and_relationships(tmp_path, monkeypatch):
    monkeypatch.delenv("ADR_DIR", raising=False)
    root = tmp_path / "repo"
    root.mkdir()
    (root / ".adr-toolkit.json").write_text('{"schema_version":1,"adr_dir":"architecture/records"}')
    draft = tmp_path / "input.json"
    draft.write_text('{"title":"Payment retry","status":"proposed","body":"Retry."}')
    create = ["create", "--input", str(draft), "--module", "payments", "--topic", "retry"]

    def run(args, expected=0):
        proc = _run([*args, "--root", str(root)], tmp_path)
        assert proc.returncode == expected, (proc.stdout, proc.stderr)
        return json.loads(proc.stdout)

    preview = run([*create, "--dry-run"])["frontmatter"]
    assert preview["module"] == "payments" and preview["tags"] == ["retry"]
    assert not (root / "architecture").exists()
    assert run(create)["frontmatter"] == preview
    assert run(["preflight"])["existing_adr_directory"] == "architecture/records"
    assert run(["search", "--module", "payments"])["count"] == 1
    assert run(["search", "--module", "pay"])["count"] == 0
    assert run(["search", "--module", "payments", "--keyword", "absent"])["count"] == 0
    assert run(["related", "--module", "payments", "--keyword", "absent"])["count"] == 1
    for refs in [["ADR-0002"], ["ADR-9999"], ["ADR-0001"] * 2, ["bad"], ["ADR-0001"]]:
        draft.write_text(json.dumps(dict(title="Other", status="proposed", body="Text", related=refs)))
        for flags in [["--dry-run"], []]:
            result = run([*create, *flags], 0 if refs == ["ADR-0001"] else 1)
            if not result["ok"]:
                assert result["errors"][0]["code"] == "SCHEMA_ERROR"
    assert run(["search"])["count"] == 2
    monkeypatch.setenv("ADR_DIR", "other")
    assert run(["search"])["count"] == 0
    draft.write_text('{"title":"Third","status":"proposed","body":"Text"}')
    assert "docs/decisions" in Path(run([*create, "--dir", "docs/decisions", "--dry-run"])["would_create"]).as_posix()
    monkeypatch.setenv("ADR_DIR", "../outside")
    assert run(create, 1)["errors"][0]["code"] == "CONFIG_ERROR"


def test_init_remembers_custom_directory(tmp_path, monkeypatch):
    monkeypatch.delenv("ADR_DIR", raising=False)
    assert _run(["init", "--dir", "architecture/records"], tmp_path).returncode == 0
    assert json.loads(_run(["preflight"], tmp_path).stdout)["existing_adr_directory"] == "architecture/records"
    assert json.loads(_run(["search"], tmp_path).stdout)["count"] == 1
