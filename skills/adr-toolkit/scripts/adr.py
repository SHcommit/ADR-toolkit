#!/usr/bin/env python3
"""Single entrypoint for all ADR Toolkit deterministic operations."""
import argparse
import json
import logging
import os
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from scripts.commands import (
    check,
    create,
    diff,
    discover,
    doctor,
    exception,
    graph,
    index,
    init,
    preflight,
    related,
    search,
    significance,
    status,
    supersede,
    validate,
    workspace,
)
from scripts.core.config import ConfigError, DEFAULT_ADR_DIR, resolve_adr_dir
from scripts.core.repository_paths import PathEscapesRootError, resolve_from_root
from scripts.core.lifecycle import STATUSES
from scripts.core.locale import SUPPORTED_LOCALES
from scripts.core.telemetry import get_logger


def _add_json_flag(parser: argparse.ArgumentParser) -> None:
    # Every command always prints JSON to stdout (see main()) — there is no
    # human-readable mode. This flag exists only for documentation clarity
    # and backward compatibility with commands that already pass it;
    # omitting it changes nothing.
    parser.add_argument(
        "--json",
        action="store_true",
        help="No effect: output is always JSON. Kept for backward compatibility.",
    )


def _add_diff_mode_arguments(parser: argparse.ArgumentParser) -> None:
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--staged", action="store_true")
    modes.add_argument("--uncommitted", action="store_true")
    modes.add_argument("--since")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="adr.py")
    parser.add_argument(
        "--diagnostic", action="store_true",
        help="Add an elapsed_ms timing field to the JSON result. Must "
             "precede the operation name, e.g. `adr.py --diagnostic check`.",
    )
    log_group = parser.add_mutually_exclusive_group()
    log_group.add_argument("--verbose", "-v", action="store_true", help="Enable verbose logging")
    log_group.add_argument("--debug", action="store_true", help="Enable debug logging")
    log_group.add_argument("--quiet", "-q", action="store_true", help="Suppress non-essential log output")

    sub = parser.add_subparsers(dest="operation", required=True)

    p_workspace = sub.add_parser("workspace", help="Read-only document scan and local section search")
    p_workspace.add_argument("action", choices=["scan", "search", "validate", "move-plan"])
    p_workspace.add_argument("--root", required=True)
    p_workspace.add_argument("--cache", help="Disposable SQLite path outside source workspace")
    p_workspace.add_argument("--include-body", action="store_true")
    p_workspace.add_argument("--query", default="")
    p_workspace.add_argument("--status")
    p_workspace.add_argument("--folder")
    p_workspace.add_argument("--source")
    p_workspace.add_argument("--destination")
    p_workspace.add_argument("--offset", type=int, default=0)
    p_workspace.add_argument("--limit", type=int, default=50)
    _add_json_flag(p_workspace)

    p_preflight = sub.add_parser("preflight")
    _add_json_flag(p_preflight)
    p_preflight.add_argument("--root", default=".")

    p_discover = sub.add_parser("discover")
    _add_json_flag(p_discover)
    p_discover.add_argument("--root", default=".")

    p_init = sub.add_parser("init")
    p_init.add_argument("--dir")
    p_init.add_argument("--root", default=".")
    p_init.add_argument("--locale", choices=SUPPORTED_LOCALES)
    p_init.add_argument("--dry-run", dest="dry_run", action="store_true")
    _add_json_flag(p_init)

    p_create = sub.add_parser("create")
    p_create.add_argument("--input")
    p_create.add_argument("--interactive", action="store_true")
    p_create.add_argument("--dir")
    p_create.add_argument("--root", default=".")
    p_create.add_argument("--locale", choices=SUPPORTED_LOCALES)
    p_create.add_argument("--slug")
    p_create.add_argument("--module", help="Primary owning module for the decision map")
    p_create.add_argument("--topic", action="append", help="Topic tag (repeatable)")
    p_create.add_argument("--dry-run", dest="dry_run", action="store_true")
    _add_json_flag(p_create)

    p_index = sub.add_parser("index")
    p_index.add_argument("--dir")
    p_index.add_argument("--root", default=".")
    p_index.add_argument("--locale", choices=SUPPORTED_LOCALES)
    _add_json_flag(p_index)

    p_related = sub.add_parser("related")
    p_related.add_argument("--paths", nargs="*")
    p_related.add_argument("--tags", nargs="*")
    p_related.add_argument("--keyword")
    p_related.add_argument("--module")
    p_related.add_argument("--dir")
    p_related.add_argument("--root", default=".")
    _add_json_flag(p_related)

    p_significance = sub.add_parser("significance")
    p_significance.add_argument("--input", required=True)
    _add_json_flag(p_significance)

    p_validate = sub.add_parser("validate")
    p_validate.add_argument("--dir")
    p_validate.add_argument("--root", default=".")
    _add_json_flag(p_validate)

    p_status = sub.add_parser("status")
    p_status.add_argument("adr_number", type=int)
    p_status.add_argument("--to", required=True)
    p_status.add_argument("--dir")
    p_status.add_argument("--root", default=".")
    p_status.add_argument("--dry-run", dest="dry_run", action="store_true")
    _add_json_flag(p_status)

    p_deprecate = sub.add_parser("deprecate")
    p_deprecate.add_argument("adr_number", type=int)
    p_deprecate.add_argument("--dir")
    p_deprecate.add_argument("--root", default=".")
    p_deprecate.add_argument("--dry-run", dest="dry_run", action="store_true")
    _add_json_flag(p_deprecate)
    p_deprecate.set_defaults(to="deprecated")

    p_supersede = sub.add_parser("supersede")
    p_supersede.add_argument("adr_number", type=int)
    p_supersede.add_argument("--by", type=int, required=True)
    p_supersede.add_argument("--dir")
    p_supersede.add_argument("--root", default=".")
    p_supersede.add_argument("--dry-run", dest="dry_run", action="store_true")
    _add_json_flag(p_supersede)

    p_diff = sub.add_parser("diff")
    _add_diff_mode_arguments(p_diff)
    p_diff.add_argument("--root", default=".")
    _add_json_flag(p_diff)

    p_check = sub.add_parser("check")
    _add_diff_mode_arguments(p_check)
    p_check.add_argument("--root", default=".")
    p_check.add_argument("--dir")
    _add_json_flag(p_check)

    p_exception = sub.add_parser("exception")
    p_exception.add_argument("--input", required=True)
    p_exception.add_argument("--dir")
    p_exception.add_argument("--root", default=".")
    p_exception.add_argument("--dry-run", dest="dry_run", action="store_true")
    _add_json_flag(p_exception)

    p_graph = sub.add_parser("graph")
    p_graph.add_argument("--dir")
    p_graph.add_argument("--root", default=".")
    p_graph.add_argument("--format", choices=("mermaid", "svg", "both"), default="both")
    p_graph.add_argument("--output")
    _add_json_flag(p_graph)

    p_search = sub.add_parser("search")
    p_search.add_argument("--id")
    p_search.add_argument("--keyword")
    p_search.add_argument("--module")
    p_search.add_argument("--tags", nargs="*")
    p_search.add_argument("--status", choices=sorted(STATUSES))
    p_search.add_argument("--path")
    p_search.add_argument("--limit", type=int)
    p_search.add_argument("--dir")
    p_search.add_argument("--root", default=".")
    _add_json_flag(p_search)

    p_doctor = sub.add_parser("doctor")
    p_doctor.add_argument("--root", default=".")
    p_doctor.add_argument("--dir")
    _add_json_flag(p_doctor)

    return parser


HANDLERS = {
    "workspace": workspace.run,
    "preflight": preflight.run,
    "discover": discover.run,
    "init": init.run,
    "create": create.run,
    "index": index.run,
    "related": related.run,
    "significance": significance.run,
    "validate": validate.run,
    "status": status.run,
    "deprecate": status.run,
    "supersede": supersede.run,
    "diff": diff.run,
    "check": check.run,
    "exception": exception.run,
    "graph": graph.run,
    "search": search.run,
    "doctor": doctor.run,
}


def _configure_logging(args: argparse.Namespace) -> None:
    if getattr(args, "debug", False):
        level = logging.DEBUG
    elif getattr(args, "verbose", False):
        level = logging.INFO
    elif getattr(args, "quiet", False):
        level = logging.ERROR
    else:
        level = logging.WARNING

    logging.basicConfig(level=level, format="%(levelname)s: %(message)s", stream=sys.stderr)


def main(argv=None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    _configure_logging(args)

    started_at = time.perf_counter()
    try:
        if hasattr(args, "dir"):
            root = Path(args.root)
            if args.dir is None:
                try:
                    args.dir = resolve_adr_dir(cli_dir=None, root=root).relative_to(root).as_posix()
                except ConfigError:
                    if args.operation != "doctor":
                        raise
                    args.dir = DEFAULT_ADR_DIR
            if args.operation in {"related", "search", "status", "deprecate", "supersede"}:
                args.dir = str(resolve_from_root(root, args.dir))
        result = HANDLERS[args.operation](args)
    except (ConfigError, PathEscapesRootError) as exc:
        result = {"ok": False, "operation": args.operation,
                  "errors": [{"code": exc.error_code, "detail": str(exc)}]}
    except Exception as exc:  # noqa: BLE001 - last-resort safety net for the JSON-only-stdout contract
        logger = get_logger(args.operation)
        logger.exception("operation failed")
        result = {
            "ok": False,
            "operation": args.operation,
            "errors": [{
                "code": "INTERNAL_ERROR",
                "detail": str(exc),
                "correlation_id": logger.extra["correlation_id"],
            }],
        }
    if getattr(args, "diagnostic", False):
        result["_diagnostics"] = {"elapsed_ms": round((time.perf_counter() - started_at) * 1000, 1)}
    print(json.dumps(result, indent=2, ensure_ascii=False))
    if sys.stderr.isatty() and not os.environ.get("ADR_TOOLKIT_NO_COLOR") and not getattr(args, "quiet", False):
        status_word = "ok" if result.get("ok") else "FAILED"
        print(f"\033[2m→ {args.operation} {status_word}\033[0m", file=sys.stderr)
    return 0 if result.get("ok") else 1



if __name__ == "__main__":
    sys.exit(main())
