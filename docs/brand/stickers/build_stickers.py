# ZeroBots AI – 40 Telegram stickers (512x512 PNG, transparent). Run: python build_stickers.py
import math, random, os
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.dirname(os.path.abspath(__file__))
os.makedirs(f'{OUT}/png', exist_ok=True)
W_, L_, R_, B_, G_, D_ = '#F2F4F7', '#C6FF3D', '#FF4D6D', '#5CC8FF', '#FFC83D', '#0B0E11'
COL = {'W': W_, 'L': L_, 'R': R_, 'B': B_, 'G': G_}
SS = 4; P = 22 * SS          # cell pitch at supersample

# ---------- pixel font 5 rows ----------
FONT = {
 'A': ['.###.', '#...#', '#####', '#...#', '#...#'], 'B': ['####.', '#...#', '####.', '#...#', '####.'],
 'C': ['.####', '#....', '#....', '#....', '.####'], 'D': ['####.', '#...#', '#...#', '#...#', '####.'],
 'E': ['#####', '#....', '####.', '#....', '#####'], 'F': ['#####', '#....', '####.', '#....', '#....'],
 'G': ['.####', '#....', '#..##', '#...#', '.####'], 'H': ['#...#', '#...#', '#####', '#...#', '#...#'],
 'I': ['###', '.#.', '.#.', '.#.', '###'], 'J': ['..###', '...#.', '...#.', '#..#.', '.##..'],
 'K': ['#...#', '#..#.', '###..', '#..#.', '#...#'], 'L': ['#....', '#....', '#....', '#....', '#####'],
 'M': ['#...#', '##.##', '#.#.#', '#...#', '#...#'], 'N': ['#...#', '##..#', '#.#.#', '#..##', '#...#'],
 'O': ['.###.', '#...#', '#...#', '#...#', '.###.'], 'P': ['####.', '#...#', '####.', '#....', '#....'],
 'Q': ['.###.', '#...#', '#.#.#', '#..#.', '.##.#'], 'R': ['####.', '#...#', '####.', '#..#.', '#...#'],
 'S': ['.####', '#....', '.###.', '....#', '####.'], 'T': ['#####', '..#..', '..#..', '..#..', '..#..'],
 'U': ['#...#', '#...#', '#...#', '#...#', '.###.'], 'V': ['#...#', '#...#', '#...#', '.#.#.', '..#..'],
 'W': ['#...#', '#...#', '#.#.#', '##.##', '#...#'], 'X': ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
 'Y': ['#...#', '.#.#.', '..#..', '..#..', '..#..'], 'Z': ['#####', '...#.', '..#..', '.#...', '#####'],
 '0': ['.###.', '#..##', '#.#.#', '##..#', '.###.'], '1': ['.#.', '##.', '.#.', '.#.', '###'],
 '4': ['#..#.', '#..#.', '#####', '...#.', '...#.'], '!': ['#', '#', '#', '.', '#'],
 '?': ['###.', '...#', '.##.', '....', '.#..'], '+': ['...', '.#.', '###', '.#.', '...'],
 ' ': ['.', '.', '.', '.', '.'],
}
def text_cells(s):
    cells = []; x = 0
    for ch in s:
        g = FONT[ch]
        for r, line in enumerate(g):
            for c, v in enumerate(line):
                if v == '#': cells.append((x + c, r))
        x += len(g[0]) + 1
    return cells, x - 1

# ---------- character ----------
def head():
    c = [(5, 0, 'L'), (5, 1, 'W')] + [(x, 2, 'W') for x in range(2, 9)] + [(x, 9, 'W') for x in range(2, 9)]
    for y in range(3, 9): c += [(1, y, 'W'), (9, y, 'W')]
    c += [(0, 4, 'W'), (0, 5, 'W'), (10, 4, 'W'), (10, 5, 'W')]
    return c
def body():
    c = [(5, 10, 'W')] + [(x, 11, 'W') for x in range(3, 8)] + [(x, 14, 'W') for x in range(3, 8)]
    c += [(3, 12, 'W'), (7, 12, 'W'), (3, 13, 'W'), (7, 13, 'W'), (5, 12, 'L'), (4, 15, 'W'), (6, 15, 'W')]
    return c
FILL = [(x, y) for x in range(2, 9) for y in range(3, 9)] + [(x, y) for x in range(4, 7) for y in range(12, 14)]
ARMS = {  # left-arm poses; right side is mirrored (col -> 10-col)
 'down': [(2, 12), (1, 13), (1, 14)],
 'up':   [(2, 11), (1, 10), (0, 9)],
 'out':  [(2, 12), (1, 12), (0, 12)],
 'hold': [(2, 12), (1, 12), (0, 11), (0, 10)],
 'thumb': [(2, 12), (1, 12), (0, 12), (-1, 12), (0, 11), (-1, 11), (-1, 10), (-1, 9)],
 'chin': [(2, 12), (1, 11), (1, 10), (2, 10)],
}
def arm(pose, side):
    pts = ARMS[pose]
    return [((x if side == 'L' else 10 - x), y, 'W') for x, y in pts]
# faces: interior coords ix 0..6, iy 0..5 -> (ix+2, iy+3)
def g(rows, col):  # rows: list of strings 7 wide, '#' -> col, other letters -> their colour
    out = []
    for y, line in enumerate(rows):
        for x, v in enumerate(line):
            if v == '#': out.append((x, y, col))
            elif v in COL: out.append((x, y, v))
    return out
EYES = {
 'brand':  g(['......', '....#.', '...#..', '..#...', '......'], 'L'),
 'normal': g(['.......', '.#...#.', '.#...#.'], 'L'),
 'happy':  g(['.......', '.#...#.', '#.#.#.#'], 'L'),
 'closed': g(['.......', '.......', '##...##'], 'W'),
 'squint': g(['.......', '.......', '##...##'], 'L'),
 'heart':  g(['R.R.R.R', 'RRR.RRR', '.R...R.'], 'R'),
 'shock':  g(['.##.##.', '.##.##.'], 'L'),
 'x':      g(['#.#.#.#', '.#...#.', '#.#.#.#'], 'R'),
 'cool':   g(['#######', '###.###', '.#...#.'], 'L'),
 'angry':  g(['#.....#', '.#...#.', '.R...R.'], 'W'),
 'determ': g(['#.....#', '.#...#.', '.L...L.'], 'W'),
 'sad':    g(['.#...#.', '#.....#', '.L...L.'], 'W'),
 'wink':   g(['.......', '.L..LLL', '.L.....'], 'L'),
 'up':     g(['..L...L', '..L...L'], 'L'),
 'side':   g(['.......', '.......', 'L...L..'], 'L'),
}
MOUTH = {  # rows iy 4..5
 'smile': ['#.....#', '.#####.'], 'grin': ['.#####.', '..###..'], 'flat': ['.......', '..###..'],
 'frown': ['..###..', '.#...#.'], 'o': ['...#...', '...#...'], 'smirk': ['.....#.', '..###..'],
 'wavy': ['.#.#.#.', '#.#.#.#'], 'none': ['.......', '.......'],
}
def face(eyes, mouth):
    c = [(x + 2, y + 3, col) for x, y, col in EYES[eyes]]
    for y, line in enumerate(MOUTH[mouth]):
        for x, v in enumerate(line):
            if v == '#': c.append((x + 2, y + 6, 'W'))
    return c

# ---------- props (ascii) ----------
PROPS = {
 'heart': ['RR.RR', 'RRRRR', 'RRRRR', '.RRR.', '..R..'],
 'sheart': ['R.R', 'RRR', '.R.'],
 'sun': ['...G...', '.G...G.', '..GGG..', 'G.GGG.G', '..GGG..', '.G...G.', '...G...'],
 'moon': ['..GGG', '.GG..', 'GG...', 'GG...', '.GG..', '..GGG'],
 'spark': ['.L.', 'LLL', '.L.'], 'gspark': ['.G.', 'GGG', '.G.'], 'wspark': ['.W.', 'WWW', '.W.'],
 'rocket': ['..W..', '.WWW.', '.WLW.', '.WWW.', '.WWW.', 'WWWWW', '.R.R.', '.G.G.'],
 'shield': ['LLLLLLL', 'L.....L', 'L....WL', 'LW..W.L', 'L.WW..L', '.L...L.', '..LLL..'],
 'card': ['WWWWWWWW', 'W.LL...W', 'W.LL.LLW', 'W......W', 'WWWWWWWW'],
 'trophy': ['GGGGGGG', 'G.GGG.G', '.GGGGG.', '..GGG..', '...G...', '..GGG..'],
 'medal': ['R...R', '.R.R.', '..G..', '.GGG.', 'GGLGG', '.GGG.'],
 'calendar': ['.W...W.', 'RRRRRRR', 'W.....W', 'W....LW', 'WL..L.W', 'W.LL..W', 'WWWWWWW'],
 'coffee': ['.W.W..', '..W.W.', 'WWWWW.', 'WGGGWW', 'WGGGW.W', 'WGGGWW', '.WWW..'],
 'coin': ['.GGG.', 'GGWGG', 'GWGGG', 'GGGGG', '.GGG.'],
 'up': ['......L', '.....LL', '...L.LL', '.L.L.LL', 'LLLLLLL'],
 'down': ['R......', 'RR.....', 'RR.R...', 'RR.R.R.', 'RRRRRRR'],
 'diamond': ['.BBB.', 'BBWBB', '.BBB.', '..B..'],
 'magnifier': ['.WWW..', 'W...W.', 'W.L.W.', 'W...W.', '.WWW..', '....W.', '.....W'],
 'lock': ['.WWW.', 'W...W', 'W...W', 'LLLLL', 'LL.LL', 'LLLLL'],
 'wrench': ['W.W', 'WWW', '.W.', '.W.', '.W.', '.W.'],
 'fire': ['..R..', '.RR..', '.RGR.', 'RGGGR', 'RGGGR', '.RRR.'],
 'bar': ['WWWWWWWWW', 'WLLLLL..W', 'WWWWWWWWW'],
 'xsign': ['R...R', '.R.R.', '..R..', '.R.R.', 'R...R'],
 'drop': ['.B..', '.BB.', 'BBBB', 'BBBB', '.BB.'], 'tear': ['B', 'B'],
 'steam': ['.W.W', 'W.W.', '.W.W'],
 'glitch': ['RR..R', '..RR.', 'R..RR'],
}
def no_sign():
    c = []
    for y in range(7):
        for x in range(7):
            d = math.hypot(x - 3, y - 3)
            if (d >= 2.4 and 3.5 >= d) or (x == y and x >= 1 and 5 >= x): c.append((x, y, 'R'))
    return c
def prop(name, x0, y0, s=1.0):
    if name == 'nosign': return [(x0 + x * s, y0 + y * s, c, s) for x, y, c in no_sign()]
    out = []
    for y, line in enumerate(PROPS[name]):
        for x, v in enumerate(line):
            if v in COL: out.append((x0 + x * s, y0 + y * s, v, s))
    return out
def word(s, x0, y0, col, sc=0.6):
    cells, _ = text_cells(s)
    return [(x0 + x * sc, y0 + y * sc, col, sc) for x, y in cells]
def confetti(seed, n=14):
    rnd = random.Random(seed); out = []
    spots = [(-3, 0), (-2, 3), (-4, 6), (13, 1), (12, 4), (14, 7), (-1, -1), (11, -1), (-3, 10), (13, 10), (2, -2), (8, -2), (-4, 2), (14, 3)]
    for i, (x, y) in enumerate(spots[:n]):
        out.append((x + rnd.uniform(-.4, .4), y + rnd.uniform(-.4, .4), 'LGRBW'[i % 5], 0.55))
    return out
def motion(side):
    if side == 'R': return [(12.2, 7.3, 'W', .5), (12.9, 8.2, 'W', .5), (13.2, 9.3, 'W', .5)]
    return [(-2.2, 7.3, 'W', .5), (-2.9, 8.2, 'W', .5), (-3.2, 9.3, 'W', .5)]

# ---------- 40 stickers ----------
# (slug, caption, emoji, eyes, mouth, left arm, right arm, extras)
S = [
 ('zerobots_ai', 'ZEROBOTS AI', '🤖', 'brand', 'none', 'down', 'down', prop('spark', 12, 1) + prop('spark', -3, 3, .7)),
 ('hi', 'HI', '👋', 'happy', 'smile', 'down', 'up', motion('R')),
 ('gm', 'GM', '☀️', 'happy', 'grin', 'up', 'down', prop('sun', 11.5, -1)),
 ('gn', 'GN', '🌙', 'closed', 'flat', 'down', 'down', prop('moon', 12, 0) + word('Z', -2.5, 1.5, 'B', .5) + word('Z', -3.6, -1, 'B', .7)),
 ('ok', 'OK', '👍', 'wink', 'smile', 'down', 'thumb', []),
 ('love', '', '😍', 'heart', 'smile', 'up', 'up', prop('heart', 12, -1, .8) + prop('sheart', -3.5, 0, .8) + prop('sheart', 13, 6, .6)),
 ('lol', 'LOL', '😂', 'happy', 'grin', 'down', 'down', prop('tear', -0.2, 7.5, .6) + prop('tear', 10.6, 7.5, .6) + prop('drop', -2.5, 4.5, .6) + prop('drop', 12.2, 4.5, .6)),
 ('sad', 'SAD', '😢', 'sad', 'frown', 'down', 'down', prop('tear', 3.2, 6.2, .7) + prop('tear', 7.2, 6.2, .7) + prop('drop', 12, 3, .7)),
 ('mad', 'MAD', '😡', 'angry', 'frown', 'out', 'out', prop('steam', -3.5, 0) + prop('steam', 11, 0)),
 ('wow', 'WOW', '😮', 'shock', 'o', 'up', 'up', prop('gspark', 12, 2, .7) + prop('gspark', -3, 2, .7)),
 ('hmm', 'HMM', '🤔', 'up', 'flat', 'down', 'chin', word('?', 12, -1, 'L', 1.0)),
 ('cool', 'COOL', '😎', 'cool', 'smirk', 'down', 'thumb', prop('wspark', 12.5, 0, .7)),
 ('gg', 'GG', '🎉', 'happy', 'grin', 'up', 'up', confetti(1)),
 ('lfg', 'LFG', '🚀', 'determ', 'grin', 'down', 'hold', prop('rocket', 10.5, 1.5)),
 ('wagmi', 'WAGMI', '🙌', 'happy', 'smile', 'up', 'up', prop('gspark', -3.5, 1) + prop('spark', 12, 0) + prop('gspark', 13, 6, .6)),
 ('human', 'HUMAN', '✅', 'normal', 'smile', 'down', 'hold', prop('shield', 10.5, 2.5)),
 ('no_bots', 'NO BOTS', '🚫', 'determ', 'flat', 'down', 'hold', prop('nosign', 10.5, 2.5)),
 ('agent_id', 'AGENT ID', '🪪', 'wink', 'smile', 'down', 'hold', prop('card', 10, 4.5)),
 ('done', 'DONE', '🏆', 'happy', 'grin', 'down', 'hold', prop('trophy', 10.5, 3)),
 ('new_badge', 'NEW BADGE', '🏅', 'happy', 'smile', 'down', 'hold', prop('medal', 11, 3.5)),
 ('check_in', 'CHECK IN', '📅', 'normal', 'smile', 'down', 'hold', prop('calendar', 10.5, 2.5)),
 ('thx', 'THX', '🙏', 'happy', 'smile', 'down', 'hold', prop('heart', 11, 4.5)),
 ('sorry', 'SORRY', '😅', 'sad', 'flat', 'down', 'down', prop('drop', 11.2, 1.5, .8)),
 ('nope', 'NOPE', '🙅', 'closed', 'frown', 'down', 'hold', prop('xsign', 11, 4.5)),
 ('loading', 'LOADING', '⏳', 'side', 'flat', 'down', 'down', prop('bar', 1, -3.4, .7)),
 ('error', 'ERROR', '💥', 'x', 'wavy', 'out', 'down', prop('glitch', 11.5, 2, .8) + prop('glitch', -4, 8, .7)),
 ('afk', 'AFK', '💤', 'closed', 'o', 'down', 'down', word('Z', 11.5, 3, 'B', .5) + word('Z', 12.5, 0, 'B', .7) + word('Z', 14, -3.5, 'B', .9)),
 ('brb', 'BRB', '☕', 'normal', 'smile', 'down', 'hold', prop('coffee', 10.5, 3.5)),
 ('plus_xp', '+XP', '🪙', 'happy', 'grin', 'down', 'hold', prop('coin', 11, 5) + prop('gspark', 13.5, 2.5, .6)),
 ('wen', 'WEN', '🌕', 'up', 'o', 'down', 'down', prop('moon', 12, -2) + prop('wspark', -3, 0, .6)),
 ('pump', 'PUMP', '📈', 'happy', 'grin', 'down', 'hold', prop('up', 10.5, 4.5)),
 ('rekt', 'REKT', '📉', 'x', 'frown', 'down', 'hold', prop('down', 10.5, 4.5)),
 ('hodl', 'HODL', '💎', 'determ', 'flat', 'down', 'hold', prop('diamond', 11, 5.5) + prop('wspark', 14.3, 4, .5)),
 ('sus', 'SUS', '🔍', 'squint', 'smirk', 'down', 'hold', prop('magnifier', 10.5, 2.5)),
 ('safe', 'SAFE', '🔒', 'normal', 'smile', 'down', 'hold', prop('lock', 11, 3.5)),
 ('ship_it', 'SHIP IT', '🛠', 'determ', 'grin', 'down', 'hold', prop('wrench', 11.5, 3.5)),
 ('fire', 'FIRE', '🔥', 'happy', 'grin', 'down', 'hold', prop('fire', 11, 3.5)),
 ('omg', 'OMG', '🤯', 'shock', 'o', 'up', 'up', prop('gspark', 3, -3, .7) + prop('spark', 7, -3.2, .7) + prop('wspark', 5, -4.5, .6) + prop('gspark', -2, -1, .6) + prop('spark', 11, -1, .6)),
 ('bye', 'BYE', '✌️', 'happy', 'smile', 'up', 'down', motion('L')),
 ('wink', '', '😉', 'wink', 'grin', 'down', 'down', prop('spark', 12, 1) + prop('spark', 13.5, 4, .6)),
]
assert len(S) == 40, len(S)

def render(entry):
    slug, cap, emo, eyes, mouth, la, ra, extra = entry
    cells = [(x, y, c, 1.0) for x, y, c in head() + body() + face(eyes, mouth) + arm(la, 'L') + arm(ra, 'R')] + extra
    if ra == 'hold': cells = [(x + 0.6, y, c, s) if x >= 10.4 and 10 > y else (x, y, c, s) for x, y, c, s in cells]
    N = 3200; O = 1000  # canvas, origin offset
    im = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    mask = Image.new('L', (N, N), 0); md = ImageDraw.Draw(mask)
    def px(v): return O + v * P
    for x, y in FILL: md.rectangle([px(x), px(y), px(x + 1), px(y + 1)], fill=255)
    for x, y, c, s in cells:
        sz = P * s * 0.9; r = sz * 0.18
        box = [px(x), px(y), px(x) + sz, px(y) + sz]
        d.rounded_rectangle(box, radius=r, fill=COL[c]); md.rounded_rectangle(box, radius=r, fill=255)
    if cap:  # lime pill with dark pixel text
        tc, tw = text_cells(cap); fp = P * 0.42
        pw = tw * fp + fp * 3.2; ph = 5 * fp + fp * 3.0
        cx = O + 5.45 * P; top = O + 16.9 * P
        box = [cx - pw / 2, top, cx + pw / 2, top + ph]
        d.rounded_rectangle(box, radius=ph * 0.28, fill=L_); md.rounded_rectangle(box, radius=ph * 0.28, fill=255)
        tx = cx - (tw * fp) / 2 + fp * 0.05; ty = top + fp * 1.55
        for x, y in tc:
            q = fp * 0.88; d.rounded_rectangle([tx + x * fp, ty + y * fp, tx + x * fp + q, ty + y * fp + q], radius=q * .18, fill=D_)
    def grow(m, r):
        return m.filter(ImageFilter.GaussianBlur(r)).point(lambda v: 255 if v > 8 else 0)
    plate = grow(mask, P * 0.22)
    small = plate.resize((N // 8, N // 8)).point(lambda v: 255 if v > 0 else 0)
    ImageDraw.floodfill(small, (0, 0), 128)
    holes = small.point(lambda v: 255 if v == 0 else 0).resize((N, N)).filter(ImageFilter.MaxFilter(17))
    plate = Image.composite(Image.new('L', (N, N), 255), plate, holes)
    outline = grow(plate, 10 * SS)
    shadow = outline.filter(ImageFilter.GaussianBlur(6 * SS)).point(lambda v: v * 0.35)
    base = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    base.paste((0, 0, 0, 255), (0, 3 * SS), shadow)
    base.paste((255, 255, 255, 255), (0, 0), outline)
    base.paste((11, 14, 17, 255), (0, 0), plate)
    base.alpha_composite(im)
    bb = base.getbbox(); base = base.crop(bb)
    w, h = base.size; sc = min(496 * SS / w, 496 * SS / h, 1.0)
    base = base.resize((max(1, int(w * sc)), max(1, int(h * sc))), Image.LANCZOS)
    base = base.resize((base.width // SS, base.height // SS), Image.LANCZOS)
    out = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
    out.alpha_composite(base, ((512 - base.width) // 2, (512 - base.height) // 2))
    return out

imgs = []
for i, e in enumerate(S, 1):
    im = render(e); fn = f'{OUT}/png/{i:02d}_{e[0]}.png'; im.save(fn, optimize=True); imgs.append((i, e, im))
# emoji list for @Stickers bot
with open(f'{OUT}/emoji_list.txt', 'w', encoding='utf-8') as f:
    for i, e, _ in imgs: f.write(f'{i:02d}_{e[0]}.png  {e[2]}  {e[1] or "-"}\n')

print('ok', len(imgs))
