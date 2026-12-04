#!/usr/bin/env python3
"""把九位角色的表情立绘压成 56px 像素小人，供灵动岛 / 房间像素模式用。

原来只有 {id}_px（全身）和 {id}_px_head（头像），但 PetStageView 在
吃东西 / 睡觉 / 招手 / 生气 / 晕乎时会去找 {id}_px_{pose}，那些图不存在，
岛上就会变成空白。这个脚本从 {id}_{pose}.png 生成同一套像素素材。

用法：python tools/make_pixel_poses.py [--force]
"""
import json
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "Assets.xcassets")

IDS = ["shen", "grok", "qwen", "gemini", "claude", "gpt", "kimi", "glm", "doubao"]
POSES = ["wave", "sleepy", "sleep", "eat", "angry", "dizzy"]

# 和现有 {id}_px 一致：56 高、4 倍最近邻放大
TARGET_HEIGHT = 56
SCALE = 4
COLORS = 40
ALPHA_CUTOFF = 40


def build_one(src: str, dst: str) -> None:
    image = Image.open(src).convert("RGBA")
    bbox = image.getchannel("A").getbbox()
    if bbox:
        image = image.crop(bbox)

    width, height = image.size
    new_width = max(1, round(width * TARGET_HEIGHT / height))
    small = image.resize((new_width, TARGET_HEIGHT), Image.LANCZOS)

    alpha = small.getchannel("A")
    rgb = (
        small.convert("RGB")
        .quantize(colors=COLORS, method=Image.MEDIANCUT)
        .convert("RGB")
    )
    hard_alpha = alpha.point(lambda a: 0 if a < ALPHA_CUTOFF else 255)
    merged = Image.merge("RGBA", (*rgb.split(), hard_alpha))

    big = merged.resize((new_width * SCALE, TARGET_HEIGHT * SCALE), Image.NEAREST)
    big.save(dst, optimize=True)


def write_manifest(folder: str, filename: str) -> None:
    data = {
        "images": [{"filename": filename, "idiom": "universal"}],
        "info": {"author": "xcode", "version": 1},
    }
    with open(os.path.join(folder, "Contents.json"), "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)


def main() -> int:
    force = "--force" in sys.argv
    made = 0
    skipped = 0

    for cid in IDS:
        for pose in POSES:
            src = os.path.join(ASSETS, f"{cid}_{pose}.imageset", f"{cid}_{pose}.png")
            if not os.path.exists(src):
                print(f"✗ 缺少源图 {src}")
                return 1

            name = f"{cid}_px_{pose}"
            folder = os.path.join(ASSETS, f"{name}.imageset")
            dst = os.path.join(folder, f"{name}.png")

            if os.path.exists(dst) and not force:
                skipped += 1
                continue

            os.makedirs(folder, exist_ok=True)
            build_one(src, dst)
            write_manifest(folder, f"{name}.png")
            made += 1

    print(f"生成 {made} 张，跳过 {skipped} 张")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
