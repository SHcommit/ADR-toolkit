<p align="center">
  <img src="../../skills/adr-toolkit/assets/bookmark.png" width="112" height="112" alt="" />
</p>
<h1 align="center">ADR Toolkit</h1>
<p align="center"><strong>Registra decisiones en Markdown y encuentra sus motivos y documentos relacionados.</strong></p>
<p align="center"><a href="#primeros-pasos">Primeros pasos</a> &nbsp; · &nbsp; <a href="#instalar-electron">Instalar Electron</a> &nbsp; · &nbsp; <a href="#guía-de-la-interfaz">Guía de la interfaz</a> &nbsp; · &nbsp; <a href="#instalacion">Instalar la habilidad</a></p>

<p align="center"><a href="../../README.md">English</a> &nbsp; · &nbsp; <a href="README.ko.md">한국어</a> &nbsp; · &nbsp; <a href="README.ja.md">日本語</a> &nbsp; · &nbsp; <a href="README.zh.md">简体中文</a> &nbsp; · &nbsp; <a href="README.fr.md">Français</a> &nbsp; · &nbsp; <a href="README.es.md">Español</a> &nbsp; · &nbsp; <a href="README.de.md">Deutsch</a></p>

<p align="center">
  <a href="https://github.com/SHcommit/ADR-toolkit/releases/tag/v1.1.2"><img src="https://img.shields.io/badge/release-v1.1.2-0b8fd3?style=flat" alt="Release: v1.1.2" /></a>
  <img src="https://img.shields.io/badge/python-3.10%2B-3776ab?style=flat" alt="Python: 3.10+" />
  <a href="../../LICENSE"><img src="https://img.shields.io/badge/license-MIT-55aa00?style=flat" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/ADR_locales-8-7a2cb8?style=flat" alt="ADR locales: 8" />
  <img src="https://img.shields.io/badge/README_languages-7-0b8f3a?style=flat" alt="README languages: 7" />
</p>

ADR Toolkit es una herramienta Architecture Decision Record nativa para
agentes. Inspecciona primero el repositorio y las decisiones existentes,
pregunta solo lo necesario, registra nuevas decisiones como MADR aprobado y
compara diffs con las reglas `constraints:` de los ADR Accepted.

> ADR Toolkit pasó de [SHcommit/ADR-toolkit](https://github.com/SHcommit/ADR-toolkit) a [adr-toolkit/ADR-toolkit](https://github.com/adr-toolkit/ADR-toolkit). El enlace anterior redirige aquí. [Ver los commits de @SHcommit](https://github.com/adr-toolkit/ADR-toolkit/commits/master/?author=SHcommit)

## ADR Observatory · Descargar

**[Mac (Apple Silicon)](https://github.com/adr-toolkit/adr-observatory-downloads/releases/download/v1.1.2/ADR-Observatory-1.1.2-macOS-arm64.dmg)** · **[Mac (Intel)](https://github.com/adr-toolkit/adr-observatory-downloads/releases/download/v1.1.2/ADR-Observatory-1.1.2-macOS-x64.dmg)** · **[Windows (x64)](https://github.com/adr-toolkit/adr-observatory-downloads/releases/download/v1.1.2/ADR-Observatory-1.1.2-Windows-x64.exe)**

[v1.1.2 · SHA-256](https://github.com/adr-toolkit/adr-observatory-downloads/releases/tag/v1.1.2) · Vista previa · macOS sin notarizar, Windows sin firmar

### Explora 5.001 documentos

La aplicación para macOS muestra Northstar, un proyecto ficticio con 5.000 archivos Markdown y un PDF. Las tarjetas indican el estado actual y las barras agrupan las decisiones por mes.

![Explora 5.001 documentos](../images/demo-home.png)

### Busca en el texto

Busca `idempotency key` para encontrar tres documentos Markdown y un PDF. Abre la decisión sobre reintentos de pago para ir al párrafo que explica cómo evitar cobros duplicados.

![Busca en el texto](../images/demo-search.png)

<details>
<summary>Comparar módulos</summary>

En Modules, compara pagos y pedidos. Las líneas indican referencias explícitas entre módulos.

![Comparar módulos](../images/demo-modules.png)

</details>

<details>
<summary>Seguir las referencias</summary>

Related decisions muestra los seis documentos vinculados directamente a ADR-0001, incluido el informe de pruebas.

![Seguir las referencias](../images/demo-links.png)

</details>

<details>
<summary>Abrir un resultado en PDF</summary>

Busca `original charge ID` para abrir la página 2 del informe. Tres solicitudes generaron un solo cobro.

![Abrir un resultado en PDF](../images/demo-pdf.png)

</details>

## Primeros pasos

Abre [docs/decisions](../decisions/) y busca [ADR-0001](../decisions/0001-record-architecture-decisions.md). Para leer no necesitas una cuenta de IA ni instalar la habilidad.

Pide al agente que localice la carpeta de ADR y muestre los archivos antes de inicializarla. Solicita un borrador sobre la espera exponencial entre reintentos de pago, con alternativas, costes y ADR relacionados. Confirma el tema `retries` y el módulo `payments`. Aprueba el borrador, revisa el diff de Git y comprueba las reglas vigentes.

## Instalar Electron

[Descarga ADR Observatory para macOS o Windows](https://github.com/adr-toolkit/adr-observatory-downloads/releases). No necesitas la habilidad, una cuenta de IA, Node.js ni Python. Verifica el archivo, instala la aplicación y elige **Open project**.

## Guía de la interfaz

**Settings → Language** · La interfaz está en inglés y coreano. Pulsa **?** para repetir la introducción.

|Sección|Uso|
|---|---|
| **Open project** | Detecta la carpeta de ADR del proyecto o indexa una carpeta concreta. Un archivo suelto solo se abre en vista previa. |
| **Home · Activity** | Filtra por estado. Las decisiones aceptadas hace 365 días se marcan para revisión. Elige 12 meses, 30 días o día de la semana. Pulsa una barra para ver fechas de decisión o cambios locales de Git. |
| **Decision map** | Los temas usan `tags`, los módulos usan `module` o la carpeta y los enlaces son referencias explícitas. Abre un grupo y vuelve con Esc. |
| **Search · Document** | Busca por ID o texto y filtra por estado y carpeta. Salta al párrafo o a la página del PDF. Los escaneos sin texto no se pueden buscar. Editar o mover modifica el Markdown original. Los PDF son de solo lectura. |
| **Local diagnostics** | Debajo del mapa verás tiempo de indexación, cola, fallos y latencia tras la primera búsqueda. El índice local guarda el texto. Actualiza al cambiar de rama. Si falla la indexación después de guardar, repite solo la indexación. |

Orden de prioridad de carpetas — `--dir` → `ADR_DIR` → `.adr-toolkit.json` (`adr_dir`) → `docs/decisions`.

La búsqueda exige ambos criterios. Los documentos relacionados cumplen al menos uno. Revisa ruta, metadatos y referencias en la vista previa.

```sh
python skills/adr-toolkit/scripts/adr.py search --module payments --keyword retry
python skills/adr-toolkit/scripts/adr.py related --module payments --keyword retry
python skills/adr-toolkit/scripts/adr.py create --input draft.json --dry-run
```

## Funciones

| Operation | Descripcion |
|---|---|
| **INIT** | Inicializa `docs/decisions/`, la plantilla y ADR-0001. |
| **DISCOVER** | Busca en manifests, codigo y git history decisiones historicas no documentadas, y prepara borradores de ADR para aprobar. |
| **RECORD** | Registra una nueva decision tras inspeccionar el codigo, con un maximo de 3 preguntas. |
| **CHECK** | Compara un diff con `constraints:` de ADR Accepted e informa Related / Review required / Verified violation / No applicable constraint. |

## Instalacion

`skills/adr-toolkit/` es un paquete autocontenido. Copialo o crea un symlink
en el lugar donde tu harness busca skills, y sigue el README del adapter
correspondiente.

| Harness | Install |
|---|---|
| Claude Code | [`.claude-plugin/`](../../.claude-plugin/) |
| Codex CLI | [`adapters/codex/README.md`](../../adapters/codex/README.md) |
| Gemini CLI | [`adapters/gemini-cli/README.md`](../../adapters/gemini-cli/README.md) |
| Antigravity CLI | [`adapters/antigravity/README.md`](../../adapters/antigravity/README.md) |
| Cline CLI | [`adapters/cline/README.md`](../../adapters/cline/README.md) |
| Generic | [`adapters/generic/README.md`](../../adapters/generic/README.md) |

Sin AI harness tambien puedes usar la CLI interactiva.

```bash
python skills/adr-toolkit/scripts/adr.py create --interactive --json
```

## Idioma y configuracion del repositorio

El texto deterministico del nucleo de la herramienta admite 8 locales:
`en`, `ko`, `ja`, `zh`, `fr`, `es`, `de`, `pt-BR`.

```bash
python skills/adr-toolkit/scripts/adr.py init --locale es --dir docs/decisions --json
```

Este comando crea `.adr-toolkit.json` en la raiz del repositorio. Los comandos
siguientes usan el locale por defecto del repositorio. Un `--locale` explicito
lo reemplaza para una sola operacion.

## Alcance

- Usa el formato MADR 4.x; no crea un nuevo estandar.
- CHECK evalua solo evidencia estructural expresable mediante `constraints:`.
- INIT, CREATE e INDEX generan salida deterministica en 8 locales.
- El trabajo fuera del MVP se registra en [`project-roadmap.md`](../../project-roadmap.md).

## Contribuir

Lee primero [`AGENTS.md`](../../AGENTS.md). Contiene las reglas comunes de
trabajo y la politica de ramas del repositorio.

## Licencia

[MIT](../../LICENSE)
