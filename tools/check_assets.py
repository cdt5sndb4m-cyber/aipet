#!/usr/bin/env python3
"""上传前自检：资源、plist、角色齐全度。CI 里也会跑一遍，挡住低级错误。"""
import json
import os
import plistlib
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "Assets.xcassets")
IDS = ["shen", "grok", "qwen", "gemini", "claude", "gpt", "kimi", "glm", "doubao"]
POSES = ["idle", "wave", "sleepy", "sleep", "eat", "angry", "dizzy"]
# 灵动岛 / 房间像素模式用的表情小图（generate 自 tools/make_pixel_poses.py）
PIXEL_POSES = ["wave", "sleepy", "sleep", "eat", "angry", "dizzy"]
problems = []

# 1. 每个 imageset 的 Contents.json 和图片都在
imagesets = [d for d in os.listdir(ASSETS) if d.endswith(".imageset")]
for name in imagesets:
    folder = os.path.join(ASSETS, name)
    manifest = os.path.join(folder, "Contents.json")
    if not os.path.exists(manifest):
        problems.append(f"{name}: 缺 Contents.json")
        continue
    try:
        data = json.load(open(manifest, encoding="utf-8"))
    except Exception as exc:
        problems.append(f"{name}: Contents.json 解析失败 {exc}")
        continue
    for entry in data.get("images", []):
        fn = entry.get("filename")
        if fn and not os.path.exists(os.path.join(folder, fn)):
            problems.append(f"{name}: 缺图片 {fn}")

# 2. 九个角色的立绘 / 像素图都在
for cid in IDS:
    for pose in POSES + ["px", "px_head"]:
        path = os.path.join(ASSETS, f"{cid}_{pose}.imageset", f"{cid}_{pose}.png")
        if not os.path.exists(path):
            problems.append(f"角色 {cid} 缺 {pose}")
    for pose in PIXEL_POSES:
        name = f"{cid}_px_{pose}"
        path = os.path.join(ASSETS, f"{name}.imageset", f"{name}.png")
        if not os.path.exists(path):
            problems.append(f"角色 {cid} 缺像素表情 {pose}（先跑 tools/make_pixel_poses.py）")

# 3. 音效资源齐全（quiet.wav 是灵动岛后台保活用的静音）
for sound in ["pop.wav", "eat.wav", "whoosh.wav", "quiet.wav"]:
    path = os.path.join(ROOT, "Sounds", sound)
    if not os.path.exists(path):
        problems.append(f"缺音效 Sounds/{sound}")

# 4. manifest 关键 key
for plist in ["AIPet/Info.plist", "AIPetWidgets/Info.plist"]:
    path = os.path.join(ROOT, plist)
    if not os.path.exists(path):
        problems.append(f"缺 {plist}")
        continue
    data = plistlib.load(open(path, "rb"))
    if plist.startswith("AIPet/"):
        for key in ["NSSupportsLiveActivities", "UIBackgroundModes", "CFBundleURLTypes",
                    "NSLocationWhenInUseUsageDescription", "NSRemindersFullAccessUsageDescription"]:
            if key not in data:
                problems.append(f"Info.plist 缺 {key}")

print(f"imageset 共 {len(imagesets)} 个，角色 {len(IDS)} 位")
if problems:
    print("\n".join("✗ " + p for p in problems))
    sys.exit(1)
print("自检通过")
