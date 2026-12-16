# ADR Observatory

[Download for macOS and Windows](https://github.com/SHcommit/adr-observatory-downloads/releases).
Choose a release with assets for your platform. GitHub's automatic source
archives are for the download page and do not contain the app. The separate
desktop application includes its runtime and works without a skill or AI account.

## Install a desktop build

Download the installer and its matching `.sha256` file into the same folder.
Verify the checksum before opening it. A matching hash checks file integrity,
not the publisher's identity. These preview builds are unsigned on Windows
and lack Apple Developer ID notarization. If your system blocks one, keep
your security settings and wait for a signed release.

- **Mac** — Choose arm64 for Apple Silicon or x64 for Intel. In Terminal run
  `shasum -a 256 -c *.dmg.sha256`. Open the DMG after it reports OK and drag
  ADR Observatory into Applications.
- **Windows x64** — In PowerShell run `Get-FileHash *.exe -Algorithm SHA256`
  and compare the full hash with the text in the matching checksum file.
  Run the installer only if they match.

## First project

Select **Open project** to detect your ADR folder. Choose **Open exact folder**
to search a particular directory. Search by decision ID, title or phrase.
Text PDFs are read-only. Markdown saves and moves affect the original files.
See [local search](workspace-search.md) for index contents and limitations.

## Home activity

Decision dates use the dates in your documents. Git changes use local commits.
An older accepted decision is a review candidate and may still be valid.

## Recovery and local diagnostics

Refresh after switching branches. If a save or move succeeded but indexing
failed, retry indexing without repeating the file change. Local diagnostics
show failed operations, queue state and search timing after a search.
