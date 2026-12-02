import os
from collections import deque
from PIL import Image, ImageFilter

GAME_ASSETS_DIR = 'D:/365 Motor Sales/Game Assets'
V2_DIR = os.path.join(GAME_ASSETS_DIR, 'Vehicles/Version 2')
SPRITES_DIR = os.path.join(GAME_ASSETS_DIR, 'Vehicles/sprites')
OUT_BASE = 'd:/Game Development/HTML5 Car Game/Html5 Car Game/public/assets/vehicles'

# Standard layout on Version 2 turnaround sheets:
# Expanded 'iso' bounds so front bumpers, front tires, and rear spoilers are NEVER clipped!
STD_REGIONS = {
    'iso':   (0.008, 0.105, 0.528, 0.636),
    'wheel': (0.048, 0.642, 0.268, 0.902),
    'side':  (0.515, 0.062, 0.990, 0.320),
    'front': (0.508, 0.372, 0.746, 0.622),
    'rear':  (0.748, 0.372, 0.990, 0.622),
    'top':   (0.488, 0.645, 0.990, 0.960),
}

ALT_REGIONS = {
    'iso':   (0.008, 0.105, 0.520, 0.500),
    'top':   (0.015, 0.520, 0.500, 0.920),
    'side':  (0.515, 0.062, 0.990, 0.260),
    'front': (0.515, 0.272, 0.865, 0.478),
    'rear':  (0.515, 0.492, 0.865, 0.698),
    'wheel': (0.518, 0.718, 0.825, 0.960),
}

VEHICLE_TURNAROUND_SPECS = [
    # 13 Core Playable Vehicle Keys
    ('hatchback',       '9cf49de9-2e31-4869-aba4-878242b6c9f1.png', STD_REGIONS),
    ('greenCompact',    '3721e4e6-2438-40ec-936e-a8a814d5d118.png', STD_REGIONS),
    ('cityTaxi',        'ChatGPT Image Jun 16, 2026, 06_47_51 PM.png', STD_REGIONS),
    ('pickup',          'd1ea4e43-cfdc-4fe9-9e54-2219fa50f7c4.png', STD_REGIONS),
    ('rallyLite',       'ChatGPT Image Jun 16, 2026, 06_32_50 PM.png', STD_REGIONS),
    ('serviceVan',      '15a3cf88-fcf8-4483-9eb1-15db4c9bd381.png', STD_REGIONS),
    ('desertRunner',    '550fc0ca-1a37-48bb-9df5-151796dd4df0.png', STD_REGIONS),
    ('offroad',         '5cee018d-d374-4718-82ca-9da926b75891.png', STD_REGIONS),
    ('exportVan',       '19cc2492-39a7-4110-a194-d4331f3dd8b9.png', STD_REGIONS),
    ('race',            'd1395ae7-1924-4bfb-a94a-04acb3c052e9.png', STD_REGIONS),
    ('mountainCourier', '841b4297-9f26-436d-8a59-79d38e116a13.png', STD_REGIONS),
    ('superCoupe',      'ChatGPT Image Jun 16, 2026, 06_52_24 PM.png', STD_REGIONS),
    ('f1Monaco',        '2d245b3e-8c15-4301-bc65-007bbd54bd20.png', STD_REGIONS),
    # 11 Iconic JDM & Rally Expansion Keys
    ('rx7Fd',           'ChatGPT Image Jun 16, 2026, 07_00_37 PM.png', STD_REGIONS),
    ('gtrR34Blue',      '93589fb5-25b3-42ff-b451-12e7fa13f0e4.png', STD_REGIONS),
    ('gtrR32Gunmetal',  'da6671df-2b1e-49c6-b69f-ebf4f301a4bb.png', STD_REGIONS),
    ('evoTme',          '1c6b756e-ca01-4d9d-8e8b-e08fe2208a09.png', ALT_REGIONS),
    ('z33Orange',       'ChatGPT Image Jun 16, 2026, 06_40_34 PM.png', STD_REGIONS),
    ('rx7Fc',           'ChatGPT Image Jun 16, 2026, 06_58_06 PM.png', STD_REGIONS),
    ('quattroB2',       '1a78365b-3011-4e14-8719-b5f1e46f09f8.png', STD_REGIONS),
    ('deltaIntegrale',  'ChatGPT Image Jun 16, 2026, 08_44_51 PM.png', STD_REGIONS),
    ('celicaGt4',       'ChatGPT Image Jun 16, 2026, 08_49_20 PM.png', STD_REGIONS),
    ('focusWrc',        'ChatGPT Image Jun 16, 2026, 08_51_38 PM.png', STD_REGIONS),
    ('mr2Sw20',         '0b4da6eb-385b-4b0d-bcb1-3212fa4556c9.png', ALT_REGIONS),
]


def keep_largest_component(sub):
    """Keep only the largest connected opaque component (plus any nearby components within 10px, e.g. shadow/mirror)."""
    sw, sh = sub.size
    px = sub.load()
    labels = [0] * (sw * sh)
    comp_sizes = {}
    comp_bboxes = {}
    cid = 0

    for y in range(sh):
        for x in range(sw):
            idx = y * sw + x
            if labels[idx] == 0 and px[x, y][3] > 32:
                cid += 1
                q = deque([(x, y)])
                labels[idx] = cid
                count = 0
                x0, y0, x1, y1 = x, y, x, y
                while q:
                    cx, cy = q.popleft()
                    count += 1
                    if cx < x0: x0 = cx
                    if cy < y0: y0 = cy
                    if cx > x1: x1 = cx
                    if cy > y1: y1 = cy
                    for nx, ny in ((cx-1, cy), (cx+1, cy), (cx, cy-1), (cx, cy+1)):
                        if 0 <= nx < sw and 0 <= ny < sh:
                            nidx = ny * sw + nx
                            if labels[nidx] == 0 and px[nx, ny][3] > 32:
                                labels[nidx] = cid
                                q.append((nx, ny))
                comp_sizes[cid] = count
                comp_bboxes[cid] = (x0, y0, x1, y1)

    if not comp_sizes:
        return sub

    main_cid = max(comp_sizes, key=comp_sizes.get)
    mx0, my0, mx1, my1 = comp_bboxes[main_cid]

    # Keep main_cid and any interior detail component strictly enclosed well inside main_cid's bbox (never bottom/top edge text)
    valid_cids = {main_cid}
    for c, size in comp_sizes.items():
        if c == main_cid:
            continue
        bx0, by0, bx1, by1 = comp_bboxes[c]
        if size >= 150 and bx0 >= mx0 + 25 and bx1 <= mx1 - 25 and by0 >= my0 + 25 and by1 <= my1 - 35:
            valid_cids.add(c)

    for y in range(sh):
        for x in range(sw):
            if labels[y * sw + x] not in valid_cids:
                px[x, y] = (0, 0, 0, 0)

    return sub


def smooth_alpha_edges(sub):
    """Apply smooth anti-aliased alpha feathering along the silhouette boundary and decontaminate bright halo pixels."""
    sw, sh = sub.size
    r, g, b, a = sub.split()
    blurred_a = a.filter(ImageFilter.GaussianBlur(radius=0.9))
    apx = a.load()
    bpx = blurred_a.load()
    px = sub.load()

    for y in range(1, sh - 1):
        for x in range(1, sw - 1):
            orig_a = apx[x, y]
            if orig_a == 0:
                continue
            # Check if this pixel is on or within 1px of the transparent boundary
            is_edge = (
                apx[x - 1, y] == 0 or apx[x + 1, y] == 0 or
                apx[x, y - 1] == 0 or apx[x, y + 1] == 0
            )
            if is_edge:
                pr, pg, pb, _ = px[x, y]
                # Darken bright background spill on silhouette edge
                if min(pr, pg, pb) > 175 and (max(pr, pg, pb) - min(pr, pg, pb)) < 32:
                    pr = int(pr * 0.45)
                    pg = int(pg * 0.45)
                    pb = int(pb * 0.45)
                new_a = min(orig_a, int(bpx[x, y] * 1.15))
                px[x, y] = (pr, pg, pb, new_a)
    return sub


def extract_region(im, view_name, rx0, ry0, rx1, ry1):
    W, H = im.size
    box = (int(rx0 * W), int(ry0 * H), int(rx1 * W), int(ry1 * H))
    sub = im.crop(box).convert('RGBA')
    sw, sh = sub.size
    px = sub.load()

    # Mask top-left UI accent line and bottom-left WHEEL CLOSE UP label strip in 'iso' view
    if view_name == 'iso':
        for y in range(int(sh * 0.06)):
            for x in range(int(sw * 0.42)):
                px[x, y] = (0, 0, 0, 0)
        for y in range(int(sh * 0.962), sh):
            for x in range(int(sw * 0.30)):
                px[x, y] = (0, 0, 0, 0)

    alpha_hist = sub.getchannel('A').histogram()
    if sum(alpha_hist[:64]) > (sw * sh * 0.22):
        visited = bytearray(sw * sh)
        q = deque()
        for y in range(sh):
            for x in range(sw):
                if px[x, y][3] < 56:
                    px[x, y] = (0, 0, 0, 0)
                    idx = y * sw + x
                    visited[idx] = 1
                    q.append((x, y))
        # Flood-fill flat neutral mid-grey floor shadow connected to transparent exterior (never white paint >205)
        while q:
            cx, cy = q.popleft()
            for nx, ny in ((cx-1, cy), (cx+1, cy), (cx, cy-1), (cx, cy+1)):
                if 0 <= nx < sw and 0 <= ny < sh:
                    nidx = ny * sw + nx
                    if not visited[nidx]:
                        r, g, b, a = px[nx, ny]
                        mn = min(r, g, b)
                        mx = max(r, g, b)
                        if a < 56 or (135 <= mn <= 202 and (mx - mn) <= 14):
                            visited[nidx] = 1
                            px[nx, ny] = (0, 0, 0, 0)
                            q.append((nx, ny))
    else:
        visited = bytearray(sw * sh)
        q = deque()

        def is_bg(x, y):
            r, g, b, a = px[x, y]
            if a < 56:
                return True
            mx = max(r, g, b)
            mn = min(r, g, b)
            sat = mx - mn
            if mn >= 206 and sat <= 30:
                return True
            if mn >= 160 and sat <= 18:
                return True
            return False

        for x in range(sw):
            for y in (0, sh - 1):
                idx = y * sw + x
                if not visited[idx] and is_bg(x, y):
                    visited[idx] = 1
                    q.append((x, y))
        for y in range(sh):
            for x in (0, sw - 1):
                idx = y * sw + x
                if not visited[idx] and is_bg(x, y):
                    visited[idx] = 1
                    q.append((x, y))

        while q:
            cx, cy = q.popleft()
            px[cx, cy] = (0, 0, 0, 0)
            for nx, ny in ((cx-1, cy), (cx+1, cy), (cx, cy-1), (cx, cy+1)):
                if 0 <= nx < sw and 0 <= ny < sh:
                    nidx = ny * sw + nx
                    if not visited[nidx] and is_bg(nx, ny):
                        visited[nidx] = 1
                        q.append((nx, ny))

        # Clean 1px bright border halo
        for y in range(1, sh - 1):
            for x in range(1, sw - 1):
                r, g, b, a = px[x, y]
                if a > 0 and min(r, g, b) >= 190 and (max(r, g, b) - min(r, g, b)) <= 28:
                    if px[x-1, y][3] == 0 or px[x+1, y][3] == 0 or px[x, y-1][3] == 0 or px[x, y+1][3] == 0:
                        px[x, y] = (0, 0, 0, 0)

    sub = keep_largest_component(sub)
    sub = smooth_alpha_edges(sub)

    bbox = sub.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox()
    if bbox:
        pad = 6
        bx0 = max(0, bbox[0] - pad)
        by0 = max(0, bbox[1] - pad)
        bx1 = min(sw, bbox[2] + pad)
        by1 = min(sh, bbox[3] + pad)
        sub = sub.crop((bx0, by0, bx1, by1))

    return sub


def extract_grid_sheet(sheet_path, cols, rows, out_dir, prefix, names=None):
    os.makedirs(out_dir, exist_ok=True)
    im = Image.open(sheet_path).convert('RGBA')
    W, H = im.size
    cw = W / cols
    ch = H / rows
    extracted = []
    for r in range(rows):
        for c in range(cols):
            idx = r * cols + c
            name = names[idx] if names and idx < len(names) else f'{prefix}-{idx+1:02d}'
            rx0 = (c * cw + 4) / W
            ry0 = (r * ch + 4) / H
            rx1 = ((c + 1) * cw - 4) / W
            ry1 = ((r + 1) * ch - 4) / H
            cut = extract_region(im, 'grid', rx0, ry0, rx1, ry1)
            out_file = os.path.join(out_dir, f'{name}.png')
            cut.save(out_file, optimize=True)
            extracted.append((name, cut.size))
    return extracted


def main():
    v2_out_base = os.path.join(OUT_BASE, 'v2')
    os.makedirs(v2_out_base, exist_ok=True)

    print(f'Extracting 6 views for {len(VEHICLE_TURNAROUND_SPECS)} turnaround vehicles...')
    for car_key, filename, regions in VEHICLE_TURNAROUND_SPECS:
        src_path = os.path.join(V2_DIR, filename)
        im = Image.open(src_path)
        car_dir = os.path.join(v2_out_base, car_key)
        os.makedirs(car_dir, exist_ok=True)
        sizes = {}
        for view_name, coords in regions.items():
            cut = extract_region(im, view_name, *coords)
            # Flip side.png and top.png horizontally so +X (right) is the front of the vehicle
            if view_name in ('side', 'top'):
                cut = cut.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            max_dim = 680 if view_name in ('iso', 'side', 'top') else 360
            if max(cut.size) > max_dim:
                scale = max_dim / max(cut.size)
                new_size = (max(1, int(cut.size[0] * scale)), max(1, int(cut.size[1] * scale)))
                cut = cut.resize(new_size, Image.Resampling.LANCZOS)
            cut.save(os.path.join(car_dir, f'{view_name}.png'), optimize=True)
            if view_name == 'iso':
                cut.save(os.path.join(v2_out_base, f'iso_{car_key}.png'), optimize=True)
            elif view_name == 'side':
                cut.save(os.path.join(v2_out_base, f'{car_key}.png'), optimize=True)
            sizes[view_name] = cut.size
        print(f'  [OK] {car_key:16s} <- {filename[:28]:28s} | side={sizes["side"]} iso={sizes["iso"]} wheel={sizes["wheel"]}')

    # Extract 16 High-Detail Isometric JDM Rim/Tire Sprites from 04_34_59 PM.png
    rims_sheet = os.path.join(GAME_ASSETS_DIR, 'Vehicles/ChatGPT Image Jun 16, 2026, 04_34_59 PM.png')
    rim_names = [
        'te37-gold', 'bbs-rs-silver', 'ce28n-bronze', 'oem-5spoke',
        'meister-s1', 'gramlights-57', 'enkei-rpf1', 'advan-gt-black',
        'oz-rally-white', 'steelie-dish', 'phone-dial', 'aero-turbofan',
        'watanabe-8spoke', 'ssr-sp1-gold', 'work-kiwami', 'nismo-lmgt4'
    ]
    rim_res = extract_grid_sheet(rims_sheet, 4, 4, os.path.join(OUT_BASE, 'rims'), 'rim', rim_names)
    print(f'Extracted {len(rim_res)} JDM Rim sprites to public/assets/vehicles/rims/')

    # Copy the 16 pre-isolated high-detail JDM isometric sprites from Vehicles/sprites
    jdm_iso_dir = os.path.join(OUT_BASE, 'jdm-iso')
    os.makedirs(jdm_iso_dir, exist_ok=True)
    for i in range(16):
        sp = os.path.join(SPRITES_DIR, f'sprite_{i:04d}.png')
        if os.path.exists(sp):
            im = Image.open(sp).convert('RGBA')
            im.save(os.path.join(jdm_iso_dir, f'jdm-{i+1:02d}.png'), optimize=True)
    print('Copied 16 JDM isometric sprites to public/assets/vehicles/jdm-iso/')

    # Extract 18 Philippine & Commercial Fleet Vehicles from vehicles industry.png (4 cols x 5 rows layout)
    # Wait: let's inspect the exact row/col structure of vehicles industry.png first!

if __name__ == '__main__':
    main()
