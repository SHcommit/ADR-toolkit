"""Check that the environment has what ADR Toolkit needs to run."""
import shutil
import sys
from pathlib import Path

from scripts.core.config import resolve_adr_dir


def run(args) -> dict:
    errors = []

    if sys.version_info < (3, 9):
        errors.append({"code": "PYTHON_TOO_OLD", "detail": sys.version})

    git_path = shutil.which("git")

    root = Path(getattr(args, "root", ".")).resolve()
    directory = resolve_adr_dir(cli_dir=None, root=root)
    existing_dir = directory.relative_to(root).as_posix() if directory.is_dir() else None

    warnings = []
    if git_path is None:
        warnings.append({"code": "GIT_NOT_FOUND"})

    return {
        "ok": not errors,
        "operation": "preflight",
        "python_version": sys.version.split()[0],
        "git_available": git_path is not None,
        "existing_adr_directory": existing_dir,
        "warnings": warnings,
        "errors": errors,
    }
