"""Local test APK. Uses a JDK and Android command-line build artifacts, no Gradle daemon."""
from pathlib import Path
import os
from subprocess import run
from zipfile import ZipFile, ZIP_DEFLATED
from pack_world import ROOT, package

tools = ROOT / "build/android-tools"
src = ROOT / "clients/android"
out = ROOT / "build/android"
classes = out / "classes"
classes.mkdir(parents=True, exist_ok=True)
jdk = next(tools.glob("jdk-*"), Path(os.getenv("JAVA_HOME", ""))) / "bin"
key = tools / "bay-debug.p12"

def execute(*args):
    run([str(a) for a in args], check=True, cwd=out)

package(ROOT / "build/world")
execute(tools / "aapt2", "link", "-I", tools / "android.jar", "--manifest", src / "AndroidManifest.xml",
        "-A", ROOT / "build/world", "-o", "base.apk")
execute(jdk / "javac", "-encoding", "UTF-8", "--release", "8", "-cp", tools / "android.jar",
        "-d", classes, src / "MainActivity.java")
execute(jdk / "java", "-cp", tools / "r8.jar", "com.android.tools.r8.D8", "--min-api", "28",
        "--lib", tools / "android.jar", "--output", out, *classes.rglob("*.class"))
with ZipFile(out / "base.apk", "a") as z:
    z.write(out / "classes.dex", "classes.dex", compress_type=ZIP_DEFLATED)
if not key.exists():
    execute(jdk / "keytool", "-genkeypair", "-storetype", "pkcs12", "-keystore", key,
            "-storepass", "android", "-alias", "androiddebugkey", "-keyalg", "RSA",
            "-validity", "3650", "-dname", "CN=BayTown Debug")
execute(jdk / "java", "-cp", tools / "apksig.jar", src / "DebugApk.java",
        key, "base.apk", ROOT / "build/BayTown-debug.apk")
