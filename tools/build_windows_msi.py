"""Package the self-contained Windows client after package_trial.py has checked both native builds."""
import hashlib
import json
import subprocess
import uuid
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile

from pack_world import ROOT
from release_retention import APK, WINDOWS, native_version

# This release-only workspace is separate from build/Windows and the player's data.
WORK = ROOT / "build/msi"
WIX = WORK / "tools/wix.exe"
INSTALLER = "BayTown-Windows-x64.msi"
NS = "http://wixtoolset.org/schemas/v4/wxs"
TEMPLATE = ROOT / "clients/windows/Installer.wxs"
UPGRADE = uuid.UUID(ET.parse(TEMPLATE).find(f"{{{NS}}}Package").get("UpgradeCode"))


def guid(name):
    return str(uuid.uuid5(UPGRADE, name)).upper()


def payload(version):
    runtime = WORK / "runtime"
    deps = json.loads((runtime / "BayTown.deps.json").read_text(encoding="utf-8"))["libraries"]
    config = json.loads((runtime / "BayTown.runtimeconfig.json").read_text(encoding="utf-8"))
    frameworks = {item["name"] for item in config["runtimeOptions"].get("includedFrameworks", [])}
    if f"BayTown/{version}" not in deps or not {"Microsoft.NETCore.App", "Microsoft.WindowsDesktop.App"} <= frameworks:
        raise ValueError("Publish a self-contained Windows client for " + version)
    files = {}
    for file in sorted(runtime.rglob("*")):
        if not file.is_file() or file.suffix.lower() in {".pdb", ".xml"}:
            continue
        if file.resolve() != file or file.suffix.lower() not in {
            ".exe", ".dll", ".js", ".css", ".png", ".html", ".json"
        }:
            raise ValueError("Unexpected file in Windows publish: " + str(file))
        files[file.relative_to(runtime).as_posix()] = file
    required = {"BayTown.exe", "BayTown.dll", "hostfxr.dll", "hostpolicy.dll", "coreclr.dll",
                "System.Windows.Forms.dll", "Microsoft.Web.WebView2.Core.dll",
                "WebView2Loader.dll", "world/index.html"}
    if not required <= files.keys():
        raise ValueError("Missing Windows components: " + str(required - files.keys()))

    archive = ROOT / "build" / version
    with ZipFile(archive / WINDOWS) as win, ZipFile(archive / APK) as android:
        world = {key for key in files if key.startswith("world/")}
        zipped = {f.removeprefix("Windows/") for f in win.namelist() if f.startswith("Windows/world/")}
        apk = {"world/" + f.removeprefix("assets/") for f in android.namelist() if f.startswith("assets/")}
        if not world == zipped == apk:
            raise ValueError("Offline asset lists differ between Windows MSI, Windows ZIP and APK")
        for name in sorted(world):
            if not files[name].read_bytes() == win.read("Windows/" + name) == android.read("assets/" + name[6:]):
                raise ValueError("Offline asset differs: " + name)
    print(f"Matched {len(world)} offline resources in three packages")

    for lib, label in [("microsoft.netcore.app.runtime.win-x64", "NET"),
                       ("microsoft.windowsdesktop.app.runtime.win-x64", "Desktop"),
                       ("microsoft.web.webview2", "WebView2")]:
        ver = next(key.split("/")[1] for key in deps if key.lower().split("/")[0].endswith(lib))
        directory = ROOT / "build/packages" / lib / ver
        notices = [f for f in directory.iterdir() if f.is_file() and f.name.lower() in
                   {"license", "license.txt", "third-party-notices.txt", "notice.txt", "microsoft .net library eula.rtf"}]
        if not any("license" in f.name.lower() or "eula" in f.name.lower() for f in notices):
            raise ValueError("Redistribution notices missing for " + lib)
        for file in notices:
            files[f"notices/{label}-{file.name}"] = file
    return files


def components(version, files):
    """Generate one per-user component for each populated directory, with an HKCU key path."""
    root = ET.Element("Wix", xmlns=NS)
    fragment = ET.SubElement(root, "Fragment")
    group = ET.SubElement(fragment, "ComponentGroup", Id="BayFiles")
    dirs = {".": ET.SubElement(fragment, "DirectoryRef", Id="INSTALLFOLDER")}
    parts = {}
    for index, (name, path) in enumerate(sorted(files.items())):
        parent = Path(name).parent
        for d in [*reversed(parent.parents), parent]:
            if d.as_posix() not in dirs:
                dirs[d.as_posix()] = ET.SubElement(dirs[d.parent.as_posix()], "Directory",
                                                  Id=f"Dir{len(dirs)}", Name=d.name)
        key = parent.as_posix()
        if key not in parts:
            part_id = "Game_" + dirs[key].get("Id")
            part = ET.SubElement(dirs[key], "Component", Id=part_id, Guid=guid(key + "/" + version))
            ET.SubElement(part, "RegistryValue", Root="HKCU", Key=r"Software\BayTown\Installer",
                          Name=part_id, Type="string", Value=version, KeyPath="yes")
            ET.SubElement(part, "RemoveFolder", Id="Clean_" + part_id, On="uninstall")
            ET.SubElement(group, "ComponentRef", Id=part_id)
            parts[key] = part
        file_id = "GameExe" if name == "BayTown.exe" else f"File{index}"
        ET.SubElement(parts[key], "File", Id=file_id, Name=Path(name).name, Source=str(path),
                      Checksum="yes" if path.suffix.lower() in {".dll", ".exe"} else "no")
    for key, directory in dirs.items():
        if key not in parts:
            ident = directory.get("Id")
            ET.SubElement(parts["."], "RemoveFolder", Id="Empty_" + ident, Directory=ident, On="uninstall")
    ET.indent(root)
    ET.ElementTree(root).write(WORK / "Files.wxs", encoding="utf-8", xml_declaration=True)


def check_contents(version, files):
    decoded = ET.parse(WORK / "decoded.wxs").getroot().find(f"{{{NS}}}Package")
    if decoded.get("Version") != version or decoded.get("Name") != "海湾生活":
        raise ValueError("MSI identity mismatch")
    install = decoded.find("{*}StandardDirectory[@Id='LocalAppDataFolder']/{*}Directory[@Id='INSTALLFOLDER']")
    if install is None or install.get("Name") != "BayTown":
        raise ValueError("Unexpected install directory")
    seen = set()

    def read(directory, base):
        for item in directory.findall("{*}Component/{*}File"):
            name = base + item.get("Name")
            file = WORK / "decoded/File" / item.get("Id")
            if name in seen or name not in files or not file.is_file():
                raise ValueError("Unexpected MSI file: " + name)
            with files[name].open("rb") as original, file.open("rb") as copied:
                if hashlib.file_digest(original, "sha256").digest() != hashlib.file_digest(copied, "sha256").digest():
                    raise ValueError("Damaged MSI file: " + name)
            seen.add(name)
        for child in directory.findall("{*}Directory"):
            read(child, base + child.get("Name") + "/")

    read(install, "")
    shortcuts = decoded.findall(".//{*}Shortcut")
    if seen != files.keys() or len(shortcuts) != 2 or any(
        item.get("Target") != "[INSTALLFOLDER]BayTown.exe" for item in shortcuts
    ):
        raise ValueError("Incomplete installer payload or shortcuts")
    print(f"Verified {len(seen)} Windows Installer files and both shortcuts")


def build():
    version = native_version(ROOT)
    files = payload(version)
    components(version, files)
    args = ["build", "-arch", "x64", "-culture", "zh-CN", "-ext", "WixToolset.UI.wixext",
            "-intermediateFolder", "wixobj", "-out", INSTALLER]
    for name, value in {
        "GameVersion": version, "ProductId": guid("Product/" + version),
        "MenuId": guid("Shortcut_ProgramMenuFolder"), "DesktopId": guid("Shortcut_DesktopFolder")
    }.items():
        args.extend(["-d", name + "=" + value])
    subprocess.run([WIX, *args, TEMPLATE, "Files.wxs"], cwd=WORK, check=True)
    # ICE91 is informational for a per-user-only installer. Keep the full log for diagnosis.
    log = WORK / "validation.log"
    with log.open("wb") as stream:
        result = subprocess.run([WIX, "msi", "validate", INSTALLER], cwd=WORK,
                                stdout=stream, stderr=subprocess.STDOUT)
    for line in log.read_text(encoding="utf-8", errors="replace").splitlines():
        if "ICE91:" not in line:
            print(line)
    result.check_returncode()
    subprocess.run([WIX, "msi", "decompile", INSTALLER, "-x", "decoded", "-out", "decoded.wxs"],
                   cwd=WORK, check=True)
    check_contents(version, files)


if __name__ == "__main__":
    build()
