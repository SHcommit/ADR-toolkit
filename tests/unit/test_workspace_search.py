import os
import hashlib
import json
from pathlib import Path

import pytest

from scripts.core import frontmatter
from scripts.core import workspace as core


@pytest.fixture
def corpus(tmp_path):
    root = tmp_path / "source"
    root.mkdir()
    text = "# Retry policy\n## Evidence\n결제취소시 C++ payment_retry_max fetchUserProfile node-modules -prefix\n## Other\nNo evidence here\n"
    (root / "a.md").write_text(text, encoding="utf-8")
    (root / "b.md").write_text("# Other\nPlain C language and no payment", encoding="utf-8")
    index = tmp_path / "cache" / "index.sqlite"
    return root, index, text


@pytest.mark.parametrize("query", ["결제", "결제취소", "C++", "payment_retry_max", "retry", "user profile", "node-modules", "-prefix"])
def test_exact_symbols_korean_and_identifiers(corpus, query):
    root, index, _ = corpus
    core.scan(root, index)
    result = core.search(root, index, query)
    assert result["total"] == 1
    assert result["results"][0]["path"] == "a.md"


def test_evidence_lines_hash_and_source_immutability(corpus):
    root, index, text = corpus
    before = {p.name: p.read_bytes() for p in root.iterdir()}
    scan = core.scan(root, index)
    hit = core.search(root, index, "결제")["results"][0]
    assert (hit["heading"], hit["line"], hit["matchLine"]) == ("Evidence", 2, 3)
    assert hit["contentHash"] == hashlib.sha256(before["a.md"]).hexdigest()
    assert "결제" in hit["snippet"]
    assert "body" not in scan["records"][0]
    assert before == {p.name: p.read_bytes() for p in root.iterdir()}


@pytest.mark.parametrize("query", ['" OR *', "' OR 1=1 --", "%", "*", "not-in-the-corpus"])
def test_query_is_literal_and_no_answer_is_empty(corpus, query):
    root, index, _ = corpus
    core.scan(root, index)
    assert core.search(root, index, query)["total"] == 0


def test_edit_move_delete_and_rebuild_refresh(corpus):
    root, index, text = corpus
    core.scan(root, index)
    before = core.search(root, index, "결제")["results"]
    (root / "a.md").rename(root / "moved.md")
    (root / "moved.md").write_text(text.replace("결제취소시", "인증갱신시"), encoding="utf-8")
    core.scan(root, index)
    assert core.search(root, index, "결제")["total"] == 0
    assert core.search(root, index, "인증")["results"][0]["path"] == "moved.md"
    (root / "moved.md").unlink()
    core.scan(root, index)
    assert core.search(root, index, "인증")["total"] == 0
    (root / "a.md").write_text(text, encoding="utf-8")
    core.scan(root, index)
    assert core.search(root, index, "결제")["results"] == before
    index.unlink()
    core.scan(root, index)
    assert core.search(root, index, "결제")["results"] == before


def test_failed_scan_preserves_last_complete_snapshot(corpus, monkeypatch):
    root, index, _ = corpus
    core.scan(root, index)
    (root / "a.md").write_text("# Changed", encoding="utf-8")
    monkeypatch.setattr(core, "MAX_BYTES", 1)
    with pytest.raises(ValueError):
        core.scan(root, index)
    assert core.search(root, index, "결제")["total"] == 1


def test_filters_bounded_pages_and_root_isolation(tmp_path):
    root = tmp_path / "source"
    root.mkdir()
    for i in range(62):
        (root / f"{i:03}.md").write_text(f"---\nstatus: accepted\n---\n# Decision {i}\nCommon evidence", encoding="utf-8")
    index = tmp_path / "index.sqlite"
    core.scan(root, index)
    first = core.search(root, index, "common", status="accepted", folder=".")
    second = core.search(root, index, "common", offset=50)
    assert first["total"] == 62 and len(first["results"]) == 50
    assert len(second["results"]) == 12
    assert not {r["path"] for r in first["results"]} & {r["path"] for r in second["results"]}
    assert core.search(root, index, "common", status="proposed")["total"] == 0
    with pytest.raises(ValueError, match="outside"):
        core.scan(root, root / "bad.sqlite")
    other = tmp_path / "other"
    other.mkdir()
    with pytest.raises(ValueError, match="another workspace"):
        core.search(other, index, "common")


def test_shared_parser_subset_and_fenced_headings():
    fixtures = json.loads((Path(__file__).parents[2] / "apps/observatory/metadata-contract.json").read_text(encoding="utf-8"))
    for fixture in fixtures:
        assert core.metadata(fixture["text"])[0] == frontmatter.parse(fixture["text"])[0]
    fields, issues = core.metadata("---\nid: ADR-0001\nrelated: [ADR-0002]\n---\n# Imported")
    assert fields == {} and issues
    result = core.sections("# Choice\n```md\n# Code\n```\n## Consequence\nCost")
    assert [(r[0], r[1]) for r in result] == [("Choice", 1), ("Consequence", 5)]


def test_validated_save_contract():
    fields = {"id": "ADR-0001", "title": "Choice", "status": "proposed", "date": "2026-12-16",
              "decision_makers": [], "related": [], "affected_paths": [], "tags": [], "retrospective": False}
    original = frontmatter.serialize(fields, "# Choice\nBefore")
    assert core.validate_edit(original, original.replace("Before", "After"))["managed"]
    with pytest.raises(ValueError, match="Protected"):
        core.validate_edit(original, original.replace("proposed", "accepted"))
    with pytest.raises(ValueError, match="validation failed"):
        core.validate_edit(original, original.replace("2026-12-16", "2026-99-99"))
    with pytest.raises(ValueError, match="Protected"):
        core.validate_edit(original, "# Header deleted")


def test_move_plan_reports_inbound_outbound_and_wiki_links_without_writing(tmp_path):
    root = tmp_path / "source"
    root.mkdir()
    (root / "a b.md").write_text("# Choice\n[Evidence](evidence.md)", encoding="utf-8")
    (root / "links.md").write_text("# Links\n[x](<a b.md>)\n[ref]: a%20b.md\n[[a b]]", encoding="utf-8")
    before = {p.name: p.read_bytes() for p in root.iterdir()}
    plan = core.move_plan(root, "a b.md", "module/a b.md")
    assert not plan["canMove"]
    assert {entry["reason"] for entry in plan["blockers"]} >= {
        "Inbound path link requires repair", "Outgoing relative link requires review", "Wiki link requires manual resolution"}
    assert before == {p.name: p.read_bytes() for p in root.iterdir()}
    with pytest.raises(ValueError, match="escapes"):
        core.move_plan(root, "a b.md", "../outside.md")
    (root / "clean.md").write_text("# Clean", encoding="utf-8")
    assert core.move_plan(root, "clean.md", "module/clean.md")["canMove"]


def test_exact_id_prioritizes_document_over_short_index_mentions(corpus):
    root, index, _ = corpus
    (root / "decision.md").write_text("---\nid: ADR-0042\n---\n# Long rationale\n" + "Evidence " * 100, encoding="utf-8")
    (root / "README.md").write_text("# Index\nADR-0042", encoding="utf-8")
    core.scan(root, index)
    result = core.search(root, index, "ADR-0042")
    assert result["results"][0]["path"] == "decision.md"
    assert result["results"][0]["reason"] == "Exact document ID/path"


def test_move_preview_bounds_reference_output(tmp_path):
    root = tmp_path / "source"
    root.mkdir()
    (root / "a.md").write_text("# Choice", encoding="utf-8")
    (root / "links.md").write_text("[reference](a.md)\n" * 200, encoding="utf-8")
    result = core.move_plan(root, "a.md", "module/a.md")
    assert not result["canMove"]
    assert len(result["blockers"]) == 100 and result["blockerLimitReached"]


def test_query_budget_produces_actionable_error(corpus, monkeypatch):
    root, index, _ = corpus
    for i in range(100):
        (root / f"extra-{i}.md").write_text("# Common\nEvidence", encoding="utf-8")
    core.scan(root, index)
    ticks = [0]
    def clock():
        ticks[0] += 1
        return 0 if ticks[0] == 1 else 10
    monkeypatch.setattr(core.time, "perf_counter", clock)
    with pytest.raises(ValueError, match="query budget"):
        core.search(root, index, "Common")


def test_topic_terms_are_lexical_hints():
    terms = core.topic_terms("결제 처리", "---\nid: EXCLUDED\n---\n# Header\n결제를 검증한다\n```\nsecret\n```")
    assert terms.count("결제") == 1
    assert not {"secret", "excluded", "header"}.intersection(terms)


def test_pdf_pages_links_refresh_and_isolation(tmp_path):
    if os.environ.get("CI"):
        import pypdf as pdf
    else:
        pdf = pytest.importorskip("pypdf")
    from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject

    root = tmp_path / "docs"
    root.mkdir()
    cache = tmp_path / "index.sqlite"
    file = root / "review notes.pdf"
    (root / "decision.md").write_text("---\nid: ADR-0001\n---\n[See](review%20notes.pdf#page=2)", encoding="utf-8")
    writer = pdf.PdfWriter()
    writer.add_blank_page(width=200, height=300)
    page = writer.add_blank_page(width=200, height=300)
    font = DictionaryObject({NameObject("/Type"): NameObject("/Font"), NameObject("/Subtype"): NameObject("/Type1"),
                             NameObject("/BaseFont"): NameObject("/Helvetica")})
    page[NameObject("/Resources")] = DictionaryObject({NameObject("/Font"): DictionaryObject({NameObject("/F1"): font})})
    stream = DecodedStreamObject()
    stream.set_data(b"BT /F1 10 Tf 10 40 Td (ReviewTrace ADR-0001) Tj ET")
    page[NameObject("/Contents")] = stream
    writer.write(file)
    for _ in range(2):
        scan = core.scan(root, cache)
        assert {edge["type"] for edge in scan["edges"]} == {"pdf_link", "mentions"}
        assert core.search(root, cache, "ReviewTrace")["results"][0]["page"] == 2
    file.write_bytes(b"broken")
    scan = core.scan(root, cache)
    assert scan["warnings"] and len(scan["records"]) == 1
    assert not scan["edges"]
    assert core.search(root, cache, "ReviewTrace")["total"] == 0
    file.unlink()
    assert core.scan(root, cache)["warnings"] == []
