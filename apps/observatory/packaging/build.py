"""Build native desktop installers or a checksum-verified Windows x64 ZIP."""
import hashlib
import json
import os
from pathlib import Path
import platform
import plistlib
import shutil
import subprocess
import sys
import tempfile
from urllib.request import urlopen
import zipfile

APP = Path(__file__).resolve().parents[1]
ROOT = APP.parents[1]
NAME = "ADR Observatory"
PORTABLE = sys.argv[1:] == ["--windows-zip"]
MAC = sys.platform == "darwin" and not PORTABLE
OUTPUT = APP / "installers"
VERSION = (ROOT / "skills/adr-toolkit/VERSION").read_text().strip()
ELECTRON = Path(os.environ.get("ADR_ELECTRON_DIST", APP / "node_modules/electron/dist"))


def run(*args):
    subprocess.run([str(a) for a in args], check=True, cwd=APP)


def freeze(work, resources):
    run(sys.executable, "-m", "PyInstaller", "--noconfirm", "--onedir", "--noupx",
        "--name", "adr-core", "--paths", ROOT / "skills/adr-toolkit",
        "--distpath", resources, "--specpath", work, "--workpath", work / "build",
        "--log-level", "WARN", APP / "packaging/core.py")


def extract_verified(url, digest, directory):
    with urlopen(url, timeout=120) as response, tempfile.TemporaryFile() as archive:
        shutil.copyfileobj(response, archive)
        archive.seek(0)
        if hashlib.file_digest(archive, "sha256").hexdigest() != digest:
            raise RuntimeError(f"Checksum mismatch for {url}")
        archive.seek(0)
        with zipfile.ZipFile(archive) as bundle:
            bundle.extractall(directory)


def windows_core(resources):
    core = resources / "adr-core"
    # CPython release checksum from python.org/downloads/release/python-31411/
    extract_verified("https://www.python.org/ftp/python/3.14.11/python-3.14.11-embed-amd64.zip",
                     "52b9775fe08eb7344068fb2ea161482cd78fdccbbe921603271cd60aaaec5964", core)
    shutil.copy2(APP / "packaging/core.py", core)
    for source in (ROOT / "skills/adr-toolkit/scripts").rglob("*.py"):
        target = core / source.relative_to(ROOT / "skills/adr-toolkit")
        target.parent.mkdir(exist_ok=True, parents=True)
        shutil.copy2(source, target)


def test_core(work, resources):
    core = resources / "adr-core"
    command = [core / "adr-core"] if MAC else [core / "python.exe", "-X", "utf8", core / "core.py"]
    docs = work / "Example 한글"
    docs.mkdir()
    (docs / "choice.md").write_text("# Local\n## Evidence\n결제 retry", encoding="utf-8")
    for action in ("scan", "search"):
        raw = subprocess.check_output([*command, "workspace", action, "--root", docs,
                                       "--cache", work / "cache.db", "--query", "결제"])
        result = json.loads(raw)
        if not result["ok"] or (action == "search" and result["total"] != 1):
            raise RuntimeError("Bundled SQLite search failed")


def stage_app(work, stage, electron):
    if MAC:
        bundle = stage / (NAME + ".app")
        run("ditto", electron / "Electron.app", bundle)
        contents = bundle / "Contents"
        resources = contents / "Resources"
        info = contents / "Info.plist"
        props = plistlib.loads(info.read_bytes())
        (contents / "MacOS" / props["CFBundleExecutable"]).rename(contents / "MacOS" / NAME)
        props.update(CFBundleExecutable=NAME, CFBundleName=NAME, CFBundleDisplayName=NAME,
                     CFBundleIdentifier="org.adrtoolkit.observatory",
                     CFBundleShortVersionString=VERSION, CFBundleVersion=VERSION)
        info.write_bytes(plistlib.dumps(props))
        binary = contents / "MacOS" / props["CFBundleExecutable"]
    else:
        shutil.copytree(electron, stage, dirs_exist_ok=True)
        binary = stage / (NAME + ".exe")
        (stage / "electron.exe").rename(binary)
        resources = stage / "resources"
    (resources / "default_app.asar").unlink(missing_ok=True)
    target = resources / "app"
    shutil.copytree(APP / "dist", target / "dist")
    for name in ("main", "preload", "core-bridge", "diagnostics", "workspace"):
        shutil.copy2(APP / (name + ".cjs"), target)
    manifest = dict(name="adr-observatory", productName=NAME, version=VERSION, main="main.cjs")
    (target / "package.json").write_text(json.dumps(manifest), encoding="utf-8")
    shutil.copy2(ROOT / "LICENSE", resources / "ADR-LICENSE.txt")
    notices = resources / "reader-licenses"
    notices.mkdir()
    from importlib.metadata import distribution
    pdf = distribution("pypdf")
    if pdf.version != "6.15.0":
        raise RuntimeError("Install packaging/pdf-requirements.txt")
    license_path = next(file for file in pdf.files if str(file).endswith("licenses/LICENSE"))
    shutil.copy2(pdf.locate_file(license_path), notices / "pypdf.txt")
    for package in ("markdown-it", "pdfjs-dist", "argparse", "entities", "linkify-it", "mdurl", "punycode.js", "uc.micro"):
        license_path = next((APP / "node_modules" / package).glob("LICENSE*"))
        shutil.copy2(license_path, notices / (package + ".txt"))
    for name in ("LICENSE", "LICENSES.chromium.html"):
        shutil.copy2(electron / name, resources / name)
    if MAC:
        license_file = Path(os.__file__).parent / "LICENSE.txt"
        if not license_file.exists():
            license_file = Path(sys.base_prefix) / "LICENSE.txt"
        shutil.copy2(license_file, resources / "Python-LICENSE.txt")
        freeze(work, resources)
        run("codesign", "--force", "--deep", "--sign", "-", bundle)
        run("codesign", "--verify", "--deep", "--strict", bundle)
    else:
        windows_core(resources)
        shutil.copytree(pdf.locate_file("pypdf"), resources / "adr-core/pypdf",
                        ignore=shutil.ignore_patterns("__pycache__"))
    if not PORTABLE:
        test_core(work, resources)
    return binary


def main():
    arch = platform.machine().lower().replace("amd64", "x64").replace("x86_64", "x64")
    node_arch = subprocess.check_output(["node", "-p", "process.arch"], text=True).strip()
    if PORTABLE:
        arch = "x64"
    elif (sys.platform, arch) not in {("win32", "x64"), ("darwin", "x64"), ("darwin", "arm64")} or arch != node_arch:
        raise SystemExit("Use matching native Node and Python on macOS arm64/x64 or Windows x64.")
    if MAC:
        run("lipo", ELECTRON / "Electron.app/Contents/MacOS/Electron", "-verify_arch",
            "x86_64" if arch == "x64" else arch)
    OUTPUT.mkdir(exist_ok=True)
    base = f"ADR-Observatory-{VERSION}-{'macOS' if MAC else 'Windows'}-{arch}"
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        stage = work / "stage"
        stage.mkdir()
        electron = ELECTRON
        if PORTABLE:
            electron = work / "electron"
            package = ELECTRON.parent
            version = json.loads((package / "package.json").read_text())["version"]
            archive = f"electron-v{version}-win32-x64.zip"
            digest = json.loads((package / "checksums.json").read_text())[archive]
            extract_verified(f"https://github.com/electron/electron/releases/download/v{version}/{archive}",
                             digest, electron)
        binary = stage_app(work, stage, electron)
        if not PORTABLE:
            run("node", "electron-smoke.cjs", binary)
        if PORTABLE:
            artifact = Path(shutil.make_archive(str(OUTPUT / base), "zip", stage))
        elif MAC:
            (stage / "Applications").symlink_to("/Applications")
            artifact = OUTPUT / (base + ".dmg")
            run("hdiutil", "create", "-ov", "-volname", NAME, "-srcfolder", stage,
                "-format", "UDZO", artifact)
            run("hdiutil", "verify", artifact)
        else:
            compiler = shutil.which("ISCC.exe") or Path(os.environ["ProgramFiles(x86)"]) / "Inno Setup 6/ISCC.exe"
            artifact = OUTPUT / (base + ".exe")
            run(compiler, "/Qp", f"/DStage={stage}", f"/DOutput={OUTPUT}",
                f"/DBaseName={base}", f"/DVersion={VERSION}", APP / "packaging/windows.iss")
        with artifact.open("rb") as stream:
            digest = hashlib.file_digest(stream, "sha256").hexdigest()
        (OUTPUT / (artifact.name + ".sha256")).write_text(f"{digest}  {artifact.name}\n", encoding="utf-8")
        print(artifact)


if __name__ == "__main__":
    main()
