import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.Collections;
import java.util.HexFormat;

// Build helper only. Never package this class or the local test key in the Android app.
public final class DebugApk {
    // Public SHA-256 fingerprint of the 0.21.35 Android test signing certificate.
    private static final String RELEASE_CERT = "e395e06c7be607c7501c969a3d964a34a946cb9221585d283757ebac9efebb0f";

    public static void main(String[] args) throws Exception {
        KeyStore ks = KeyStore.getInstance("PKCS12");
        char[] password = "android".toCharArray();
        boolean release = args[0].equals("-");
        try (InputStream in = release ? System.in : new FileInputStream(args[0])) { ks.load(in,password); }
        X509Certificate cert = (X509Certificate)ks.getCertificate("androiddebugkey");
        if (release && !RELEASE_CERT.equals(HexFormat.of().formatHex(
                MessageDigest.getInstance("SHA-256").digest(cert.getEncoded())))) {
            throw new IllegalStateException("Unexpected Android release test certificate");
        }
        ApkSigner.SignerConfig signer = new ApkSigner.SignerConfig.Builder("debug",
            (PrivateKey)ks.getKey("androiddebugkey", password),
            Collections.singletonList(cert)).build();
        File out = new File(args[2]);
        new ApkSigner.Builder(Collections.singletonList(signer))
            .setInputApk(new File(args[1])).setOutputApk(out).setMinSdkVersion(28)
            .setV1SigningEnabled(false).setV2SigningEnabled(true).setV3SigningEnabled(true)
            .setV4SigningEnabled(false).build().sign();
        ApkVerifier.Result result = new ApkVerifier.Builder(out).setMinCheckedPlatformVersion(28).build().verify();
        if (!result.isVerified() || !result.isVerifiedUsingV3Scheme() ||
                !result.getSignerCertificates().equals(Collections.singletonList(cert))) {
            throw new IllegalStateException("APK signature verification failed: " + result.getErrors());
        }
        System.out.println("Verified APK v2=" + result.isVerifiedUsingV2Scheme() + " v3=" + result.isVerifiedUsingV3Scheme());
    }
}
