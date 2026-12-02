import os
from collections import deque
from PIL import Image

ASSETS_DIR = r"D:\365 Motor Sales\Game Assets"
PUBLIC_DIR = r"d:\Game Development\HTML5 Car Game\Html5 Car Game\public\assets"

BUILDINGS_OUT = os.path.join(PUBLIC_DIR, "Buildings")
ROUTES_WORLD_OUT = os.path.join(PUBLIC_DIR, "race", "routes-world")
MAPS_OUT = os.path.join(PUBLIC_DIR, "race", "maps")

os.makedirs(BUILDINGS_OUT, exist_ok=True)
os.makedirs(ROUTES_WORLD_OUT, exist_ok=True)
os.makedirs(MAPS_OUT, exist_ok=True)


def remove_bg_and_crop(im, tol=30, max_dim=560, pad=8):
    im = im.convert("RGBA")
    W, H = im.size
    px = im.load()

    corners = [px[0, 0], px[W - 1, 0], px[0, H - 1], px[W - 1, H - 1]]
    bg_r = sum(c[0] for c in corners) // 4
    bg_g = sum(c[1] for c in corners) // 4
    bg_b = sum(c[2] for c in corners) // 4

    visited = bytearray(W * H)
    q = deque()

    for x in range(W):
        for y in (0, H - 1):
            idx = y * W + x
            visited[idx] = 1
            q.append((x, y))
    for y in range(H):
        for x in (0, W - 1):
            idx = y * W + x
            if not visited[idx]:
                visited[idx] = 1
                q.append((x, y))

    while q:
        x, y = q.popleft()
        r, g, b, a = px[x, y]
        px[x, y] = (r, g, b, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < W and 0 <= ny < H:
                nidx = ny * W + nx
                if not visited[nidx]:
                    nr, ng, nb, na = px[nx, ny]
                    if (
                        abs(nr - bg_r) <= tol
                        and abs(ng - bg_g) <= tol
                        and abs(nb - bg_b) <= tol
                    ):
                        visited[nidx] = 1
                        q.append((nx, ny))

    # Soften 1px fringe around background
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            idx = y * W + x
            if not visited[idx]:
                adj_bg = (
                    visited[idx - 1]
                    + visited[idx + 1]
                    + visited[idx - W]
                    + visited[idx + W]
                )
                if adj_bg > 0:
                    r, g, b, a = px[x, y]
                    dist = max(abs(r - bg_r), abs(g - bg_g), abs(b - bg_b))
                    if dist < tol + 24:
                        new_a = int(max(0, min(255, (dist - 8) * 255 / 40)))
                        px[x, y] = (r, g, b, new_a)

    bbox = im.getbbox()
    if bbox:
        x0, y0, x1, y1 = bbox
        x0 = max(0, x0 - pad)
        y0 = max(0, y0 - pad)
        x1 = min(W, x1 + pad)
        y1 = min(H, y1 + pad)
        im = im.crop((x0, y0, x1, y1))

    cw, ch = im.size
    if max(cw, ch) > max_dim:
        scale = max_dim / float(max(cw, ch))
        im = im.resize((int(cw * scale), int(ch * scale)), Image.Resampling.LANCZOS)

    return im


def extract_standalone_buildings():
    standalone = [
        ("ChatGPT Image Jun 16, 2026, 04_33_14 PM.png", "365-service-2bay.png"),
        ("ChatGPT Image Jun 16, 2026, 04_33_19 PM.png", "365-dealership-3bay.png"),
        ("ChatGPT Image Jun 16, 2026, 04_33_24 PM.png", "365-raceway-complex.png"),
        ("ChatGPT Image Jun 16, 2026, 04_32_36 PM.png", "365-salvage-crusher.png"),
        ("ChatGPT Image Jun 16, 2026, 04_32_47 PM.png", "365-auto-repair.png"),
        ("ChatGPT Image Jun 16, 2026, 04_32_52 PM.png", "365-tire-repair.png"),
        ("ChatGPT Image Jun 16, 2026, 04_33_03 PM.png", "365-ac-tuning-shop.png"),
    ]
    for src_name, dst_name in standalone:
        src_path = os.path.join(ASSETS_DIR, src_name)
        im = Image.open(src_path)
        out_im = remove_bg_and_crop(im, tol=28, max_dim=560)
        dst_path = os.path.join(BUILDINGS_OUT, dst_name)
        out_im.save(dst_path, "PNG", optimize=True)
        print(f"Saved building: {dst_name} {out_im.size}")

    # Extract multi-sheet buildings from 04_31_46 PM.png and 04_32_30 PM.png
    sheet_workshop = Image.open(
        os.path.join(ASSETS_DIR, "ChatGPT Image Jun 16, 2026, 04_31_46 PM.png")
    )
    crops_workshop = [
        ((5, 18, 290, 245), "365-brick-workshop.png"),
        ((292, 20, 556, 245), "365-lift-garage.png"),
        ((556, 18, 826, 245), "365-showroom-garage.png"),
        ((828, 18, 1118, 246), "365-custom-garage.png"),
        ((5, 246, 274, 434), "365-parts-counter.png"),
    ]
    for box, dst_name in crops_workshop:
        sub = sheet_workshop.crop(box)
        out_im = remove_bg_and_crop(sub, tol=28, max_dim=480)
        out_im.save(os.path.join(BUILDINGS_OUT, dst_name), "PNG", optimize=True)
        print(f"Saved workshop building: {dst_name} {out_im.size}")

    sheet_logistics = Image.open(
        os.path.join(ASSETS_DIR, "ChatGPT Image Jun 16, 2026, 04_32_30 PM.png")
    )
    crops_logistics = [
        ((578, 32, 798, 198), "365-tow-dispatch.png"),
        ((926, 218, 1110, 375), "365-parts-warehouse.png"),
        ((755, 226, 923, 373), "365-parts-hub.png"),
        ((210, 216, 380, 372), "365-fuel-station.png"),
        ((14, 202, 205, 370), "365-car-wash.png"),
    ]
    for box, dst_name in crops_logistics:
        sub = sheet_logistics.crop(box)
        out_im = remove_bg_and_crop(sub, tol=28, max_dim=480)
        out_im.save(os.path.join(BUILDINGS_OUT, dst_name), "PNG", optimize=True)
        print(f"Saved logistics building: {dst_name} {out_im.size}")


def extract_clean_route_cards():
    # Sheet 1 (Routes 1..12): PH, JP, CN, TH, IN, AE, EG, IT, US, BR, CA, AU
    sheet1 = Image.open(
        os.path.join(ASSETS_DIR, "ChatGPT Image Jun 16, 2026, 04_36_40 PM.png")
    )
    boxes1 = [
        ("PH", (14, 18, 502, 267)),
        ("JP", (516, 18, 1009, 267)),
        ("CN", (14, 277, 502, 527)),
        ("TH", (516, 277, 1009, 527)),
        ("IN", (14, 538, 502, 787)),
        ("AE", (516, 538, 1009, 787)),
        ("EG", (14, 798, 502, 1048)),
        ("IT", (516, 798, 1009, 1048)),
        ("US", (14, 1057, 502, 1279)),
        ("BR", (516, 1057, 1009, 1279)),
        ("CA", (14, 1290, 502, 1522)),
        ("AU", (516, 1290, 1009, 1522)),
    ]
    for code, (x0, y0, x1, y1) in boxes1:
        # Inset slightly by 6px to trim outer white margin cleanly
        card = sheet1.crop((x0 + 6, y0 + 6, x1 - 6, y1 - 6)).convert("RGB")
        card = card.resize((440, 224), Image.Resampling.LANCZOS)
        out_path = os.path.join(ROUTES_WORLD_OUT, f"{code.lower()}.png")
        card.save(out_path, "PNG", optimize=True)
        print(f"Saved clean route card: {code.lower()}.png {card.size}")

    # Sheet 2 (Routes 13..20): DE, GB, MX, ZA, KR, ID, FR, ES
    sheet2 = Image.open(
        os.path.join(ASSETS_DIR, "ChatGPT Image Jun 16, 2026, 04_36_56 PM.png")
    )
    boxes2 = [
        ("DE", (17, 18, 503, 428)),
        ("GB", (519, 18, 1006, 428)),
        ("MX", (17, 436, 503, 834)),
        ("ZA", (519, 436, 1006, 834)),
        ("KR", (17, 844, 503, 1218)),
        ("ID", (519, 844, 1006, 1218)),
        ("FR", (17, 1225, 503, 1530)),
        ("ES", (519, 1225, 1006, 1530)),
    ]
    for code, (x0, y0, x1, y1) in boxes2:
        card = sheet2.crop((x0 + 8, y0 + 8, x1 - 8, y1 - 8)).convert("RGB")
        card = card.resize((440, 224), Image.Resampling.LANCZOS)
        out_path = os.path.join(ROUTES_WORLD_OUT, f"{code.lower()}.png")
        card.save(out_path, "PNG", optimize=True)
        print(f"Saved clean route card: {code.lower()}.png {card.size}")

    # Stage Progression Banner (04_36_00 PM.png)
    banner_src = os.path.join(
        ASSETS_DIR, "ChatGPT Image Jun 16, 2026, 04_36_00 PM.png"
    )
    banner = Image.open(banner_src).convert("RGB")
    banner_out = os.path.join(MAPS_OUT, "stage-progression-banner.png")
    banner.save(banner_out, "PNG", optimize=True)
    print(f"Saved stage progression banner: {banner.size}")


if __name__ == "__main__":
    extract_standalone_buildings()
    extract_clean_route_cards()
