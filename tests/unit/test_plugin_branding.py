import json
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
SKILL = ROOT / "skills/adr-toolkit"
LOGO = (SKILL / "assets/bookmark.png").read_bytes()


def check_logo(base, relative):
    path = (base / relative).resolve()
    assert path.is_relative_to(base)
    assert path.read_bytes() == LOGO


def test_standalone_skill_bundles_icons():
    ui = yaml.safe_load((SKILL / "agents/openai.yaml").read_text(encoding="utf-8"))["interface"]
    for key in ("icon_small", "icon_large"):
        check_logo(SKILL, ui[key])


def test_listing_icons_are_local_to_each_plugin():
    for base in (ROOT, ROOT / "adapters/codex"):
        plugin = json.loads((base / ".codex-plugin/plugin.json").read_text(encoding="utf-8"))
        for key in ("logo", "composerIcon"):
            check_logo(base, plugin["interface"][key])
    claude = json.loads((ROOT / ".claude-plugin/plugin.json").read_text(encoding="utf-8"))
    check_logo(ROOT, claude["icon"])
    base = ROOT / "adapters/antigravity"
    check_logo(base, json.loads((base / "plugin.json").read_text(encoding="utf-8"))["logo"])
