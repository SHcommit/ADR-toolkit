"""Optional read-only workspace scan and section search commands."""
from scripts.core import workspace
import json
import sys


def run(args):
    try:
        return _run(args)
    except (ValueError, OSError) as exc:
        return {"ok": False, "operation": "workspace", "errors": [{"code": "WORKSPACE_ERROR", "detail": str(exc)}]}


def _run(args):
    if args.action == "scan":
        result = workspace.scan(args.root, args.cache, args.include_body)
    elif args.action == "validate":
        payload = json.loads(sys.stdin.buffer.read(8 * 1024 * 1024))
        result = workspace.validate_edit(payload["expected"], payload["body"])
    elif args.action == "move-plan":
        if not args.source or not args.destination:
            raise ValueError("Move plan requires --source and --destination")
        result = workspace.move_plan(args.root, args.source, args.destination)
    else:
        if not args.cache:
            raise ValueError("Search requires --cache from a successful workspace scan")
        result = workspace.search(args.root, args.cache, args.query, args.status,
                                  args.folder, args.offset, args.limit)
    return {"ok": True, "operation": "workspace", **result}
