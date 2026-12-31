"""Validate shared native assets. Assemble Windows, community and Agent Harness archives."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED

from pack_world import ROOT, package
from release_retention import build_lock, native_version, publish


def package_tools(tmp):
    shared = (
        "World/tailor.js", "World/folk.js", "World/hair.js", "World/plates.js", "World/attention.js", "World/puppet.js", "World/couture.js", "World/atelier.js", "World/posture.js", "World/gaze.js", "World/faces.js", "World/identity.js", "World/catalog.js", "World/addresses.js",
        "World/geography.js", "World/city.js", "World/routes.js", "World/transit.js", "World/district.js",
        "server/harness.cjs", "server/mcp.cjs", "server/portrait.cjs", "server/HARNESS.md",
        "server/harness.example.json", "server/examples/qizhi.png",
    )
    server = (
        "server/plaza.cjs", "server/guest.cjs", "server/README.md", "server/wardrobe.cjs",
        "server/town.cjs", "server/world-store.cjs", "World/social.js", "World/fixtures.js",
        "World/supply.js", "World/supper.js", "World/groceries.js",
        "tests/plaza.test.cjs", "tests/district.test.cjs", "tests/town.test.cjs",
        "tests/ride.test.cjs", "tests/routes.test.cjs", "tests/harness.test.cjs",
    )
    for title, files in (("Agent-Harness", shared), ("Community-Server", shared + server)):
        path = tmp / f"BayTown-{title}.zip"
        with ZipFile(path, "w", ZIP_DEFLATED) as bundle:
            for name in files:
                bundle.write(ROOT / name, name)
        with ZipFile(path) as check:
            if check.testzip() or len(set(check.namelist())) != len(files):
                raise ValueError(f"Corrupted {title} archive")


def verify_trial():
    build = ROOT / "build"
    win = build / "Windows"
    output = build / "BayTown-Windows-x64.zip"
    binaries = [
        "BayTown.exe", "BayTown.dll", "BayTown.deps.json", "BayTown.runtimeconfig.json",
        "WebView2Loader.dll", "Microsoft.Web.WebView2.Core.dll", "Microsoft.Web.WebView2.WinForms.dll",
        "runtimes/win-x64/native/WebView2Loader.dll",
    ]
    version = native_version(ROOT)
    with build_lock(build), TemporaryDirectory(dir=build) as tmp, ZipFile(build / "BayTown-debug.apk") as apk:
        fresh = Path(tmp) / "source"
        package(fresh)
        if apk.testzip() or not {"classes.dex", "AndroidManifest.xml"}.issubset(apk.namelist()):
            raise ValueError("Incomplete Android bundle")
        files = sorted(fresh.iterdir())
        temp = Path(tmp) / output.name
        with ZipFile(temp, "w", ZIP_DEFLATED) as bundle:
            for name in binaries:
                bundle.write(win / name, "Windows/" + name)
            for f in files:
                content = f.read_bytes()
                if content != apk.read("assets/" + f.name) or content != (win / "world" / f.name).read_bytes():
                    raise ValueError("Stale resource in native build: " + f.name)
                bundle.writestr("Windows/world/" + f.name, content)
            studio = (ROOT / "tools/character_studio.html").read_text(encoding="utf-8")
            if studio.count('<base href="../build/world/">') != 1:
                raise ValueError("Unexpected character studio resource path")
            bundle.writestr("Windows/character_studio.html",
                            studio.replace('../build/world/', 'world/'))
            bundle.write(ROOT / "docs/海湾生活试用.md", "试玩说明.md")
        with ZipFile(temp) as check:
            if check.testzip():
                raise ValueError("Corrupted Windows zip")
        package_tools(Path(tmp))
        publish(ROOT, Path(tmp), version)
        print(f"{len(files)} matching resources in both clients. Created {output}")


if __name__ == "__main__":
    verify_trial()
