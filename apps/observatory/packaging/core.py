"""Only expose the workspace capabilities used by the desktop bridge."""
import sys

from scripts.adr import main

if __name__ == "__main__":
    if sys.argv[1:2] != ["workspace"]:
        raise SystemExit(2)
    sys.stdout.reconfigure(encoding="utf-8")
    raise SystemExit(main())
