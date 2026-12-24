"""A printed page and the red pen that edits it.

The page is laid out from data (title, photo, ingredient lines, steps), and so
are the edits: strike this, write that above it, ring this, note that beside
it. `Ink` turns the edits into strokes with times, draws the page as it looks
at any moment, and says where the pen's tip is, so the 3D pen, its shadow and
the wet line can never disagree.

Only words the app really produced belong in the edits.
"""
import bisect
import math
import random
import re

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 2400, 3400
PHOTO, LEFT, RIGHT = 760, 300, 1490
PITCH = 146  # between the ruled lines of a card
PAPER, INK, QUIET, RED = (250, 243, 230), (39, 34, 30), (112, 98, 86), (178, 44, 22)
FRAC = {'¼': '1/4', '½': '1/2', '¾': '3/4', '⅜': '3/8'}


class Type:
    """Text with real small fractions, in a font that has none."""

    def __init__(self, path, size):
        self.f, self.s = ImageFont.truetype(path, size), ImageFont.truetype(path, round(size * 0.58))
        self.size = size

    def runs(self, text):
        for part in re.split(r'([¼½¾⅜])', text):
            if part in FRAC:
                yield 'frac', FRAC[part]
            elif part:
                yield 'text', part

    def width(self, text):
        w = 0
        for kind, s in self.runs(text):
            if kind == 'text':
                w += self.f.getlength(s)
            else:
                a, b = s.split('/')
                w += self.s.getlength(a) + self.s.getlength(b) + self.size * 0.13
        return w

    def draw(self, d, x, y, text, fill):
        """y is the baseline."""
        for kind, s in self.runs(text):
            if kind == 'text':
                d.text((x, y), s, font=self.f, fill=fill, anchor='ls')
                x += self.f.getlength(s)
            else:
                a, b = s.split('/')
                k, x0 = self.size, x
                d.text((x, y - k * 0.29), a, font=self.s, fill=fill, anchor='ls')
                x += self.s.getlength(a)
                d.line([(x - k * 0.03, y + k * 0.02), (x + k * 0.16, y - k * 0.66)], fill=fill, width=max(2, round(k * 0.045)))
                x += k * 0.13
                d.text((x, y), b, font=self.s, fill=fill, anchor='ls')
                x += self.s.getlength(b)
        return x


def wrap(t, text, width):
    out, line = [], ''
    for w in text.split(' '):
        if line and t.width(line + ' ' + w) > width:
            out.append(line)
            line = w
        else:
            line = (line + ' ' + w).strip()
    return out + [line]


class Page:
    """The print. `where` remembers every phrase's box, keyed the way edits name them."""

    def __init__(self, data, fonts):
        self.where, self.fonts = {}, fonts
        im = Image.new('RGB', (W, H), PAPER)
        d = ImageDraw.Draw(im)
        ph = Image.open(data['photo']).convert('RGB')
        k = max(W / ph.width, PHOTO / ph.height)
        ph = ph.resize((round(ph.width * k), round(ph.height * k)), Image.LANCZOS)
        top = round((ph.height - PHOTO) * data.get('photoY', 0.5))
        im.paste(ph.crop(((ph.width - W) // 2, top, (ph.width - W) // 2 + W, top + PHOTO)), (0, 0))
        title, body, head, small = Type(fonts['display'], 230), Type(fonts['display'], 74), Type(fonts['text'], 38), Type(fonts['display'], 46)
        self.body, self.small = body, small
        title.draw(d, LEFT - 8, PHOTO + 235, data['title'], INK)
        self.mark('serves', body, d, LEFT, PHOTO + 372, data['serves'], INK)
        body.draw(d, W - 130 - body.width(data['time']), PHOTO + 372, data['time'], QUIET)
        d.line([(LEFT, PHOTO + 430), (W - 130, PHOTO + 430)], fill=(196, 178, 158), width=3)
        y = PHOTO + 520
        for g in data['ingredients']:
            head.draw(d, LEFT, y, g['title'].upper(), (145, 65, 38))
            y += 118
            for line in g['items']:
                y += line.get('before', 0)
                self.mark(line['id'], body, d, LEFT, y, line['text'], INK)
                y += 112
            y += 40
        x0, y = RIGHT, PHOTO + 520
        head.draw(d, x0, y, data.get('methodTitle', 'Method').upper(), (145, 65, 38))
        y += 92
        for n, step in enumerate(data['steps'], 1):
            head.draw(d, x0 - 62, y, str(n), (145, 65, 38))
            for i, line in enumerate(wrap(small, step['text'], W - 130 - x0)):
                self.mark(f"{step['id']}.{i}", small, d, x0, y, line, INK)
                y += 52
            y += 34 + step.get('after', 0)
        self.image = im

    def mark(self, key, t, d, x, y, text, fill):
        t.draw(d, x, y, text, fill)
        self.where[key] = (t, x, y, text)

    def box(self, key, phrase=None):
        t, x, y, text = self.where[key]
        phrase = phrase or text
        i = text.index(phrase)
        x0 = x + t.width(text[:i])
        return x0, y - t.size * 0.62, x0 + t.width(phrase), y + t.size * 0.12

    def find(self, step, phrase):
        for k, (_, _, _, text) in self.where.items():
            if k.startswith(step + '.') and phrase in text:
                return self.box(k, phrase)
        raise KeyError(f'{phrase!r} is not on one line of {step}')


class Card(Page):
    """An old typed recipe card: ruled stock, uneven keys, and the marks of a kitchen."""

    def __init__(self, data, fonts):
        self.where, self.fonts = {}, fonts
        r = random.Random(data.get('seed', 5))
        im = Image.new('RGB', (W, H), (243, 229, 199))
        # Age: the edges yellow, and the stock is mottled.
        age = Image.effect_noise((W // 9, H // 9), 46).resize((W, H), Image.BICUBIC)
        im = Image.composite(im, Image.new('RGB', (W, H), (232, 212, 172)), age)
        edge = Image.new('L', (W // 8, H // 8), 90)
        ImageDraw.Draw(edge).rounded_rectangle([14, 14, W // 8 - 14, H // 8 - 14], 20, fill=0)
        edge = edge.filter(ImageFilter.GaussianBlur(12)).resize((W, H), Image.BICUBIC)
        im.paste((186, 146, 92), (0, 0), edge)
        d = ImageDraw.Draw(im)
        for i in range(20):
            y = 520 + i * PITCH
            d.line([(110, y + 30), (W - 110, y + 30)], fill=(176, 194, 196), width=4)
        d.line([(110, 382), (W - 110, 382)], fill=(196, 92, 74), width=7)
        title, body, small = Type(fonts['type'], 210), Type(fonts['type'], 98), Type(fonts['type'], 98)
        self.body, self.small, self.r = body, small, r
        self.mark('title', title, d, 180, 322, data['title'], INK)
        y = 520
        for line in data['ingredients']:
            self.mark(line['id'], body, d, 180, y, line['text'], INK)
            y += PITCH
        y += PITCH
        for step in data['steps']:
            for i, line in enumerate(wrap(small, step['text'], W - 400)):
                self.mark(f"{step['id']}.{i}", small, d, 180, y, line, INK)
                y += PITCH
            y += step.get('gap', 0) * PITCH
        self.image = self.stain(im, data.get('stains', []))

    def mark(self, key, t, d, x, y, text, fill):
        """Typed one key at a time: some strike harder, and none sit quite level."""
        self.where[key] = (t, x, y, text)
        for i, c in enumerate(text):
            k = self.r.uniform(0, 34)
            d.text((x + t.f.getlength(text[:i]), y + self.r.choice([-2, -1, 0, 0, 0, 1, 2])), c, font=t.f, fill=tuple(round(v + k) for v in fill), anchor='ls')

    @staticmethod
    def stain(im, stains):
        for n, (x, y, size, kind) in enumerate(stains):
            r = random.Random(n + 3)
            m = Image.new('L', (size * 2, size * 2), 0)
            d = ImageDraw.Draw(m)
            ph, k = [r.uniform(0, 6) for _ in range(3)], 0.008 if kind == 'ring' else 0.06
            rim = [(size + size * 0.8 * (1 + k * math.sin(3 * a + ph[0]) + k * 0.6 * math.sin(7 * a + ph[1])) * math.cos(a), size + size * 0.8 * (1 + k * math.sin(2 * a + ph[2]) + k * 0.6 * math.sin(5 * a)) * math.sin(a)) for a in (i * math.tau / 90 for i in range(90))]
            if kind == 'ring':
                d.line(rim + rim[:2], fill=105, width=max(6, size // 16))
                m = Image.blend(m, m.filter(ImageFilter.GaussianBlur(size // 18)), 0.6)
                colour = (122, 78, 38)
            else:
                d.polygon(rim, fill=70)
                d.line(rim + rim[:2], fill=112, width=8)
                m = m.filter(ImageFilter.GaussianBlur(5))
                colour = (170, 118, 52)
            im.paste(colour, (x - size, y - size), m)
        return im


def wobble(pts, seed, amount=3.0):
    r = random.Random(seed)
    a, b = r.uniform(0, 6), r.uniform(0, 6)
    return [(x + amount * math.sin(i * 0.23 + a), y + amount * math.sin(i * 0.31 + b)) for i, (x, y) in enumerate(pts)]


class Ink:
    """Edits as strokes in time. Each is ('line', t0, t1, pts, width) or ('hand', t0, t1, mask, x, y, tips)."""

    def __init__(self, page, edits):
        self.page, self.strokes = page, []
        for n, e in enumerate(edits):
            t0, t1 = e['at'], e['at'] + e['takes']
            if e['do'] in ('strike', 'ring', 'under'):
                box = page.box(e['on'], e.get('phrase')) if e['on'] in page.where else page.find(e['on'], e['phrase'])
                x0, y0, x1, y1 = box
                if e['do'] == 'strike':
                    y = y0 + (y1 - y0) * 0.55
                    pts = [(x0 - 14 + (x1 - x0 + 28) * i / 40, y + 7 - 12 * i / 40) for i in range(41)]
                elif e['do'] == 'under':
                    pts = [(x0 + (x1 - x0) * i / 40, y1 + 14 - 7 * math.sin(math.pi * i / 40)) for i in range(41)]
                else:
                    cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 + 40, (y1 - y0) / 2 + e.get('pad', 30)
                    pts = [(cx + rx * (1 + 0.05 * i / 70) * math.cos(-2.2 + 6.75 * i / 70), cy + ry * (1 + 0.1 * i / 70) * math.sin(-2.2 + 6.75 * i / 70)) for i in range(71)]
                self.strokes.append(('line', t0, t1, wobble(pts, n), e.get('width', 9)))
            elif e['do'] == 'write':
                if 'over' in e:
                    x0, y0, _, _ = page.box(e['over'], e.get('phrase'))
                    x, y = x0 + e.get('dx', 0), y0 - 8 + e.get('dy', 0)
                elif 'beside' in e:
                    # In the margin, on the same line, ending just before the printed amount.
                    x0, _, x1, _ = page.box(e['beside'], e.get('phrase'))
                    w = Type(page.fonts['accent'], e.get('size', 84)).width(e['text'])
                    x, y = (x1 + 62 if e.get('after') else x0 - 40 - w), page.where[e['beside']][2] + e.get('dy', 0)
                else:
                    x, y = e['x'], e['y']
                t = Type(page.fonts['accent'], e.get('size', 84))
                rows = e['text'].split('\n')
                span = sum(t.width(r) for r in rows)
                for r in rows:
                    w = t.width(r)
                    take = (t1 - t0) * w / span
                    self.hand(t, r, x, y, t0, t0 + take * 0.94, n)
                    t0 += take
                    y += t.size * 0.98
        self.strokes.sort(key=lambda s: s[1])
        self.begins = [s[1] for s in self.strokes]
        self.done, self.base = 0, page.image.copy()

    def hand(self, t, text, x, y, t0, t1, seed):
        w, h, up = math.ceil(t.width(text)) + 24, round(t.size * 1.5), round(t.size)
        m = Image.new('L', (w, h), 0)
        t.draw(ImageDraw.Draw(m), 10, up, text, 255)
        # The tip rides the ink at the edge of what is written, so it bobs like a hand does.
        tips, last, px = [], up - t.size * 0.25, m.load()
        for i in range(w):
            on = [j for j in range(0, h, 3) if px[i, j] > 90]
            if on:
                last += (on[(i // 7) % 2 - 1 if len(on) > 1 else 0] - last) * 0.35
            tips.append(last)
        self.strokes.append(('hand', t0, t1, m, round(x - 10), round(y - up), tips))

    def draw_on(self, im, s, u):
        if s[0] == 'line':
            pts = s[3][:max(2, round(len(s[3]) * u))]
            d = ImageDraw.Draw(im)
            for i, (a, b) in enumerate(zip(pts, pts[1:])):
                w = round(s[4] * (0.78 + 0.3 * math.sin(i * 0.17 + 1)))
                d.line([a, b], fill=RED, width=w)
                d.ellipse([b[0] - w / 2, b[1] - w / 2, b[0] + w / 2, b[1] + w / 2], fill=RED)
        else:
            m = s[3]
            c = m.crop((0, 0, max(1, round(m.width * u)), m.height))
            im.paste(RED, (s[4], s[5]), c)

    def at(self, t):
        """The page at time t. Ask in order: finished strokes are kept, not redrawn."""
        while self.done < len(self.strokes) and self.strokes[self.done][2] <= t:
            self.draw_on(self.base, self.strokes[self.done], 1)
            self.done += 1
        im = self.base.copy()
        for s in self.strokes[self.done:]:
            if s[1] < t:
                self.draw_on(im, s, min(1, (t - s[1]) / (s[2] - s[1])))
        return im

    def tip(self, t, rest):
        """(x, y, lift) of the pen. Between strokes it hops; before and after it waits at `rest`."""
        def on(s, u):
            u = min(1, max(0, u))
            if s[0] == 'line':
                return s[3][min(len(s[3]) - 1, round((len(s[3]) - 1) * u))]
            return s[4] + s[3].width * u, s[5] + s[6][min(len(s[6]) - 1, round((len(s[6]) - 1) * u))]
        i = bisect.bisect_right(self.begins, t) - 1
        if i >= 0 and t <= self.strokes[i][2]:
            s = self.strokes[i]
            return (*on(s, (t - s[1]) / (s[2] - s[1])), 0.0)
        a = (self.strokes[i][2], *on(self.strokes[i], 1)) if i >= 0 else None
        b = (self.strokes[i + 1][1], *on(self.strokes[i + 1], 0)) if i + 1 < len(self.strokes) else None
        away = 0.45
        if a and b and b[0] - a[0] < 2 * away:
            u = (t - a[0]) / max(1e-6, b[0] - a[0])
            u = u * u * (3 - 2 * u)
            return a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, math.sin(math.pi * u) * min(0.16, 0.03 + (b[0] - a[0]) * 0.3)
        x, y, near = (b[1], b[2], 1 - (b[0] - t) / away) if b and (not a or b[0] - t < away) else (a[1], a[2], 1 - (t - a[0]) / away)
        near = max(0.0, min(1.0, near))
        near = near * near * (3 - 2 * near)
        return rest[0] + (x - rest[0]) * near, rest[1] + (y - rest[1]) * near, (1 - near) * rest[2] + 0.05 * math.sin(math.pi * near)
