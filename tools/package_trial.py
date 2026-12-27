"""Validate the two native test bundles against source and assemble the Windows zip."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED

from pack_world import ROOT, package


def verify_trial():
    build = ROOT / "build"
    win = build / "Windows"
    output = build / "BayTown-Windows-x64.zip"
    binaries = [
        "BayTown.exe", "BayTown.dll", "BayTown.deps.json", "BayTown.runtimeconfig.json",
        "WebView2Loader.dll", "Microsoft.Web.WebView2.Core.dll", "Microsoft.Web.WebView2.WinForms.dll",
        "runtimes/win-x64/native/WebView2Loader.dll",
    ]
    with TemporaryDirectory(dir=build) as tmp, ZipFile(build / "BayTown-debug.apk") as apk:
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
            bundle.write(ROOT / "docs/海湾生活试用.md", "试玩说明.md")
        with ZipFile(temp) as check:
            if check.testzip():
                raise ValueError("Corrupted Windows zip")
        temp.replace(output)
        host = build / "BayTown-Community-Server.zip"
        with ZipFile(Path(tmp) / host.name, "w", ZIP_DEFLATED) as bundle:
            for name in ("server/plaza.cjs", "server/guest.cjs", "server/README.md",
                         "World/faces.js", "World/social.js", "World/addresses.js", "World/city.js", "World/fixtures.js", "World/supply.js", "World/routes.js", "World/transit.js", "World/supper.js", "World/groceries.js",
                         "World/district.js", "tests/plaza.test.cjs", "tests/district.test.cjs",
                         "server/town.cjs", "server/world-store.cjs", "tests/town.test.cjs",
                         "tests/ride.test.cjs", "tests/routes.test.cjs"):
                bundle.write(ROOT / name, name)
        (Path(tmp) / host.name).replace(host)
        print(f"Created {host}")
        print(f"{len(files)} matching resources in both clients. Created {output}")


if __name__ == "__main__":
    verify_trial()
