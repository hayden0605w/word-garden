"""Draw the base catalog's concrete objects and meaning diagrams."""

from math import atan2, cos, sin

from PIL import Image, ImageDraw, ImageFont


INK = '#315e55'
CORAL = '#ea8268'
SAND = '#d5ad79'
LEAF = '#9abe7d'
WATER = '#7bb7d1'


def dot(draw, x, y, radius=14, color=CORAL):
    draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=color)


def arrow(draw, start, end):
    draw.line((start, end), fill=INK, width=5)
    angle = atan2(end[1] - start[1], end[0] - start[0])
    tip = [(end[0] - 13 * cos(angle + offset), end[1] - 13 * sin(angle + offset))
           for offset in (-0.55, 0.55)]
    draw.line((tip[0], end, tip[1]), fill=INK, width=5)


def describe_space(draw, value):
    draw.ellipse((12, 122, 244, 163), fill='#dce9d0')
    if value == 'across':
        draw.polygon([(93, 15), (162, 15), (180, 152), (76, 152)], fill='#788d90')
        for x in range(88, 172, 13):
            draw.rounded_rectangle((x, 83, x + 6, 103), 2, fill='#f7f6e6')
        arrow(draw, (56, 72), (204, 72))
        dot(draw, 49, 72, 12)
        return
    if value == 'through':
        draw.rounded_rectangle((80, 23, 175, 137), 44, fill='#a8bb99', outline='#89a080', width=5)
        draw.rounded_rectangle((100, 46, 156, 139), 27, fill='#567c71')
        draw.rectangle((99, 106, 157, 139), fill='#567c71')
        draw.polygon([(49, 144), (111, 100), (145, 100), (210, 144)], fill='#d4cba7')
        arrow(draw, (51, 133), (144, 103))
        dot(draw, 48, 135, 11)
        return
    if value == 'around':
        draw.rounded_rectangle((101, 52, 155, 114), 8, fill=SAND)
        draw.arc((56, 22, 203, 140), 28, 351, fill=INK, width=4)
        arrow(draw, (198, 68), (199, 84))
        dot(draw, 55, 82, 12)
        return
    if value == 'under':
        draw.rounded_rectangle((59, 53, 196, 65), 4, fill='#b78351')
        for x in (70, 176):
            draw.rounded_rectangle((x, 62, x + 10, 132), 4, fill=SAND)
        dot(draw, 128, 113)
        return
    if value in {'in', 'inside', 'into', 'outside'}:
        draw.rounded_rectangle((137, 47, 210, 125), 9, fill='#faefcf', outline='#af8862', width=5)
        if value == 'outside':
            dot(draw, 64, 93)
        elif value == 'into':
            draw.line((137, 72, 137, 101), fill='#faefcf', width=6)
            arrow(draw, (69, 86), (171, 86))
            dot(draw, 52, 86, 13)
        else:
            dot(draw, 174, 88)
        return
    if value == 'between':
        for x in (59, 162):
            draw.rounded_rectangle((x, 59, x + 36, 116), 8, fill=SAND)
        dot(draw, 128, 87)
        return
    positions = {
        'above': (128, 39), 'below': (128, 127), 'on': (128, 52),
        'beside': (82, 92), 'near': (169, 52), 'behind': (139, 64),
        'left': (66, 89), 'right': (190, 89),
    }
    x, y = positions[value]
    if value in {'left', 'right'}:
        direction = -1 if value == 'left' else 1
        arrow(draw, (128, 51), (128 + direction * 60, 51))
    if value == 'behind':
        dot(draw, x, y, 18)
    draw.rounded_rectangle((107, 66, 149, 108), 8, fill=SAND)
    if value != 'behind':
        dot(draw, x, y)


def numeral(draw, xy, value, size, fill=INK):
    draw.text(xy, str(value), font=ImageFont.load_default(size), fill=fill, anchor='mm')


def meaning_diagram(subject, size):
    kind, value = subject[1:].split(':', 1)
    image = Image.new('RGB', size, '#f0f5e8')
    draw = ImageDraw.Draw(image)
    if kind == 'spatial':
        describe_space(draw, value)
    elif kind == 'color':
        draw.ellipse((76, 126, 180, 145), fill='#dce9d0')
        draw.rounded_rectangle((65, 32, 191, 130), 19, fill=value, outline='#95a994', width=3)
        draw.rounded_rectangle((76, 42, 114, 47), 3, fill='#f6f8ee')
    elif kind == 'number':
        n = int(value)
        if n <= 10:
            numeral(draw, (128, 61), n, 74)
            columns = min(n, 5)
            for i in range(n):
                dot(draw, 128 + (i % 5 - (columns - 1) / 2) * 21, 111 + i // 5 * 18, 6)
        else:
            numeral(draw, (128, 82), f'{n:,}', 49 if n >= 1000000 else 66)
    elif kind == 'ordinal':
        for i in range(1, 4):
            x = 25 + (i - 1) * 71
            selected = i == int(value)
            draw.rounded_rectangle((x, 49, x + 64, 115), 12, fill=INK if selected else '#dce9d0')
            numeral(draw, (x + 32, 82), i, 40, '#fffcef' if selected else INK)
    elif kind in {'month', 'weekday'}:
        selected = int(value)
        draw.rounded_rectangle((39, 20, 217, 144), 15, fill='#fffdf4', outline='#bdd3b4', width=3)
        draw.rounded_rectangle((40, 20, 216, 52), 13, fill=INK)
        for x in (81, 174):
            draw.rounded_rectangle((x, 14, x + 8, 33), 4, fill=LEAF)
        if kind == 'month':
            numeral(draw, (128, 98), selected, 64)
        else:
            for i in range(1, 8):
                x = 64 + (i - 1) * 21
                dot(draw, x, 94, 9, CORAL if i == selected else '#dce9d0')
                numeral(draw, (x, 94), i, 10, '#fffdf4' if i == selected else INK)
    elif kind == 'fraction':
        parts = int(value)
        for i in range(parts):
            start = -90 + i * 360 / parts
            draw.pieslice((70, 24, 186, 140), start, start + 360 / parts,
                          fill=CORAL if not i else '#dce9d0', outline='#f9fcf1', width=4)
    elif kind == 'size':
        draw.rounded_rectangle((30, 36, 226, 132), 18, fill='#e1ead8')
        small = value == 'small'
        big = not small
        dot(draw, 88, 87, 13, CORAL if small else LEAF)
        dot(draw, 165, 87, 36, CORAL if big else LEAF)
        focus_x, focus_y = (88, 77) if small else (165, 50)
        arrow(draw, (focus_x, 20), (focus_x, focus_y - 3))
    elif kind == 'condition':
        draw.rounded_rectangle((26, 36, 94, 128), 9, fill='#d9eaf1')
        draw.ellipse((44, 56, 77, 73), fill='#8badbf')
        for x, y in [(49, 78), (62, 77), (71, 80)]:
            draw.line((x, y, x - 4, y + 12), fill=WATER, width=3)
        arrow(draw, (101, 82), (146, 82))
        draw.rounded_rectangle((154, 36, 229, 128), 9, fill='#dce9d0' if value == 'so' else '#e7eadc')
        draw.pieslice((164, 55, 220, 103), 180, 360, fill=CORAL)
        draw.line((192, 79, 192, 109, 200, 109), fill=INK, width=3, joint='curve')
        if value == 'if':
            dot(draw, 123, 52, 13, SAND)
            numeral(draw, (123, 52), '?', 19)
        elif value == 'because':
            draw.rounded_rectangle((24, 34, 96, 130), 10, outline=INK, width=3)
        else:
            draw.rounded_rectangle((152, 34, 231, 130), 10, outline=INK, width=3)
    elif kind == 'amount':
        count = int(value)
        draw.ellipse((66, 123, 190, 151), fill='#dce9d0')
        draw.rounded_rectangle((70, 76, 186, 133), 17, fill=SAND)
        for i in range(count):
            x = 86 + (i % 4) * 28 + (12 if i // 4 else 0)
            y = 76 - i // 4 * 24
            dot(draw, x, y, 12, CORAL)
            draw.ellipse((x + 1, y - 15, x + 9, y - 8), fill='#6a9b56')
        draw.rounded_rectangle((68, 85, 188, 103), 7, fill='#bd9164')
    else:
        raise ValueError(f'Unknown diagram: {subject}')
    return image


def base_object(name):
    image = Image.new('RGBA', (140, 140))
    draw = ImageDraw.Draw(image)
    if name == 'bottle':
        draw.polygon([(57, 18), (82, 18), (82, 43), (100, 57), (103, 128),
                      (37, 128), (40, 57), (57, 43)], fill='#b7e0e9', outline='#5d9eb2', width=4)
        draw.rounded_rectangle((55, 10, 84, 24), 4, fill='#528d88')
        draw.rounded_rectangle((45, 73, 95, 105), 6, fill=WATER)
        draw.line((49, 63, 49, 116), fill='#e5f6f5', width=4)
    elif name in {'bun', 'sugar'}:
        if name == 'bun':
            draw.ellipse((12, 34, 128, 119), fill='#b97545')
            draw.ellipse((14, 30, 127, 106), fill='#e3a757')
            for x, y in [(42, 52), (67, 44), (85, 59), (101, 46)]:
                draw.ellipse((x, y, x + 8, y + 3), fill='#ffe4a3')
            draw.arc((29, 39, 102, 91), 189, 310, fill='#edbd72', width=4)
        else:
            for x, y in [(11, 45), (70, 58), (40, 78)]:
                draw.polygon([(x, y + 12), (x + 27, y), (x + 49, y + 10),
                              (x + 49, y + 39), (x + 27, y + 51), (x, y + 39)],
                             fill='#e7eee8', outline='#adbfaf', width=3)
                draw.polygon([(x, y + 12), (x + 27, y), (x + 49, y + 10), (x + 26, y + 21)], fill='#fffff6')
                draw.line((x + 26, y + 21, x + 26, y + 48), fill='#adbfaf', width=2)
    elif name == 'eraser':
        outline = [(12, 87), (56, 39), (125, 39), (125, 55), (85, 106), (12, 106)]
        draw.polygon(outline, fill='#d48279', outline='#a95657', width=3)
        draw.polygon([(13, 87), (57, 39), (125, 39), (85, 87)], fill='#e7a6a1')
        draw.polygon([(82, 39), (126, 39), (85, 87), (41, 87)], fill='#81afbe')
        draw.polygon([(41, 87), (85, 87), (85, 106), (41, 106)], fill='#6094a7')
    elif name == 'glue':
        draw.polygon([(65, 8), (77, 8), (82, 32), (59, 32)], fill=CORAL)
        draw.rounded_rectangle((45, 29, 96, 49), 4, fill='#d77155')
        draw.rounded_rectangle((32, 47, 109, 129), 12, fill='#f8f4dd', outline='#88aaa2', width=4)
        draw.rounded_rectangle((42, 74, 99, 107), 6, fill='#77b9ae')
        draw.polygon([(70, 79), (62, 92), (78, 92)], fill='#e9f7f3')
        draw.ellipse((62, 88, 78, 101), fill='#e9f7f3')
    elif name in {'guava', 'papaya'}:
        flesh, skin, seed = ('#efa0af', '#91b85c', '#e7c58e') if name == 'guava' else ('#f4a54c', '#7aa352', '#5b3e37')
        first = (12, 32, 91, 118) if name == 'guava' else (11, 20, 79, 128)
        second = (55, 42, 132, 119) if name == 'guava' else (60, 19, 129, 129)
        draw.ellipse(first, fill=skin)
        draw.ellipse(second, fill=skin)
        x0, y0, x1, y1 = second
        draw.ellipse((x0 + 5, y0 + 5, x1 - 5, y1 - 5), fill=flesh)
        draw.ellipse((x0 + 22, y0 + 22, x1 - 20, y1 - 19), fill='#f7c4a5' if name == 'guava' else '#ffd278')
        for dx, dy in [(30, 29), (40, 37), (27, 46), (36, 53), (47, 47), (40, 58)]:
            dot(draw, x0 + dx, y0 + dy, 2 if name == 'guava' else 3, seed)
        draw.polygon([(41, 36), (45, 20), (64, 17), (59, 29)], fill='#54864c')
    elif name in {'lake', 'river'}:
        draw.ellipse((4, 16, 135, 130), fill='#d7eabf')
        for x, y in [(27, 42), (110, 34), (103, 109), (23, 110)]:
            draw.rounded_rectangle((x - 2, y, x + 2, y + 12), 2, fill='#987952')
            dot(draw, x, y - 4, 10, LEAF)
        if name == 'lake':
            draw.ellipse((23, 47, 119, 115), fill=WATER)
            draw.ellipse((63, 40, 109, 96), fill=WATER)
            draw.line((38, 81, 61, 81), fill='#d9eef0', width=3)
            draw.line((76, 95, 98, 95), fill='#d9eef0', width=3)
        else:
            points = [(80, 8), (60, 33), (60, 50), (88, 63), (85, 81), (56, 97), (52, 131)]
            draw.line(points, fill=WATER, width=26, joint='curve')
            draw.line((67, 40, 63, 50, 79, 61), fill='#d9eef0', width=3, joint='curve')
            draw.line((78, 82, 61, 93), fill='#d9eef0', width=3)
    elif name == 'seesaw':
        draw.polygon([(70, 77), (48, 125), (94, 125)], fill=LEAF)
        draw.line((11, 101, 128, 53), fill='#a47153', width=10)
        for x, y, color in [(25, 94, CORAL), (111, 57, WATER)]:
            dot(draw, x, y - 29, 11, color)
            draw.line((x, y - 17, x, y - 3), fill=color, width=10)
    elif name == 'stairs':
        draw.polygon([(10, 121), (10, 100), (40, 100), (40, 75), (70, 75), (70, 50),
                      (100, 50), (100, 24), (129, 24), (129, 121)], fill=LEAF)
        draw.line((16, 96, 114, 15), fill='#a67650', width=5)
        for x, y in [(20, 88), (52, 62), (82, 37), (112, 13)]:
            draw.line((x, y, x, y + 19), fill='#a67650', width=3)
    elif name == 'swing':
        draw.line((15, 126, 27, 18, 114, 18, 125, 126), fill='#649078', width=7)
        for x in (48, 94):
            draw.line((x, 20, x - 7, 104), fill='#a37151', width=4)
        draw.rounded_rectangle((33, 102, 95, 115), 5, fill=CORAL)
    elif name == 'tape':
        draw.ellipse((16, 28, 111, 114), fill='#c6aa79', outline='#977d53', width=4)
        draw.ellipse((17, 23, 110, 102), fill='#f1d58f', outline='#ac8b55', width=3)
        draw.ellipse((43, 42, 84, 82), fill='#fcf2d8', outline='#aa8d63', width=4)
        draw.polygon([(89, 92), (134, 99), (125, 115), (79, 105)], fill='#e3c483')
    elif name == 'towel':
        draw.rounded_rectangle((18, 16, 121, 27), 6, fill='#aa8057')
        draw.rounded_rectangle((31, 21, 106, 122), 7, fill='#83b8bd')
        for y in (99, 108):
            draw.line((34, y, 102, y), fill='#dbede7', width=4)
        for x in range(36, 105, 9):
            draw.line((x, 117, x, 130), fill='#83b8bd', width=4)
    elif name == 'table':
        for x, y in [(24, 64), (110, 64), (38, 47), (97, 47)]:
            draw.rounded_rectangle((x, y, x + 8, y + 50), 3, fill='#a77b51')
        draw.polygon([(23, 52), (115, 52), (132, 74), (8, 74)], fill=SAND)
        draw.rounded_rectangle((8, 69, 132, 80), 4, fill='#bc8c5d')
        draw.line((31, 60, 106, 60), fill='#e8c89d', width=3)
    elif name == 'skirt':
        draw.polygon([(47, 29), (93, 29), (126, 111), (111, 123), (29, 123), (14, 111)],
                     fill='#a795cf', outline='#735e9a', width=4)
        draw.rounded_rectangle((46, 25, 94, 40), 5, fill='#735e9a')
        for a, b in [(50, 33), (63, 56), (76, 83), (88, 106)]:
            draw.line((a, 43, b, 119), fill='#8170ae', width=3)
    elif name == 'nail':
        draw.polygon([(28, 97), (93, 41), (103, 52), (40, 109), (20, 117)],
                     fill='#98aab2', outline='#556f78', width=3)
        draw.polygon([(84, 39), (102, 24), (120, 45), (103, 60)], fill='#7d959f', outline='#556f78', width=3)
        draw.line((36, 98, 93, 49), fill='#d1e1e3', width=3)
    elif name == 'stomach':
        draw.rounded_rectangle((31, 12, 110, 127), 35, fill='#e7f0dc', outline='#a6be9b', width=3)
        draw.line((75, 23, 75, 52, 82, 64), fill='#bd776a', width=9, joint='curve')
        draw.ellipse((59, 51, 99, 91), fill=CORAL)
        draw.ellipse((42, 72, 93, 103), fill=CORAL)
        draw.line((53, 84, 46, 86, 42, 99), fill='#bd776a', width=7, joint='curve')
    elif name == 'small-drink':
        draw.polygon([(41, 25), (100, 25), (91, 123), (50, 123)], fill='#d6eced', outline='#6ba4ae', width=4)
        draw.polygon([(50, 103), (92, 103), (90, 119), (52, 119)], fill='#f7eac5')
        draw.line((49, 34, 56, 91), fill='#f5ffff', width=4)
    elif name == 'busy-desk':
        draw.rounded_rectangle((29, 95, 114, 105), 5, fill='#b88354')
        for x in (34, 103):
            draw.rounded_rectangle((x, 103, x + 7, 125), 2, fill='#b88354')
        dot(draw, 75, 49, 16, '#e9b68e')
        draw.pieslice((59, 31, 91, 55), 180, 360, fill='#635349')
        draw.rounded_rectangle((55, 67, 94, 99), 10, fill='#77aaba')
        draw.line((59, 76, 47, 89), fill='#e9b68e', width=8)
        draw.polygon([(60, 80), (94, 80), (100, 98), (65, 98)], fill='#435d68')
        for y, color in [(92, CORAL), (86, LEAF), (80, WATER)]:
            draw.rounded_rectangle((31, y, 52, y + 6), 2, fill=color)
        dot(draw, 108, 45, 15, '#f7ecd2')
        draw.line((108, 36, 108, 45, 115, 45), fill='#537166', width=2)
    elif name == 'rain-play':
        draw.ellipse((9, 97, 130, 128), fill='#afd8df')
        for x, y in [(23, 36), (36, 28), (48, 39)]:
            dot(draw, x, y, 13, '#8faab8')
        for x, y in [(23, 55), (40, 60), (51, 52), (32, 79)]:
            draw.line((x, y, x - 4, y + 9), fill=WATER, width=3)
        dot(draw, 91, 67, 10, '#e9b68e')
        draw.line((87, 78, 80, 96, 65, 103), fill='#4f896a', width=8)
        draw.line((81, 90, 101, 99), fill='#4f896a', width=7)
        draw.pieslice((62, 26, 121, 69), 180, 360, fill=CORAL)
        draw.line((90, 47, 91, 89, 101, 88), fill='#916752', width=3, joint='curve')
        dot(draw, 108, 108, 7, SAND)
    else:
        raise ValueError(f'Unknown base subject: {name}')
    return image
