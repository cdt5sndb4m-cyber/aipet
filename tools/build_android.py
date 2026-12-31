"""Build a local test APK, or sign a GitHub release with the existing test identity."""
import argparse
import base64
from pathlib import Path
import os
from subprocess import run
from zipfile import ZipFile, ZIP_DEFLATED
from pack_world import ROOT, package

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--release", action="store_true", help="Require the pinned release test certificate")
args = parser.parse_args()
# Do not forward signing data to the Android SDK utilities or write it to a runner file.
encoded = os.environ.pop("BAYTOWN_ANDROID_DEBUG_P12", "")
if args.release and not encoded:
    parser.error("GitHub release signing is not configured")
release_key = base64.b64decode(encoded, validate=True) if args.release else None
del encoded

tools = ROOT / "build/android-tools"
src = ROOT / "clients/android"
out = ROOT / "build/android"
classes = out / "classes"
classes.mkdir(parents=True, exist_ok=True)
jdk = next(tools.glob("jdk-*"), Path(os.getenv("JAVA_HOME", ""))) / "bin"
key = tools / "bay-debug.p12"

def execute(*args, stdin=None):
    run([str(a) for a in args], check=True, cwd=out, input=stdin)

package(ROOT / "build/world")
execute(tools / "aapt2", "link", "-I", tools / "android.jar", "--manifest", src / "AndroidManifest.xml",
        "-A", ROOT / "build/world", "-o", "base.apk")
execute(jdk / "javac", "-encoding", "UTF-8", "--release", "8", "-cp", tools / "android.jar",
        "-d", classes, src / "MainActivity.java")
execute(jdk / "java", "-cp", tools / "r8.jar", "com.android.tools.r8.D8", "--min-api", "28",
        "--lib", tools / "android.jar", "--output", out, *classes.rglob("*.class"))
with ZipFile(out / "base.apk", "a") as z:
    z.write(out / "classes.dex", "classes.dex", compress_type=ZIP_DEFLATED)
if not args.release and not key.exists():
    execute(jdk / "keytool", "-genkeypair", "-storetype", "pkcs12", "-keystore", key,
            "-storepass", "android", "-alias", "androiddebugkey", "-keyalg", "RSA",
            "-validity", "3650", "-dname", "CN=BayTown Debug")
execute(jdk / "java", "-cp", tools / "apksig.jar", src / "DebugApk.java",
        "-" if args.release else key, "base.apk", ROOT / "build/BayTown-debug.apk", stdin=release_key)
