# Local Android build dependencies. No registry, PATH or system SDK changes.
$ErrorActionPreference = 'Stop'
$root = Join-Path $PSScriptRoot '../build/android-tools'
New-Item -ItemType Directory -Path $root -Force | Out-Null

function Get-BayBuildArtifact([string]$Name,[string]$Url,[string]$Hash) {
    $file = Join-Path $root $Name
    if (!(Test-Path -LiteralPath $file)) {
        Invoke-WebRequest -Uri $Url -OutFile $file
    }
    if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $Hash) {
        throw "Unexpected SHA-256 for $Name. Check the upstream version before continuing."
    }
}

$google = 'https://dl.google.com/dl/android/maven2/com/android/tools'
Get-BayBuildArtifact 'aapt2.jar' "$google/build/aapt2/8.7.3-12006047/aapt2-8.7.3-12006047-windows.jar" '9406AF8E4742DA01E4CE65773E23BDA40ED5F599917B38CACC261C9BA0952331'
Get-BayBuildArtifact 'apksig.jar' "$google/build/apksig/8.7.3/apksig-8.7.3.jar" 'C070ED1394629D74641AA0906F60B2FFA1EE77E6366A1F93437F59717B1AEB89'
Get-BayBuildArtifact 'r8.jar' "$google/r8/8.7.18/r8-8.7.18.jar" '58366F77067207C39A17D469DE7B05701D2877212A9C55201BCB0AF43E59E903'
Get-BayBuildArtifact 'android.jar' 'https://repo.maven.apache.org/maven2/org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar' '6BE2218C6A53FE3C57BC22EBDC723EDCB7270A8A6F187545708AA5C0ED813977'
tar.exe -xf (Join-Path $root 'aapt2.jar') -C $root aapt2.exe
if ($LASTEXITCODE -ne 0) { throw 'Failed to extract aapt2' }
if (!(Get-ChildItem -LiteralPath $root -Directory -Filter 'jdk-*') -and !$env:JAVA_HOME) {
    Get-BayBuildArtifact 'jdk.zip' 'https://aka.ms/download-jdk/microsoft-jdk-17-windows-x64.zip' '364901796B376C427B4A0FF1CAEBC7ED37C0B055D6A1846B2E2258FC3B166683'
    tar.exe -xf (Join-Path $root 'jdk.zip') -C $root
    if ($LASTEXITCODE -ne 0) { throw 'Failed to extract JDK' }
}
