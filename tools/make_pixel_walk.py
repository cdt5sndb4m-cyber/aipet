#!/usr/bin/env python3
"""把六格走路动作条压成 56px 像素版，供房间「像素模式」播放真正的走路帧。

源图是 {id}_walk.png（横向 6 格），输出 {id}_px_walk.png 也是横向 6 格：
先按六帧的并集透明边界统一裁切，保证每帧人物大小和脚底基线一致；
再整体量化、二值化 alpha、4 倍最近邻放大，避免逐帧调色导致颜色闪烁。

用法：python tools/make_pixel_walk.py [--force]
"""
import json
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "Assets.xcassets")

IDS = ["shen", "grok", "qwen", "gemini", "claude", "gpt", "kimi", "glm"]
FRAMES = 6
TARGET_HEIGHT = 56
SCALE = 4
COLORS = 40
ALPHA_CUTOFF = 40


def frames_of(image: Image.Image) -> list[Image.Image]:
    width, height = image.size
    frame_w = width // FRAMES
    return [
        image.crop((i * frame_w, 0, (i + 1) * frame_w, height))
        for i in range(FRAMES)
    ]


def union_bbox(frames: list[Image.Image]) -> tuple[int, int, int, int]:
    boxes = [f.getchannel("A").getbbox() for f in frames]
    boxes = [b for b in boxes if b]
    if not boxes:
        return (0, 0, frames[0].width, frames[0].height)
    return (
        min(b[0] for b in boxes),
        min(b[1] for b in boxes),
        max(b[2] for b in boxes),
        max(b[3] for b in boxes),
    )


def build_strip(src: str, dst: str) -> None:
    image = Image.open(src).convert("RGBA")
    frames = frames_of(image)
    box = union_bbox(frames)

    cropped = [f.crop(box) for f in frames]
    width, height = cropped[0].size
    target_w = max(1, round(width * TARGET_HEIGHT / height))
    small = [
        f.resize((target_w, TARGET_HEIGHT), Image.LANCZOS)
        for f in cropped
    ]

    strip = Image.new("RGBA", (target_w * FRAMES, TARGET_HEIGHT), (0, 0, 0, 0))
    for i, f in enumerate(small):
        strip.alpha_composite(f, (i * target_w, 0))

    alpha = strip.getchannel("A")
    rgb = (
        strip.convert("RGB")
        .quantize(colors=COLORS, method=Image.MEDIANCUT)
        .convert("RGB")
    )
    hard_alpha = alpha.point(lambda a: 0 if a < ALPHA_CUTOFF else 255)
    merged = Image.merge("RGBA", (*rgb.split(), hard_alpha))

    big = merged.resize(
        (merged.width * SCALE, merged.height * SCALE), Image.NEAREST
    )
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
        src = os.path.join(ASSETS, f"{cid}_walk.imageset", f"{cid}_walk.png")
        if not os.path.exists(src):
            print(f"- 跳过 {cid}：没有走路条")
            continue

        name = f"{cid}_px_walk"
        folder = os.path.join(ASSETS, f"{name}.imageset")
        dst = os.path.join(folder, f"{name}.png")

        if os.path.exists(dst) and not force:
            skipped += 1
            continue

        os.makedirs(folder, exist_ok=True)
        build_strip(src, dst)
        write_manifest(folder, f"{name}.png")
        made += 1
        print(f"✓ {name}")

    print(f"生成 {made} 张，跳过 {skipped} 张")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
