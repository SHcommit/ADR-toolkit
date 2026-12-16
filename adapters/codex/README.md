# Codex CLI adapter

<img src="../../skills/adr-toolkit/assets/bookmark.png" width="64" alt="ADR Toolkit bookmark" />

Register the repository root. The marketplace entry points at the root
plugin, whose `.codex-plugin/plugin.json` supplies both the listing logo and
composer icon. Standalone skill installs use `skills/adr-toolkit/agents/openai.yaml`.
Keep the corresponding `assets/` directory when copying a skill.

## Install

Codex CLI's plugin CLI is **marketplace-based**: `codex plugin add` installs
a plugin from a marketplace root that Codex has already been told about, not
from a bare plugin directory. This repository is already a valid marketplace
root, because its `.claude-plugin/marketplace.json` is a manifest format
Codex CLI reads, so no extra manifest is needed.

1. Register this repository as a Codex marketplace and install the plugin:

   ```bash
   codex plugin marketplace add "$(pwd)"
   codex plugin add adr-toolkit@adr-toolkit-marketplace
   ```

   The marketplace name (`adr-toolkit-marketplace`) is the `"name"` field of
   `.claude-plugin/marketplace.json`; `codex plugin marketplace add` prints it
   on success, and `codex plugin marketplace list` shows it later.

2. Confirm Codex lists `adr-toolkit` as installed and enabled:

   ```bash
   codex plugin list
   ```

3. Optionally run
   `python skills/adr-toolkit/scripts/adr.py preflight --json` from your
   target repository to confirm the script layer works standalone.

No symlink is needed for repository-root installs. The separate manifest
under `adapters/codex/` is for integrators who assemble their own marketplace.
It includes a local copy of the icon. Supply the sibling `skills/adr-toolkit/`
directory when packaging that adapter.

## Verification

Codex CLI 0.178.0 installed the repository-root plugin into an isolated
`CODEX_HOME`. Its app server returned the bookmark for both `plugin/list`
and `skills/list`. The manifest version follows `skills/adr-toolkit/VERSION`.
Run `python scripts/sync_version.py --check` from the repository root to verify it.
