<p align="center">
  <img src="../../apps/observatory/mascot/bookmark.png" width="112" height="112" alt="" />
</p>
<h1 align="center">ADR Toolkit</h1>
<p align="center"><strong>Consignez vos décisions en Markdown et retrouvez leurs raisons et les documents associés.</strong></p>
<p align="center"><a href="#premiers-pas">Premiers pas</a> &nbsp; · &nbsp; <a href="#installer-electron">Installer Electron</a> &nbsp; · &nbsp; <a href="#guide-de-l’interface">Guide de l’interface</a> &nbsp; · &nbsp; <a href="#installation">Installer le skill</a></p>

<p align="center"><a href="../../README.md">English</a> &nbsp; · &nbsp; <a href="README.ko.md">한국어</a> &nbsp; · &nbsp; <a href="README.ja.md">日本語</a> &nbsp; · &nbsp; <a href="README.zh.md">简体中文</a> &nbsp; · &nbsp; <a href="README.fr.md">Français</a> &nbsp; · &nbsp; <a href="README.es.md">Español</a> &nbsp; · &nbsp; <a href="README.de.md">Deutsch</a></p>

<p align="center">
  <a href="https://github.com/SHcommit/ADR-toolkit/releases/tag/v1.1.2"><img src="https://img.shields.io/badge/release-v1.1.2-0b8fd3?style=flat" alt="Release: v1.1.2" /></a>
  <img src="https://img.shields.io/badge/python-3.10%2B-3776ab?style=flat" alt="Python: 3.10+" />
  <a href="../../LICENSE"><img src="https://img.shields.io/badge/license-MIT-55aa00?style=flat" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/ADR_locales-8-7a2cb8?style=flat" alt="ADR locales: 8" />
  <img src="https://img.shields.io/badge/README_languages-7-0b8f3a?style=flat" alt="README languages: 7" />
</p>

ADR Toolkit est un outil Architecture Decision Record concu pour les agents.
Il inspecte d'abord le depot et les decisions existantes, pose seulement les
questions necessaires, enregistre les nouvelles decisions en MADR approuve, et
compare les diffs aux regles `constraints:` des ADR Accepted.

## Explorer 5 001 documents

L’application macOS affiche Northstar, un projet fictif de 5 000 fichiers Markdown et un PDF. Les cartes indiquent le statut actuel et les barres regroupent les décisions par mois.

![Explorer 5 001 documents](../images/demo-home.png)

## Premiers pas

Ouvrez [docs/decisions](../decisions/) et recherchez [ADR-0001](../decisions/0001-record-architecture-decisions.md). La lecture est possible sans compte IA ni skill.

Demandez à l’agent de repérer le dossier des ADR et de présenter les fichiers avant toute initialisation. Demandez un brouillon expliquant le délai exponentiel entre les tentatives de paiement, les alternatives, leurs inconvénients et les ADR liés. Vérifiez le thème `retries` et le module `payments`. Approuvez le texte, examinez le diff Git et vérifiez les règles en vigueur.

## Installer Electron

La version 1.1.2 contient uniquement le skill et le paquet Python. Sous macOS et Windows, installez Git et Node.js 22. Utilisez le terminal ou PowerShell.

```sh
git clone --branch develop https://github.com/SHcommit/ADR-toolkit.git
cd ADR-toolkit
```

À la racine du dépôt, [configurez Python pour votre système](../decision-observatory.md#run-locally). npm installe Electron.

```sh
cd apps/observatory
npm ci
npm run build
npm start
```

Pour relancer l’application, exécutez `npm start` dans son dossier. Redéfinissez `ADR_TOOLKIT_PYTHON` dans chaque nouveau terminal. Pour une [version vérifiée](../decision-observatory.md#install-a-desktop-build), utilisez le DMG arm64 ou x64 sous macOS, le fichier EXE ou le ZIP décompressé sous Windows x64. En cas de blocage, utilisez les sources.

## Guide de l’interface

**Settings → Language** · L’interface existe en anglais et en coréen. Cliquez sur **?** pour revoir la visite guidée.

### Rechercher dans le texte

La recherche `idempotency key` trouve trois documents Markdown et un PDF. Ouvrez la décision sur les tentatives de paiement pour accéder au paragraphe qui explique comment éviter un double débit.

![Rechercher dans le texte](../images/demo-search.png)

<details>
<summary>Comparer les modules</summary>

Dans Modules, comparez paiements et commandes. Les lignes indiquent les références explicites entre modules.

![Comparer les modules](../images/demo-modules.png)

</details>

<details>
<summary>Consulter les justificatifs</summary>

Related decisions affiche les six documents directement liés à ADR-0001, dont le rapport de test.

![Consulter les justificatifs](../images/demo-links.png)

</details>

<details>
<summary>Ouvrir un résultat PDF</summary>

Recherchez `original charge ID` pour ouvrir la page 2 du rapport. Trois demandes ont entraîné un seul débit.

![Ouvrir un résultat PDF](../images/demo-pdf.png)

</details>

|Vue|Utilisation|
|---|---|
| **Open project** | Détectez le dossier des ADR du projet ou indexez un dossier précis. Un fichier isolé s’ouvre en aperçu. |
| **Home · Activity** | Filtrez par statut. Les décisions acceptées depuis 365 jours sont proposées à la révision. Choisissez 12 mois, 30 jours ou le jour de la semaine. Cliquez sur une barre pour consulter les dates de décision ou les modifications Git locales. |
| **Decision map** | Les thèmes utilisent `tags`, les modules utilisent `module` ou le dossier. Les liens représentent les références explicites. Ouvrez un groupe et revenez avec Échap. |
| **Search · Document** | Recherchez un identifiant ou du texte, puis filtrez par statut et dossier. Accédez au paragraphe ou à la page PDF. Les scans sans texte ne sont pas interrogeables. Modifier ou déplacer un fichier Markdown change l’original. Les PDF sont en lecture seule. |
| **Local diagnostics** | Sous la carte figurent la durée d’indexation, la file, les erreurs et la latence après la première recherche. L’index local contient le texte. Actualisez après un changement de branche. Si l’indexation échoue après l’enregistrement, relancez uniquement l’indexation. |

Priorité des dossiers — `--dir` → `ADR_DIR` → `.adr-toolkit.json` (`adr_dir`) → `docs/decisions`.

La recherche exige les deux critères. Les ADR associés en satisfont au moins un. Vérifiez le chemin, les métadonnées et les références dans l’aperçu.

```sh
python skills/adr-toolkit/scripts/adr.py search --module payments --keyword retry
python skills/adr-toolkit/scripts/adr.py related --module payments --keyword retry
python skills/adr-toolkit/scripts/adr.py create --input draft.json --dry-run
```

## Fonctionnalites

| Operation | Description |
|---|---|
| **INIT** | Initialise `docs/decisions/`, le modele et ADR-0001. |
| **DISCOVER** | Cherche dans les manifests, le code et git history les decisions passees non documentees, puis prepare des brouillons d'ADR a approuver. |
| **RECORD** | Enregistre une nouvelle decision apres inspection du code, avec au plus 3 questions. |
| **CHECK** | Compare un diff aux `constraints:` des ADR Accepted et signale Related / Review required / Verified violation / No applicable constraint. |

## Installation

`skills/adr-toolkit/` est un paquet autonome. Copiez-le ou creez un symlink
vers l'emplacement ou votre harness cherche les skills, puis suivez le README
de l'adapter correspondant.

| Harness | Install |
|---|---|
| Claude Code | [`.claude-plugin/`](../../.claude-plugin/) |
| Codex CLI | [`adapters/codex/README.md`](../../adapters/codex/README.md) |
| Gemini CLI | [`adapters/gemini-cli/README.md`](../../adapters/gemini-cli/README.md) |
| Antigravity CLI | [`adapters/antigravity/README.md`](../../adapters/antigravity/README.md) |
| Cline CLI | [`adapters/cline/README.md`](../../adapters/cline/README.md) |
| Generic | [`adapters/generic/README.md`](../../adapters/generic/README.md) |

Sans AI harness, l'interface interactive CLI reste disponible.

```bash
python skills/adr-toolkit/scripts/adr.py create --interactive --json
```

## Langue et configuration du depot

Le texte determine par le coeur de l'outil prend en charge 8 locales:
`en`, `ko`, `ja`, `zh`, `fr`, `es`, `de`, `pt-BR`.

```bash
python skills/adr-toolkit/scripts/adr.py init --locale fr --dir docs/decisions --json
```

Cette commande cree `.adr-toolkit.json` a la racine du depot. Les commandes
suivantes utilisent la locale par defaut du depot. Un `--locale` explicite
remplace cette valeur pour une seule operation.

## Portee

- Le format MADR 4.x est utilise; aucun nouveau standard n'est cree.
- CHECK evalue uniquement les preuves structurelles exprimables par `constraints:`.
- INIT, CREATE et INDEX produisent du texte determine dans 8 locales.
- Le travail hors MVP est suivi dans [`project-roadmap.md`](../../project-roadmap.md).

## Contribution

Lisez d'abord [`AGENTS.md`](../../AGENTS.md). Il contient les regles communes
de travail et la politique de branches du depot.

## Licence

[MIT](../../LICENSE)
