"""Assign the next ADR ID and write a new ADR file from an approved draft."""
import json
import sys
from datetime import date
from pathlib import Path

from scripts.core import atomic_io
from scripts.core import constraints
from scripts.core import frontmatter as fm
from scripts.core import identifiers
from scripts.core.config import ConfigError, resolve_locale
from scripts.core.locale import DEFAULT_LOCALE
from scripts.core.rendering import interactive_prompts, render_minimal
from scripts.core.repository_paths import resolve_from_root_or_error
from scripts.core.schema import ID_RE, validate_frontmatter
from scripts.core.adr_directory import iter_adr_files

REQUIRED_DRAFT_FIELDS = {"title", "status", "body"}


def _build_frontmatter(draft: dict, next_num: int, locale: str) -> dict:
    return {
        "id": f"ADR-{next_num:04d}",
        "title": draft["title"],
        "status": draft["status"],
        "date": draft.get("date") or date.today().isoformat(),
        "locale": locale,
        "decision_makers": draft.get("decision_makers", []),
        "related": draft.get("related", []),
        "affected_paths": draft.get("affected_paths", []),
        "tags": draft.get("tags", []),
        **({"module": draft["module"]} if "module" in draft else {}),
        "retrospective": draft.get("retrospective", False),
    }


def _creation_errors(directory, data):
    errors = validate_frontmatter(data)
    if errors or not data["related"]:
        return errors
    ids = {}
    for path, parsed in iter_adr_files(directory):
        if parsed is None or path.is_symlink():
            continue
        try:
            fields, _ = fm.parse(path.read_text(encoding="utf-8"))
        except (fm.FrontmatterError, UnicodeError):
            continue
        identity = fields.get("id")
        if isinstance(identity, str):
            ids.setdefault(identity, []).append(parsed[0])
    seen = set()
    for target in data["related"]:
        if not isinstance(target, str) or not ID_RE.fullmatch(target):
            errors.append(f"Invalid related ID: {target!r}")
            continue
        if target == data["id"]:
            errors.append(f"Self reference: {target}")
        elif target in seen:
            errors.append(f"Repeated relationship: {target}")
        elif target not in ids:
            errors.append(f"Missing target: {target}")
        elif ids[target] != [int(target[4:])]:
            errors.append(f"Ambiguous or mismatched target: {target}")
        seen.add(target)
    return errors


def _prompt(input_fn, question: str) -> str:
    print(question, file=sys.stderr)
    print("> ", end="", file=sys.stderr)
    return input_fn("").strip()


def gather_draft_interactively(locale: str = DEFAULT_LOCALE, input_fn=None) -> dict:
    if input_fn is None:
        input_fn = input
    prompts = interactive_prompts(locale)
    title = _prompt(input_fn, prompts[0])
    problem = _prompt(input_fn, prompts[1])
    options_raw = _prompt(input_fn, prompts[2])
    options = [o.strip() for o in options_raw.split(",") if o.strip()]
    decision = _prompt(input_fn, prompts[3])
    rationale = _prompt(input_fn, prompts[4])
    good = _prompt(input_fn, prompts[5])
    bad = _prompt(input_fn, prompts[6])
    confirmation = _prompt(input_fn, prompts[7])
    revisit = _prompt(input_fn, prompts[8])

    body = render_minimal(locale, {
        "title": title,
        "problem": problem,
        "options": options or [decision],
        "decision": decision,
        "rationale": rationale,
        "good": good,
        "bad": bad,
        "confirmation": confirmation,
        "revisit": revisit,
    })

    return {"title": title, "status": "proposed", "body": body, "locale": locale}


def run(args) -> dict:
    dry_run = getattr(args, "dry_run", False)
    root = Path(getattr(args, "root", "."))

    if getattr(args, "interactive", False):
        try:
            locale = resolve_locale(
                cli_locale=getattr(args, "locale", None),
                draft_locale=None,
                root=root,
            )
        except ConfigError as exc:
            return {
                "ok": False,
                "operation": "create",
                "errors": [{"code": "CONFIG_ERROR", "detail": str(exc)}],
            }
        draft = gather_draft_interactively(locale)
    else:
        input_path = getattr(args, "input", None)
        if not input_path:
            return {
                "ok": False,
                "operation": "create",
                "errors": [{"code": "MISSING_INPUT_OR_INTERACTIVE"}],
            }
        try:
            raw_draft = Path(input_path).read_text(encoding="utf-8")
        except FileNotFoundError:
            return {
                "ok": False,
                "operation": "create",
                "errors": [{"code": "DRAFT_FILE_NOT_FOUND", "path": input_path}],
            }
        try:
            draft = json.loads(raw_draft)
        except json.JSONDecodeError as exc:
            return {
                "ok": False,
                "operation": "create",
                "errors": [{"code": "DRAFT_FILE_INVALID_JSON", "path": input_path, "detail": str(exc)}],
            }

        try:
            locale = resolve_locale(
                cli_locale=getattr(args, "locale", None),
                draft_locale=draft.get("locale"),
                root=root,
            )
        except ConfigError as exc:
            return {
                "ok": False,
                "operation": "create",
                "errors": [{"code": "CONFIG_ERROR", "detail": str(exc)}],
            }

    adr_dir, error = resolve_from_root_or_error(root, args.dir, operation="create")
    if error:
        return error
    missing = REQUIRED_DRAFT_FIELDS - draft.keys()
    if missing:
        return {
            "ok": False,
            "operation": "create",
            "errors": [{"code": "MISSING_DRAFT_FIELD", "fields": sorted(missing)}],
        }

    module = getattr(args, "module", None)
    if module is not None:
        if "module" in draft and draft["module"] != module:
            return {"ok": False, "operation": "create", "errors": [{"code": "CONFLICTING_MODULE_INPUT"}]}
        draft["module"] = module
    tags = draft.get("tags", [])
    if isinstance(tags, list) and all(isinstance(tag, str) for tag in tags):
        draft["tags"] = list(dict.fromkeys(tags + (getattr(args, "topic", None) or [])))

    cli_slug = getattr(args, "slug", None)
    draft_slug = draft.get("slug")
    if cli_slug is not None and draft_slug is not None and cli_slug != draft_slug:
        return {
            "ok": False,
            "operation": "create",
            "errors": [{"code": "CONFLICTING_SLUG_INPUT"}],
        }
    try:
        slug = identifiers.slug_for_title(draft["title"], cli_slug or draft_slug)
    except ValueError as exc:
        return {
            "ok": False,
            "operation": "create",
            "errors": [{"code": "INVALID_SLUG", "detail": str(exc)}],
        }

    if dry_run:
        # A dry run must not create anything on disk -- not even adr_dir or
        # a lock file -- so ID allocation here is an unprotected preview. A
        # concurrent real `create` could take this exact ID before one
        # actually runs; that's fine since nothing here is persisted.
        next_num = identifiers.next_id(adr_dir)
        filename = identifiers.format_filename(next_num, slug)
        target = adr_dir / filename

        if target.exists():
            return {
                "ok": False,
                "operation": "create",
                "errors": [{"code": "FILE_ALREADY_EXISTS", "path": str(target)}],
            }

        frontmatter_data = _build_frontmatter(draft, next_num, locale)
        schema_errors = _creation_errors(adr_dir, frontmatter_data)
        if schema_errors:
            return {
                "ok": False,
                "operation": "create",
                "errors": [{"code": "SCHEMA_ERROR", "detail": e} for e in schema_errors],
            }

        return {
            "ok": True,
            "operation": "create",
            "dry_run": True,
            "would_create": str(target),
            "id": frontmatter_data["id"],
            "frontmatter": frontmatter_data,
            "warnings": constraints.lint(draft["body"]),
        }

    with atomic_io.adr_directory_lock(adr_dir):
        next_num = identifiers.next_id(adr_dir)
        filename = identifiers.format_filename(next_num, slug)
        target = adr_dir / filename

        if target.exists():
            return {
                "ok": False,
                "operation": "create",
                "errors": [{"code": "FILE_ALREADY_EXISTS", "path": str(target)}],
            }

        frontmatter_data = _build_frontmatter(draft, next_num, locale)
        schema_errors = _creation_errors(adr_dir, frontmatter_data)
        if schema_errors:
            return {
                "ok": False,
                "operation": "create",
                "errors": [{"code": "SCHEMA_ERROR", "detail": e} for e in schema_errors],
            }

        content = fm.serialize(frontmatter_data, draft["body"].strip() + "\n")
        atomic_io.atomic_write_text(target, content)

        return {
            "ok": True,
            "operation": "create",
            "dry_run": False,
            "created": str(target),
            "id": frontmatter_data["id"],
            "frontmatter": frontmatter_data,
            "warnings": constraints.lint(draft["body"]),
        }
