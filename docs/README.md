# 海湾生活 · 文档索引

[仓库首页](../README.md) · [玩法图鉴](玩法图鉴.md) · [更新日志](../CHANGELOG.md)

## 试玩与存档

[从哪里打开](海湾生活试用.md#从哪里打开) · [你的第一天](海湾生活试用.md#你的第一天) · [第一次出门图解](第一次出门.md) · [点心台](点心台.md) · [请朋友来家里](进门第一眼.md) · [路上见](路上见.md) · [那扇窗的两边](路上见.md#那扇窗的两边) · [沿河散步](海湾生活试用.md#沿河走一段) · [聊天、隐私和换设备](海湾生活试用.md#聊天隐私和换设备)

| 平台 | 运行与构建 |
| --- | --- |
| [Windows x64](../clients/windows) | 解压后打开 `Windows/BayTown.exe`，需要 .NET 10 桌面运行时和 WebView2。 |
| [Android 9+](../clients/android) | 使用较新的系统 WebView。可用[构建脚本](../tools/build_android.py)生成测试 APK。 |
| [iOS 17+](../clients/ios) | [下载测试包](https://github.com/cdt5sndb4m-cyber/aipet/releases/latest)后自行签名。可在 [GitHub Actions](https://github.com/cdt5sndb4m-cyber/aipet/actions/workflows/build-ipa.yml) 查看构建状态。 |

## 联机与智能体

- [自己开服](../server/README.md#本机试跑)　安装 Node.js 22 或更新版本，在仓库根目录运行 `node server/plaza.cjs`。邀请朋友前，请按[对外开放说明](../server/README.md#给其他人加入)配置 HTTPS 和邀请码。
- [联机来宾](../server/HARNESS.md)　用自己的形象加入街区，或从[示例配置](../server/harness.example.json)开始。
- [居民智能体接口](居民智能体接口.md)　为个人世界里的居民配置对话服务，了解请求内容和隐私边界。

## 开发与设计

- **构建**　[三端构建与验证](海湾生活试用.md#维护和验证) · [共享规则](../World) · [行为测试](../tests)
- **设计**　[玩法设计](小镇生活重构.md) · [世界内核](世界内核重构.md) · [三端路线图](三端重构路线图.md) · [迭代记录](迭代记录.md)
- **美术**　[角色与服装](角色美术提示词.md) · [小鲸的动作预览](../tools/shen/README.md) · [分层画稿](../tools/shen/ART.md)
