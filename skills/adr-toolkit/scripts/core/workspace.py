"""Read-only document model and disposable SQLite section search for Observatory.

Uses the CLI frontmatter parser for the supported subset. This module never
writes source documents and does not change strict ADR lifecycle/schema rules.
"""
from collections import Counter
import hashlib
import io
import json
import os
from pathlib import Path
import re
import sqlite3
import time
from urllib.parse import unquote, urlsplit

from scripts.core import frontmatter
from scripts.core.schema import validate_frontmatter

SCHEMA_VERSION = 1
MAX_BYTES = 256 * 1024 * 1024


def topic_terms(title, body):
    """Bounded lexical hints only. Never synthesize a relationship."""
    content = re.sub(r"(?ms)^---\r?\n.*?^---\s*$", "", body[:8192], count=1) if body.startswith("---") else body[:8192]
    content = re.sub(r"(?ms)^```.*?^```|https?://\S+|^#+ [^\n]+", " ", content)
    counts = Counter()
    stop = set("the and for from that this with are not can will adr docs decision decisions context status "
               "한다 사용 사용한다 있다 없다 경우 대한 위해 통해 따라 결정 관련 결과 문제 설명 맥락 검토 대안 영향 현재".split())
    for source, weight in ((title[:256], 4), (content, 1)):
        for word in re.findall(r"[가-힣]{2,}|[a-z][a-z0-9_+.-]{1,40}", source.lower()):
            term = re.sub(r"(?<=[가-힣]{2})(?:에서|으로|에게|에는|은|는|이|가|을|를|와|과|의|에|도)$", "", word.rstrip(".-"))
            if len(term) >= 2 and term not in stop:
                counts[term] += weight
    return [term for term, _ in counts.most_common(10)]


def validate_edit(expected, body):
    if not isinstance(expected, str) or not isinstance(body, str) or len(body.encode("utf-8")) > 1024 * 1024:
        raise ValueError("Document must be smaller than 1 MiB")
    before, before_issues = metadata(expected)
    after, after_issues = metadata(body)
    managed = re.fullmatch(r"ADR-\d{4}", str(before.get("id", ""))) or re.fullmatch(r"ADR-\d{4}", str(after.get("id", "")))
    if before_issues or after_issues:
        def header(text):
            normalized = text.replace("\r\n", "\n")
            match = re.match(r"\A---\n.*?\n---(?:\n|$)", normalized, re.S)
            return match[0] if match else normalized if normalized.startswith("---\n") else ""
        if header(expected) != header(body):
            raise ValueError("Unsupported metadata: preserve frontmatter or repair it before saving")
    elif managed:
        for field in ("id", "status", "supersedes", "superseded_by"):
            if before.get(field) != after.get(field):
                raise ValueError(f"Protected ADR field: {field}. Use the CLI lifecycle workflow.")
        errors = validate_frontmatter(after)
        if errors:
            raise ValueError("ADR metadata validation failed: " + "; ".join(errors))
    return {"valid": True, "managed": bool(managed), "warnings": after_issues}


def metadata(text):
    normalized = text.replace("\r\n", "\n")
    if not normalized.startswith("---\n"):
        return {}, []
    match = re.match(r"\A---\n(.*?)\n---(?:\n|$)", normalized, re.S)
    if not match:
        return {}, ["Unclosed frontmatter"]
    seen = set()
    for line in match[1].splitlines():
        if not line.strip() or line.startswith("  - "):
            continue
        field = re.match(r"^([\w-]+):\s*(.*)$", line)
        if not field:
            return {}, ["Unsupported frontmatter line"]
        key, value = field.groups()
        if key in seen:
            return {}, [f"Duplicate field: {key}"]
        seen.add(key)
        if re.match(r"^(\[|\{|[|>](?:[-+]|$))", value) and value != "[]":
            return {}, [f"Unsupported YAML value: {key}"]
    try:
        # Core parser requires a newline after the closing delimiter.
        return frontmatter.parse(normalized if normalized.endswith("\n") else normalized + "\n")[0], []
    except frontmatter.FrontmatterError as exc:
        return {}, [str(exc)]


def sections(text):
    lines = text.splitlines()
    start = 0
    if lines and lines[0] == "---":
        try:
            start = lines.index("---", 1) + 1
        except ValueError:
            pass
    heading, first, content, fence = "Document", start + 1, [], None
    output = []
    for number, line in enumerate(lines[start:], start + 1):
        boundary = re.match(r"^\s{0,3}(`{3,}|~{3,})(.*)$", line)
        if boundary:
            marker, rest = boundary.groups()
            if fence is None:
                fence = marker
            elif marker[0] == fence[0] and len(marker) >= len(fence) and not rest.strip():
                fence = None
        title = re.match(r"^#{1,6}\s+(.+)$", line) if fence is None and not boundary else None
        if title:
            if any(part.strip() for part in content):
                output.append((heading, first, number - 1, "\n".join(content)))
            heading, first, content = title[1], number, [line]
        else:
            content.append(line)
    if any(part.strip() for part in content):
        output.append((heading, first, len(lines), "\n".join(content)))
    return output or [("Document", start + 1, max(start + 1, len(lines)), "")]


def normalize(text):
    split = re.sub(r"([a-z0-9])([A-Z])", r"\1 \2", text)
    split = re.sub(r"([A-Z])([A-Z][a-z])", r"\1 \2", split)
    return text.lower() + "\n" + split.replace("_", " ").lower()


def _linked(path):
    if path.is_symlink():
        return True
    if os.name != "nt":
        return False
    import stat
    try:
        return bool(path.lstat().st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT)
    except FileNotFoundError:
        return False


def move_plan(directory, source, destination):
    root = Path(directory).resolve(strict=True)
    def checked(relative):
        candidate = Path(relative)
        if candidate.is_absolute() or candidate.suffix.lower() != ".md":
            raise ValueError("A relative Markdown path is required")
        target = root / candidate
        current = root
        for part in candidate.parts:
            current = current / part
            if _linked(current):
                raise ValueError("Symbolic links are not allowed")
        target = target.resolve()
        if root not in target.parents:
            raise ValueError("Path escapes workspace")
        return target
    original, target = checked(source), checked(destination)
    if not original.is_file():
        raise ValueError("Source does not exist")
    blockers = []
    if target == original or target.exists():
        blockers.append({"path": str(destination), "reason": "Destination exists or equals source"})
    corpus = scan(root, include_body=True, include_pdf=False)
    for record in corpus["records"]:
        if len(blockers) >= 100:
            break
        file = root / record["path"]
        for line_number, line in enumerate(record["body"].splitlines(), 1):
            if len(blockers) >= 100:
                break
            # Conservative Markdown/reference/Wiki detection, not an auto-rewriter.
            links = [angle or bare for angle, bare in re.findall(r"\]\(\s*(?:<([^>]+)>|([^\s)]+))", line)]
            links += [angle or bare for angle, bare in re.findall(r"^\s*\[[^\]]+\]:\s*(?:<([^>]+)>|([^\s]+))", line)]
            for link in links:
                if "(" in link or "\\" in link:
                    blockers.append({"path": record["path"], "line": line_number, "reason": "Complex Markdown link requires manual resolution"})
                    continue
                parsed = urlsplit(link)
                if parsed.scheme or parsed.netloc or not parsed.path:
                    continue
                linked = (file.parent / unquote(parsed.path)).resolve()
                if linked == original:
                    blockers.append({"path": record["path"], "line": line_number, "reason": "Inbound path link requires repair"})
                elif file == original and file.parent != target.parent:
                    blockers.append({"path": record["path"], "line": line_number, "reason": "Outgoing relative link requires review"})
            for link in re.findall(r"\[\[([^\]]+)\]\]", line):
                name = link.split("|", 1)[0].split("#", 1)[0]
                if name in {source, Path(source).with_suffix("").as_posix(), original.name, original.stem} or file == original:
                    blockers.append({"path": record["path"], "line": line_number, "reason": "Wiki link requires manual resolution"})
    if corpus["warnings"]:
        blockers.append({"path": str(source), "reason": "Resolve scan warnings before moving; references may be incomplete"})
    return {"source": str(source), "destination": str(destination), "blockers": blockers[:100],
            "blockerLimitReached": len(blockers) >= 100,
            "canMove": not blockers, "policy": "No automatic link repair; blocked references must be reviewed first"}


def connect(index, root=None, readonly=False):
    if sqlite3.sqlite_version_info < (3, 35, 0):
        raise ValueError("SQLite 3.35+ with FTS5 trigram support is required")
    target = Path(index).expanduser().absolute()
    if target.is_symlink():
        raise ValueError("Index cannot be a symbolic link")
    target = target.parent.resolve() / target.name
    if root is not None and (target == root or root in target.parents):
        raise ValueError("Derived index must be outside the source workspace")
    if not readonly:
        target.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(target.as_uri() + "?mode=ro", uri=True, timeout=10) if readonly else sqlite3.connect(target, timeout=10)
    try:
        version = db.execute("PRAGMA user_version").fetchone()[0]
        tables = {row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if version not in (0, SCHEMA_VERSION) or (tables and "workspace_info" not in tables):
            raise ValueError("Incompatible index; choose a new disposable index path")
        if readonly:
            if version != SCHEMA_VERSION:
                raise ValueError("Refresh workspace to build a compatible index")
            stored = db.execute("SELECT root FROM workspace_info").fetchone()
            if not stored or stored[0] != str(root):
                raise ValueError("Index belongs to another workspace")
            return db
        db.execute("PRAGMA journal_mode=WAL")
        db.execute("CREATE TABLE IF NOT EXISTS workspace_info(root TEXT PRIMARY KEY, scanned REAL)")
        db.execute("CREATE TABLE IF NOT EXISTS documents(path TEXT PRIMARY KEY, hash TEXT, record TEXT)")
        db.execute("CREATE TABLE IF NOT EXISTS chunks(path TEXT, heading TEXT, line INTEGER, end_line INTEGER, content TEXT, normalized TEXT)")
        try:
            db.execute("CREATE VIRTUAL TABLE IF NOT EXISTS fulltext USING fts5(normalized, tokenize='trigram')")
        except sqlite3.OperationalError as exc:
            raise ValueError("SQLite FTS5 with trigram support is required") from exc
        db.execute(f"PRAGMA user_version={SCHEMA_VERSION}")
        stored = db.execute("SELECT root FROM workspace_info").fetchone()
        if root is not None and stored and stored[0] != str(root):
            raise ValueError("Index belongs to another workspace")
        db.commit()
        return db
    except Exception:
        db.close()
        raise


def _delete_chunks(db, relative):
    db.execute("DELETE FROM fulltext WHERE rowid IN (SELECT rowid FROM chunks WHERE path=?)", (relative,))
    db.execute("DELETE FROM chunks WHERE path=?", (relative,))


def pdf_record(raw, relative, digest, started):
    """Read text only, never execute actions, embedded files or annotations."""
    try:
        from pypdf import PdfReader
    except ImportError:
        raise ValueError("PDF indexing requires pypdf") from None
    reader = PdfReader(io.BytesIO(raw))
    if reader.is_encrypted:
        raise ValueError("Encrypted PDF")
    count = len(reader.pages)
    if not 1 <= count <= 500:
        raise ValueError("Expected 1–500 pages")
    pages = []
    length = 0
    for number, page in enumerate(reader.pages, 1):
        if time.perf_counter() - started > 55:
            raise TimeoutError("PDF scan budget exceeded")
        content = (page.extract_text() or "").replace("\x00", " ").strip()
        length += len(content)
        if length > 4_000_000:
            raise ValueError("Extracted text exceeds 4M characters")
        pages.append((f"Page {number}", number, number, content))
    body = "\n".join(row[3] for row in pages)
    folder = Path(relative).parent.as_posix()
    title = Path(relative).name
    mentions = {}
    for _, number, _, content in pages:
        for match in re.finditer(r"(?<![a-zA-Z0-9])ADR-\d{4,8}(?!\d)", content, re.I):
            if len(mentions) < 200:
                mentions.setdefault(match[0].upper(), number)
    record = {"kind": "pdf", "path": relative, "id": relative, "folder": folder, "module": folder,
              "title": title, "status": "PDF", "metadata": {}, "contentHash": digest, "pages": count,
              "terms": topic_terms(title, body), "mentions": mentions, "imageOnly": not body.strip()}
    return record, pages, body


def pdf_links(body, relative):
    links = set()
    for angle, bare in re.findall(r"\]\(\s*(?:<([^>]+)>|([^\s)]+))", body):
        path = unquote(re.split(r"[?#]", angle or bare)[0])
        if path.lower().endswith(".pdf") and ":" not in path and not path.startswith("/"):
            links.add(Path(os.path.normpath(os.path.join(os.path.dirname(relative), path))).as_posix())
    return links


def scan(directory, index=None, include_body=False, include_pdf=True):
    root = Path(directory).resolve(strict=True)
    if not root.is_dir():
        raise ValueError("Workspace must be a directory")
    started = time.perf_counter()
    records, warnings, total, visited = [], [], 0, 0
    db = connect(index, root) if index else None
    seen = set()
    references = {}
    try:
        if db:
            db.execute("BEGIN IMMEDIATE")
        for current, directories, files in os.walk(root, followlinks=False):
            visited += 1
            if visited > 30000 or time.perf_counter() - started > 55:
                raise ValueError("Workspace directory/time budget exceeded")
            directories[:] = sorted(d for d in directories if not d.startswith(".") and d != "node_modules"
                                    and not _linked(Path(current) / d))
            for name in sorted(files):
                if time.perf_counter() - started > 55:
                    raise ValueError("Workspace time budget exceeded")
                file = Path(current) / name
                pdf = include_pdf and name.lower().endswith(".pdf")
                limit = (64 if pdf else 1) * 1024 * 1024
                if name.startswith(".") or not (pdf or name.lower().endswith(".md")) or "template" in name.lower() or _linked(file):
                    continue
                relative = file.relative_to(root).as_posix()
                size = file.stat().st_size
                if size > limit:
                    warnings.append(f"Too large: {relative}")
                    continue
                total += size
                if len(records) >= 20000 or total > MAX_BYTES:
                    raise ValueError("Workspace limit: 20,000 documents / 256 MiB")
                raw = file.read_bytes()
                total += len(raw) - size
                if total > MAX_BYTES:
                    raise ValueError("Workspace exceeds 256 MiB scan budget")
                # Re-check bytes in case an external writer grew the file.
                if len(raw) > limit:
                    warnings.append(f"Too large: {relative}")
                    continue
                digest = hashlib.sha256(raw).hexdigest()
                previous = db.execute("SELECT hash,record FROM documents WHERE path=?", (relative,)).fetchone() if db else None
                if pdf:
                    if previous and previous[0] == digest and not include_body:
                        record = json.loads(previous[1])
                        body, chunks = "", ()
                    else:
                        try:
                            record, chunks, body = pdf_record(raw, relative, digest, started)
                        except TimeoutError:
                            raise
                        except Exception as exc:  # Isolate malformed PDFs from healthy workspace files.
                            warnings.append(f"Skipped PDF: {relative}: {str(exc)[:160]}")
                            continue
                    if record["imageOnly"]:
                        warnings.append(f"PDF has no extractable text: {relative}")
                else:
                    try:
                        body = raw.decode("utf-8")
                    except UnicodeError:
                        warnings.append(f"Invalid UTF-8: {relative}")
                        continue
                    fields, issues = metadata(body)
                    warnings.extend(f"Metadata requires review: {relative}: {issue}" for issue in issues)
                    heading = re.search(r"^#\s+(.+)", body, re.M)
                    folder = Path(relative).parent.as_posix()
                    record = {"path": relative, "folder": folder, "metadata": fields, "contentHash": digest}
                    for key, default in (("id", relative), ("title", heading[1] if heading else name),
                                         ("status", "Unspecified"), ("module", folder)):
                        record[key] = fields[key] if isinstance(fields.get(key), str) else default
                    references[relative] = pdf_links(body, relative)
                    chunks = sections(body)
                    record["terms"] = topic_terms(record["title"], body)
                seen.add(relative)
                if db:
                    if not previous or previous[0] != digest:
                        if previous:
                            _delete_chunks(db, relative)
                        db.execute("INSERT OR REPLACE INTO documents VALUES(?,?,?)", (relative, digest, json.dumps(record)))
                        for section_number, (title, first, last, content) in enumerate(chunks):
                            if section_number >= 10000 or time.perf_counter() - started > 55:
                                raise ValueError("Document section/time budget exceeded")
                            search_text = normalize("\n".join([record["id"], record["title"], relative, title, content]))
                            cursor = db.execute("INSERT INTO chunks VALUES(?,?,?,?,?,?)", (relative, title, first, last, content, search_text))
                            db.execute("INSERT INTO fulltext(rowid,normalized) VALUES(?,?)", (cursor.lastrowid, search_text))
                records.append({**record, **({"body": body} if include_body else {})})
        counts = {}
        for record in records:
            counts[record["id"]] = counts.get(record["id"], 0) + 1
        edges = []
        pdfs = {record["path"] for record in records if record.get("kind") == "pdf"}
        for record in records:
            if counts[record["id"]] == 1:
                for path in sorted(references.get(record["path"], set()) & pdfs):
                    if counts[path] == 1:
                        edges.append({"source": record["id"], "target": path, "type": "pdf_link"})
                for target, page in record.get("mentions", {}).items():
                    if counts.get(target) == 1:
                        edges.append({"source": record["id"], "target": target, "type": "mentions", "page": page})
            identity = record["id"]
            if counts[identity] > 1:
                warnings.append(f"Duplicate ID: {identity} ({record['path']})")
            for kind in ("related", "supersedes", "superseded_by"):
                targets = record["metadata"].get(kind, [])
                targets = targets if isinstance(targets, list) else [targets]
                for target in targets:
                    if not isinstance(target, str):
                        warnings.append(f"Invalid relationship: {identity}: {kind}")
                    elif target not in counts:
                        warnings.append(f"Missing target: {identity} → {target}")
                    elif counts[target] == counts[identity] == 1:
                        edges.append({"source": identity, "target": target, "type": kind})
        if db:
            for (relative,) in db.execute("SELECT path FROM documents").fetchall():
                if relative not in seen:
                    _delete_chunks(db, relative)
                    db.execute("DELETE FROM documents WHERE path=?", (relative,))
            db.execute("DELETE FROM workspace_info")
            db.execute("INSERT INTO workspace_info VALUES(?,?)", (str(root), time.time()))
            db.commit()
        return {"root": str(root), "records": records, "edges": edges, "warnings": warnings,
                "scan": {"milliseconds": round((time.perf_counter() - started) * 1000), "bytes": total},
                "search": {"available": bool(db), "engine": "SQLite FTS5 trigram + short literal fallback",
                           "freshness": "Snapshot; refresh after external edits or branch changes"}}
    finally:
        if db:
            db.close()


def search(directory, index, query, status=None, folder=None, offset=0, limit=50):
    root = Path(directory).resolve(strict=True)
    if not isinstance(query, str) or len(query) > 256 or not 0 <= offset <= 100000 or not 1 <= limit <= 50:
        raise ValueError("Invalid search query or page")
    terms = query.lower().split()
    if not terms or len(terms) > 32:
        return {"results": [], "total": 0, "offset": offset}
    if not Path(index).is_file():
        raise ValueError("Refresh workspace to build its search index")
    db = connect(index, root, readonly=True)
    db.row_factory = sqlite3.Row
    deadline = time.perf_counter() + 3
    db.set_progress_handler(lambda: int(time.perf_counter() > deadline), 1000)
    try:
        info = db.execute("SELECT root,scanned FROM workspace_info").fetchone()
        if not info:
            raise ValueError("Refresh workspace to build its search index")
        long_terms = [term for term in terms if len(term) >= 3]
        predicates = ["instr(c.normalized,?)>0" for _ in terms]
        params = list(terms)
        join, score = "", "0.0"
        if long_terms:
            join = "JOIN fulltext f ON f.rowid=c.rowid"
            predicates.insert(0, "fulltext MATCH ?")
            params.insert(0, " AND ".join('"' + term.replace('"', '""') + '"' for term in long_terms))
            score = "bm25(fulltext)"
        if status:
            predicates.append("json_extract(d.record,'$.status')=?")
            params.append(status)
        if folder:
            predicates.append("json_extract(d.record,'$.folder')=?")
            params.append(folder)
        base = f"FROM chunks c JOIN documents d ON d.path=c.path {join} WHERE " + " AND ".join(predicates)
        total = db.execute("SELECT count(DISTINCT c.path) " + base, params).fetchone()[0]
        # Materialize rank before applying window functions (FTS auxiliary
        # functions cannot be evaluated in every window-query context).
        sql = f"""WITH matches AS MATERIALIZED (
          SELECT c.*,d.record,d.hash,{score} AS score,
            CASE WHEN lower(json_extract(d.record,'$.id'))=? THEN 0
                 WHEN lower(c.path)=? THEN 1 ELSE 2 END AS exact_priority {base}
        ), ranked AS (
          SELECT *,row_number() OVER(PARTITION BY path ORDER BY exact_priority,score,line) AS n FROM matches
        ) SELECT * FROM ranked WHERE n=1 ORDER BY exact_priority,score,path LIMIT ? OFFSET ?"""
        output = []
        for row in db.execute(sql, [query.strip().lower(), query.strip().lower(), *params, limit, offset]):
            record = json.loads(row["record"])
            text = row["content"]
            locations = [text.lower().find(term) for term in terms if term in text.lower()]
            position = min(locations) if locations else 0
            begin = max(0, position - 80)
            output.append({**({"page": row["line"]} if record.get("kind") == "pdf" else {}),
                           "path": row["path"], "id": record["id"], "title": record["title"],
                           "status": record["status"], "heading": row["heading"], "line": row["line"],
                           "endLine": row["end_line"], "matchLine": row["line"] + text[:position].count("\n"),
                           "snippet": text[begin:begin + 260], "score": row["score"], "contentHash": row["hash"],
                           "reason": "Exact document ID/path" if row["exact_priority"] < 2 else "Section text" if locations else "Title, path, ID or normalized identifier"})
        return {"results": output, "total": total, "offset": offset, "scannedAt": info["scanned"],
                "freshness": "Snapshot; refresh after external edits or branch changes"}
    except sqlite3.OperationalError as exc:
        if "interrupted" in str(exc):
            raise ValueError("Search exceeded the 3 second query budget; narrow the query or filters") from exc
        raise ValueError("Search index unavailable; refresh or rebuild the disposable cache: " + str(exc)) from exc
    finally:
        db.close()
