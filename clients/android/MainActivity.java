package com.example.aipet.bay;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.net.Uri;
import android.webkit.*;
import android.widget.Toast;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://baytown.example/";
    private static final int OPEN = 1, SAVE = 2, PORTRAIT = 3;
    private ValueCallback<Uri[]> portrait;
    private WebView web;
    private String pending;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                                       FileChooserParams params){
                if (portrait != null) portrait.onReceiveValue(null);
                portrait = callback;
                try {
                    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), PORTRAIT);
                } catch (android.content.ActivityNotFoundException ex) {
                    portrait.onReceiveValue(null);
                    portrait=null;
                }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri url = req.getUrl();
                if (!"baytown.example".equals(url.getHost())) return null;
                String file = url.getLastPathSegment();
                if (file != null && file.matches("[a-z][a-z0-9_-]*\\.(html|js|css|png|jpg)")) {
                    String type = file.endsWith(".html") ? "text/html" : file.endsWith(".js") ? "application/javascript" :
                            file.endsWith(".css") ? "text/css" : file.endsWith(".png") ? "image/png" : "image/jpeg";
                    try { return new WebResourceResponse(type, type.startsWith("image") ? null : "UTF-8", getAssets().open(file)); }
                    catch (IOException ignored) { }
                }
                return new WebResourceResponse("text/plain","UTF-8",null);
            }
        });
        web.addJavascriptInterface(new Files(), "BayAndroid");
        setContentView(web);
        web.loadUrl(ORIGIN+"index.html");
    }

    public final class Files {
        @JavascriptInterface public void exportFile(String json) {
            if (json == null || json.length() > 4000000) return;
            runOnUiThread(() -> {
                pending = json;
                startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
                    .putExtra(Intent.EXTRA_TITLE,"海湾生活.json"), SAVE);
            });
        }
        @JavascriptInterface public void importFile() {
            runOnUiThread(() -> startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), OPEN));
        }
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request,result,data);
        if(request==PORTRAIT){
            if(portrait!=null)portrait.onReceiveValue(result==RESULT_OK && data!=null && data.getData()!=null
                ? new Uri[]{data.getData()} : null);
            portrait=null;
            return;
        }
        String output = pending;
        pending = null;
        if (result != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        new Thread(() -> {
            try {
                if (request == SAVE) {
                    if (output == null) throw new IOException();
                    try (OutputStream stream = getContentResolver().openOutputStream(uri,"wt")) {
                        if (stream == null) throw new IOException();
                        stream.write(output.getBytes(StandardCharsets.UTF_8));
                    }
                    show("已导出本地存档");
                } else if (request == OPEN) {
                    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                    try (InputStream stream = getContentResolver().openInputStream(uri)) {
                        if (stream == null) throw new IOException();
                        byte[] buffer = new byte[8192];
                        int count;
                        while ((count=stream.read(buffer))!=-1) {
                            if (bytes.size()+count>12000000) throw new IOException();
                            bytes.write(buffer,0,count);
                        }
                    }
                    String arg=JSONObject.quote(bytes.toString("UTF-8"));
                    runOnUiThread(() -> { if (!isDestroyed()) web.evaluateJavascript("window.bayImport("+arg+")",null); });
                }
            } catch (IOException | SecurityException ex) { show("读写失败，请检查文件和存储空间"); }
        }).start();
    }
    private void show(String text) {
        runOnUiThread(() -> Toast.makeText(this,text,Toast.LENGTH_LONG).show());
    }
    @Override protected void onDestroy() {
        web.removeJavascriptInterface("BayAndroid");
        web.destroy();
        super.onDestroy();
    }
}
