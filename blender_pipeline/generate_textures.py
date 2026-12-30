"""
Generate 1024x1024 photorealistic Taiwanese convenience store product label PNGs
for Blender UV mapping & embedded GLB PBR materials.
"""

import os
from PIL import Image, ImageDraw, ImageFont

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TEX_DIR = os.path.join(BASE_DIR, "textures")
os.makedirs(TEX_DIR, exist_ok=True)


def get_font(size):
    candidates = [
        "/System/Library/Fonts/PingFang.ttc",
        "/System/Library/Fonts/STHeiti Medium.ttc",
        "/System/Library/Fonts/Hiragino Sans GB.ttc",
        "/Library/Fonts/Arial Unicode.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return ImageFont.load_default()


def draw_centered(draw, text, cx, cy, font, fill):
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text((cx - tw // 2, cy - th // 2), text, font=font, fill=fill)


def save_label(name, bg, band, title, sub, badge, text_color=(255, 255, 255), accent=(253, 224, 71)):
    W, H = 1024, 1024
    img = Image.new("RGB", (W, H), bg)
    d = ImageDraw.Draw(img)

    # Top & bottom metallic/glossy trim bands
    d.rectangle([0, 0, W, 140], fill=band)
    d.rectangle([0, H - 140, W, H], fill=band)
    # Center decorative stripe
    d.rectangle([0, 140, W, 164], fill=accent)
    d.rectangle([0, H - 164, W, H - 140], fill=accent)

    # Subtle vertical highlight gradient feel
    d.rounded_rectangle([64, 210, W - 64, H - 210], radius=48, outline=accent, width=10)

    f_badge = get_font(54)
    f_title = get_font(124)
    f_sub = get_font(64)
    f_small = get_font(40)

    draw_centered(d, badge, W // 2, 72, f_badge, accent)
    draw_centered(d, title, W // 2, 430, f_title, text_color)
    draw_centered(d, sub, W // 2, 600, f_sub, accent)
    draw_centered(d, "TAIPEI 24H SELECT · 台灣超商熱銷", W // 2, H - 72, f_small, (240, 244, 248))

    # Crisp nutrition/barcode panel on back edge (right 18% of wrap)
    d.rectangle([W - 170, 260, W - 24, 760], fill=(250, 250, 250))
    for i in range(28):
        bw = 2 if i % 3 == 0 else 4
        bx = W - 156 + i * 5
        if bx < W - 36:
            d.rectangle([bx, 580, bx + bw, 735], fill=(15, 23, 42))

    out = os.path.join(TEX_DIR, f"{name}.png")
    img.save(out, "PNG")
    return out


def generate_tea_egg_shell():
    W, H = 1024, 1024
    img = Image.new("RGB", (W, H), (146, 98, 62))
    d = ImageDraw.Draw(img)
    # Rich marbled tea-stained crack pattern
    import random
    rng = random.Random(42)
    for _ in range(95):
        x, y = rng.randint(0, W), rng.randint(0, H)
        pts = [(x, y)]
        for _ in range(7):
            x += rng.randint(-120, 120)
            y += rng.randint(-120, 120)
            pts.append((x, y))
        d.line(pts, fill=(58, 30, 12), width=rng.randint(3, 9))
        d.line([(px + 3, py + 3) for px, py in pts], fill=(196, 152, 108), width=2)
    out = os.path.join(TEX_DIR, "teaegg.png")
    img.save(out, "PNG")
    return out


def main():
    specs = [
        ("cola", (196, 16, 28), (138, 10, 18), "Coca-Cola", "原味可樂 330ml", "CLASSIC ICE COLD", (255, 255, 255), (255, 255, 255)),
        ("greentea", (22, 118, 56), (12, 74, 34), "御茶園", "特上無糖綠茶", "台灣茶葉 · 新鮮回甘", (255, 255, 255), (220, 252, 231)),
        ("blacktea", (195, 24, 24), (120, 14, 14), "麥香紅茶", "熟悉的麥香最對味", "經典鋁箔包 300ml", (254, 240, 138), (253, 224, 71)),
        ("milktea", (148, 92, 52), (92, 46, 22), "義美厚奶茶", "重焙生乳 50%+", "冷藏鮮乳調和 946ml", (255, 248, 240), (253, 230, 138)),
        ("bigwater", (24, 110, 210), (14, 58, 138), "PH 9.0", "鹼性離子大水", "2000ml 家庭號", (255, 255, 255), (186, 230, 253)),
        ("beer", (202, 138, 4), (21, 128, 61), "台灣金牌", "GOLD MEDAL 500ml", "TAIWAN BEER 18+", (255, 255, 255), (254, 249, 195)),
        ("coffee_can", (92, 42, 14), (45, 20, 8), "伯朗咖啡", "MR. BROWN 經典", "深焙香氣 240ml", (255, 247, 237), (251, 191, 36)),
        ("noodle", (185, 28, 28), (127, 29, 29), "滿漢大餐", "蔥燒牛肉麵", "大塊軟嫩牛肉調理包", (254, 240, 138), (250, 204, 21)),
        ("laike", (3, 105, 161), (12, 74, 110), "來一客", "鮮蝦魚板風味", "宵夜首選杯麵", (255, 255, 255), (254, 240, 138)),
        ("chips", (38, 142, 68), (20, 83, 45), "Lay's 樂事", "九州岩燒海苔", "經典薄切洋芋片", (255, 255, 255), (254, 240, 138)),
        ("pocky", (219, 39, 119), (157, 23, 77), "Pocky", "草莓果粒餅乾棒", "GLICO 經典零食", (255, 255, 255), (252, 231, 243)),
        ("bread", (180, 83, 9), (120, 53, 15), "經典菠蘿", "金黃酥皮麵包", "每日現烤烘焙", (255, 251, 235), (253, 230, 138)),
        ("onigiri", (24, 24, 27), (185, 28, 28), "御飯糰", "經典鮪魚沙拉", "1 撕開 · 2 拉出", (255, 255, 255), (254, 240, 138)),
        ("sandwich", (234, 88, 12), (154, 52, 18), "總匯三明治", "火腿起司嫩蛋", "鮮食冷藏嚴選", (255, 255, 255), (254, 243, 199)),
        ("bento", (30, 27, 24), (154, 52, 18), "奮起湖便當", "古早味滷排骨", "微波即食 · 經典國民", (254, 240, 138), (251, 191, 36)),
        ("curry", (180, 83, 9), (124, 45, 18), "爪哇咖哩", "辛香濃郁咖哩飯", "7-SELECT 熱銷主食", (255, 251, 235), (253, 224, 71)),
        ("pasta", (161, 98, 7), (153, 27, 27), "Ohlala", "起司奶油焗烤麵", "雙重切達牽絲起司", (255, 255, 255), (254, 240, 138)),
        ("pudding", (234, 179, 8), (120, 53, 15), "統一布丁", "經典焦糖風味", "國民甜點 100g", (120, 53, 15), (254, 249, 195)),
    ]
    for s in specs:
        save_label(*s)
    generate_tea_egg_shell()
    print(f"[Textures] Generated {len(specs) + 1} 1024x1024 PNG textures in {TEX_DIR}")


if __name__ == "__main__":
    main()
