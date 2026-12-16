"""Render the catalog's curated picture recipes as standalone WebP images."""

import csv
from functools import lru_cache
from io import BytesIO
import re

from PIL import Image, ImageDraw, ImageFont

from base_art import base_object, meaning_diagram


SIZE = (256, 164)
MODES = {
    'object', 'scene', 'action', 'change', 'compare', 'relation', 'denied', 'repeat',
}
PALETTES = {
    'object': ('#f5f2e1', '#eee6cb', '#d8cba7', '#516b46'),
    'scene': ('#edf5e7', '#dbe9d0', '#c0d5b2', '#537c56'),
    'action': ('#edf4f2', '#daeae2', '#bacfc6', '#47795f'),
    'change': ('#eaf2f6', '#dcebf1', '#bdd4db', '#3f7485'),
    'compare': ('#f2eff8', '#e8e2f1', '#d6cbe4', '#695885'),
    'relation': ('#eaf3f8', '#dceaf4', '#bdd5e4', '#3e7088'),
    'denied': ('#fbf0e7', '#f4e2d5', '#e8c6b9', '#b44842'),
    'repeat': ('#eef4e7', '#e1eccc', '#c6d7ad', '#587345'),
}


def load_recipes(path):
    recipes = {}
    with path.open(encoding='utf-8', newline='') as source:
        for line, row in enumerate(csv.reader(source, delimiter='|'), start=1):
            row = [part.strip() for part in row]
            if not row or not row[0]:
                continue
            if not 3 <= len(row) <= 5:
                raise ValueError(f'Invalid illustration recipe on line {line}: {row}')
            word, mode, hero, prop, context = row + [''] * (5 - len(row))
            if word in recipes or mode not in MODES or not hero:
                raise ValueError(f'Invalid or duplicate illustration recipe: {word}')
            if mode in {'change', 'compare', 'relation'} and not prop:
                raise ValueError(f'{mode} requires two subjects: {word}')
            recipes[word] = (mode, hero, prop, context)
    return recipes


def draw_subject(name):
    image = Image.new('RGBA', (140, 140))
    draw = ImageDraw.Draw(image)
    if name == '@absorb':
        draw.ellipse((14, 101, 127, 133), fill='#a6d8f1')
        draw.ellipse((8, 113, 50, 127), fill='#87c6e8')
        draw.rounded_rectangle((23, 83, 119, 120), 10, fill='#dba749')
        draw.rounded_rectangle((23, 77, 119, 109), 10, fill='#f6cf64')
        draw.ellipse((45, 80, 91, 110), fill='#ebbc5c')
        for x, y in [(34, 87), (45, 96), (54, 84), (71, 93), (81, 84), (97, 97), (108, 86)]:
            draw.ellipse((x - 3, y - 2, x + 3, y + 2), fill='#c39445')
        for x, y, size in [(64, 18, 20), (94, 40, 13), (43, 52, 9)]:
            draw.polygon([(x, y), (x - size, y + size * 1.6), (x + size, y + size * 1.6)], fill='#39a7df')
            draw.ellipse((x - size, y + size, x + size, y + size * 2.6), fill='#39a7df')
            draw.ellipse((x - size * .58, y + size * 1.4, x - size * .22, y + size * 2), fill='#9bdef5')
    elif name == '@cracked-window':
        draw.rounded_rectangle((16, 16, 123, 125), 6, fill='#aed9e9', outline='#8c644e', width=8)
        draw.line((69, 21, 69, 120), fill='#8c644e', width=5)
        draw.line((21, 70, 118, 70), fill='#8c644e', width=5)
        for line in [[(89, 46), (108, 39), (118, 39)], [(89, 46), (81, 28), (81, 21)],
                     [(89, 46), (104, 54), (113, 69)], [(89, 46), (80, 52), (73, 65)]]:
            draw.line(line, fill='#44788c', width=3)
        draw.ellipse((83, 40, 95, 52), fill='#f2f9f5')
    elif name == '@renewable-power':
        draw.ellipse((7, 95, 134, 136), fill='#94c776')
        draw.ellipse((103, 11, 130, 38), fill='#f3c75a')
        draw.polygon([(41, 48), (47, 48), (52, 110), (37, 110)], fill='#e8f4f2', outline='#649596', width=2)
        for blade in [[(42, 49), (32, 14), (40, 11), (48, 48)], [(44, 49), (14, 64), (9, 57), (43, 44)],
                      [(45, 45), (78, 58), (78, 65), (42, 52)]]:
            draw.polygon(blade, fill='#f1f7f5', outline='#649596', width=2)
        draw.ellipse((39, 43, 50, 55), fill='#9bc4c3')
        draw.polygon([(79, 75), (126, 75), (135, 109), (64, 109)], fill='#486e9b', outline='#31537d', width=3)
        draw.line((77, 92, 129, 92), fill='#99cde1', width=2)
        draw.line((95, 77, 89, 108), fill='#99cde1', width=2)
        draw.line((111, 77, 113, 108), fill='#99cde1', width=2)
        draw.line((101, 109, 101, 122), fill='#52745f', width=5)
    elif name == '@fig':
        draw.polygon([(39, 22), (30, 15), (43, 10), (50, 23)], fill='#51774a')
        draw.ellipse((9, 43, 77, 121), fill='#795178')
        draw.polygon([(13, 68), (42, 19), (70, 69)], fill='#795178')
        draw.arc((19, 49, 64, 111), 115, 260, fill='#b287a1', width=4)
        draw.polygon([(64, 72), (101, 29), (127, 77)], fill='#795178')
        draw.ellipse((62, 53, 132, 132), fill='#795178')
        draw.polygon([(72, 77), (101, 37), (121, 80)], fill='#faf0cf')
        draw.ellipse((69, 58, 125, 126), fill='#faf0cf')
        draw.ellipse((77, 74, 118, 122), fill='#d4748b')
        for x, y in [(92, 80), (97, 88), (109, 94), (86, 95), (96, 103), (101, 110), (89, 112)]:
            draw.ellipse((x - 2, y - 2, x + 2, y + 2), fill='#ffe4a0')
    elif name == '@fridge':
        draw.rounded_rectangle((35, 9, 104, 132), 9, fill='#c4e8dc', outline='#527d78', width=4)
        draw.line((38, 53, 101, 53), fill='#527d78', width=4)
        draw.rounded_rectangle((47, 32, 52, 45), 2, fill='#527d78')
        draw.rounded_rectangle((47, 65, 52, 90), 2, fill='#527d78')
        draw.rounded_rectangle((93, 21, 97, 43), 2, fill='#e5f7ed')
        draw.rounded_rectangle((93, 63, 97, 114), 2, fill='#e5f7ed')
    elif name == '@fence':
        for y in (61, 101):
            draw.rounded_rectangle((7, y, 134, y + 15), 6, fill='#9c6542')
        for x in (13, 44, 75, 106):
            draw.polygon([(x, 53), (x + 10, 31), (x + 20, 53), (x + 20, 125), (x, 125)], fill='#d49969')
            draw.line((x + 4, 59, x + 4, 118), fill='#f0ba85', width=3)
            for y in (68, 108):
                draw.ellipse((x + 8, y, x + 12, y + 4), fill='#926444')
    elif name == '@greenhouse':
        outline = [(10, 126), (10, 61), (70, 20), (130, 61), (130, 126)]
        draw.polygon(outline, fill='#bde9e2', outline='#548a77', width=5)
        for x, height in ((39, 22), (70, 35), (102, 27)):
            draw.line((x, 108 - height, x, 123), fill='#49834c', width=4)
            draw.ellipse((x - 13, 107 - height, x, 118 - height), fill='#75aa52')
            draw.ellipse((x, 101 - height, x + 11, 111 - height), fill='#64a456')
        draw.line((10, 63, 130, 63), fill='#548a77', width=5)
        draw.line((54, 31, 48, 63, 48, 125), fill='#ecf8f3', width=4)
        draw.line((86, 31, 92, 63, 92, 125), fill='#ecf8f3', width=4)
        draw.line((13, 113, 38, 88), fill='#e7f8f1', width=4)
    else:
        raise ValueError(f'Unknown drawn subject: {name}')
    return image


def make_illustrations(recipe_path, output, font_path, words, *, lowercase=False):
    recipes = load_recipes(recipe_path)
    missing = sorted(set(words) - recipes.keys())
    extra = sorted(recipes.keys() - set(words))
    if missing or extra:
        raise ValueError(f'Illustration coverage mismatch. Missing: {missing}. Unknown: {extra}.')

    font = ImageFont.truetype(font_path, 109, layout_engine=ImageFont.Layout.RAQM)

    @lru_cache(maxsize=None)
    def glyph(symbol):
        if symbol == '@object:refrigerator':
            image = draw_subject('@fridge')
        elif symbol.startswith('@object:'):
            image = base_object(symbol.split(':', 1)[1])
        elif symbol.startswith('@'):
            image = draw_subject(symbol)
        else:
            image = Image.new('RGBA', (150, 146))
            # An unsupported joined sequence expands to more than one glyph.
            if font.getlength(symbol) > 140:
                raise ValueError(f'Cannot render illustration subject: {symbol}')
            ImageDraw.Draw(image).text((5, 3), symbol, font=font, embedded_color=True)
        bounds = image.getbbox()
        if not bounds:
            raise ValueError(f'Empty illustration subject: {symbol}')
        return image.crop(bounds)

    output.mkdir(parents=True, exist_ok=True)
    rendered = {}
    for word in words:
        recipe = recipes[word]
        if recipe not in rendered:
            image = illustrate(recipe, glyph)
            buffer = BytesIO()
            image.save(buffer, 'WEBP', quality=86, method=4)
            rendered[recipe] = buffer.getvalue()
        # Preserve case variants such as May and may on case-insensitive filesystems.
        filename = word.lower() if lowercase else re.sub(r'[A-Z]', lambda m: '_' + m[0].lower(), word)
        (output / (filename + '.webp')).write_bytes(rendered[recipe])
    print(f'Built {len(words)} illustrations for {output.name} ({len(rendered)} distinct scenes)')


def add_glyph(image, glyph, symbol, x, y, size, opacity=255):
    if not symbol:
        return
    detail = glyph(symbol).copy()
    detail.thumbnail((size, size), Image.Resampling.LANCZOS)
    if opacity < 255:
        detail.putalpha(detail.getchannel('A').point(lambda alpha: alpha * opacity // 255))
    image.paste(detail, (round(x - detail.width / 2), round(y - detail.height / 2)), detail)


def connector(draw, start, end, color, arrow=False):
    draw.line((start, end), fill=color, width=4)
    if arrow:
        x, y = end
        draw.line(((x - 8, y - 7), end, (x - 8, y + 7)), fill=color, width=4, joint='curve')


def illustrate(recipe, glyph):
    mode, hero, prop, context = recipe
    if ':' in hero and hero.startswith('@') and not hero.startswith('@object:'):
        return meaning_diagram(hero, SIZE)
    sky, ground, shadow, ink = PALETTES[mode]
    image = Image.new('RGB', SIZE, sky)
    draw = ImageDraw.Draw(image)

    if mode in {'change', 'compare', 'relation'}:
        draw.rounded_rectangle((14, 30, 119, 135), 19, fill='#fdfcf7', outline=ground, width=2)
        draw.rounded_rectangle((137, 30, 242, 135), 19, fill=ground)
        draw.rounded_rectangle((111, 68, 145, 96), 11, fill='#fdfcf7', outline=ground, width=2)
        if mode == 'compare':
            draw.line((128, 74, 128, 90), fill=ink, width=3)
        else:
            connector(draw, (117, 82), (138, 82), ink, arrow=mode == 'change')
        add_glyph(image, glyph, hero, 64, 82, 86)
        add_glyph(image, glyph, prop, 192, 82, 86)
        add_glyph(image, glyph, context, 128, 28, 38)
        return image

    # Use one ground plane, with supporting objects placed at a different depth.
    draw.ellipse((-35, 103, 292, 207), fill=ground)
    if mode in {'object', 'denied'}:
        draw.ellipse((72, 132, 184, 147), fill=shadow)
        add_glyph(image, glyph, context, 202, 67, 48, 200)
        add_glyph(image, glyph, hero, 127, 79, 109)
        add_glyph(image, glyph, prop, 184, 118, 57)
        if mode == 'denied':
            draw.ellipse((73, 24, 181, 132), outline='#fdfcf7', width=13)
            draw.line((91, 114, 164, 42), fill='#fdfcf7', width=15)
            draw.ellipse((73, 24, 181, 132), outline=ink, width=7)
            draw.line((91, 114, 164, 42), fill=ink, width=8)
        return image

    if mode == 'repeat':
        draw.ellipse((61, 131, 211, 147), fill=shadow)
        add_glyph(image, glyph, context, 202, 43, 42, 200)
        add_glyph(image, glyph, hero, 65, 82, 50, 140)
        add_glyph(image, glyph, hero, 105, 73, 69, 205)
        add_glyph(image, glyph, hero, 154, 87, 97)
        add_glyph(image, glyph, prop, 217, 113, 52)
        return image

    if not (prop or context):
        draw.ellipse((72, 132, 184, 147), fill=shadow)
        add_glyph(image, glyph, hero, 128, 80, 112)
        return image

    if mode == 'action':
        draw.ellipse((30, 129, 205, 146), fill=shadow)
        add_glyph(image, glyph, context, 203 if prop else 166, 63, 55 if prop else 78, 218)
        if prop:
            draw.arc((92, 39, 164, 72), 199, 339, fill=ink, width=3)
        add_glyph(image, glyph, hero, 85, 81, 105)
        add_glyph(image, glyph, prop, 167, 105, 75)
        return image

    draw.ellipse((35, 130, 227, 147), fill=shadow)
    add_glyph(image, glyph, context, 169 if not prop else 195, 65, 76 if not prop else 57, 212)
    add_glyph(image, glyph, prop, 164, 94, 95)
    add_glyph(image, glyph, hero, 102, 88, 106)
    return image


