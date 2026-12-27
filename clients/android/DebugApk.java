import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.io.FileInputStream;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.Collections;

// Build helper only. Never package this class or the local test key in the Android app.
public final class DebugApk {
    public static void main(String[] args) throws Exception {
        KeyStore ks = KeyStore.getInstance("PKCS12");
        char[] password = "android".toCharArray();
        try (FileInputStream in = new FileInputStream(args[0])) { ks.load(in,password); }
        ApkSigner.SignerConfig signer = new ApkSigner.SignerConfig.Builder("debug",
            (PrivateKey)ks.getKey("androiddebugkey", password),
            Collections.singletonList((X509Certificate)ks.getCertificate("androiddebugkey"))).build();
        File out = new File(args[2]);
        new ApkSigner.Builder(Collections.singletonList(signer))
            .setInputApk(new File(args[1])).setOutputApk(out).setMinSdkVersion(28)
            .setV1SigningEnabled(false).setV2SigningEnabled(true).setV3SigningEnabled(true)
            .setV4SigningEnabled(false).build().sign();
        ApkVerifier.Result result = new ApkVerifier.Builder(out).setMinCheckedPlatformVersion(28).build().verify();
        if(!result.isVerified()) throw new IllegalStateException(result.getErrors().toString());
        System.out.println("Verified APK v2=" + result.isVerifiedUsingV2Scheme() + " v3=" + result.isVerifiedUsingV3Scheme());
    }
}
