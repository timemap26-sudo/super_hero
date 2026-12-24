// 所有角色都用程式即時畫，遊戲、選角畫面、宣傳圖共用同一套。
export const INK = '#1a1235';
const TAU = Math.PI * 2;
const { sin, cos, abs, min, max, PI } = Math;

export const HEROES = [
  { id: 'fire', name: '赤羽', title: '火鳳凰', main: '#f0342c', dark: '#a8142f', light: '#ff8a3c', acc: '#ffd23e', cape: '#ff7a1a', cape2: '#c91f3a', glow: '#ffb02e', bg: '#ffce3a', skin: '#f6c49a',
    moves: [['火焰彈', '打中會爆炸'], ['火羽護身', '火羽繞身，擋子彈'], ['鳳凰降臨', '大鳳凰橫掃全場']] },
  { id: 'bolt', name: '雷狼', title: '閃電俠客', main: '#22327e', dark: '#141c52', light: '#3f5fd0', acc: '#ffe02e', cape: '#ffe02e', cape2: '#f09a12', glow: '#fff27a', bg: '#4f7bff', skin: '#e0a878',
    moves: [['連鎖閃電', '一次電好幾隻'], ['瞬雷衝刺', '連續閃到怪物身上'], ['萬雷轟頂', '滿天落雷']] },
  { id: 'ice', name: '霜月', title: '冰晶少女', main: '#eaf6ff', dark: '#8fc3ea', light: '#ffffff', acc: '#2aa8f2', cape: '#3cbcf5', cape2: '#1a6fcf', glow: '#aef0ff', bg: '#8fe3f7', skin: '#fbd9bd',
    moves: [['冰晶箭', '三發齊射，還會變慢'], ['冰封世界', '所有怪物凍住'], ['冰晶隕星', '巨大冰塊砸下來']] },
  { id: 'rock', name: '磐石', title: '大地巨人', main: '#3f9c4a', dark: '#22633a', light: '#7fd05a', acc: '#e8a24a', cape: '#8a5a36', cape2: '#5e3a28', glow: '#d8ff7a', bg: '#a6d94e', skin: '#b87a50', big: 1,
    moves: [['飛天鐵拳', '打穿怪物再飛回來'], ['重力震波', '把怪物全部震開'], ['巨人模式', '變超大，撞到就贏']] },
  { id: 'star', name: '星塵', title: '銀河魔法師', main: '#7a3ff0', dark: '#4a1fa8', light: '#b07cff', acc: '#ff6ec4', cape: '#2b1a78', cape2: '#150b48', glow: '#ff9be0', bg: '#ff9bd6', skin: '#8a5638',
    moves: [['追蹤星星', '自動追著怪物跑'], ['迷你黑洞', '把怪物吸進去'], ['銀河光炮', '手指哪裡就轟哪裡']] },
];

export function shape(c, fn, fill, lw = 5, stroke = INK) {
  c.beginPath(); fn(c);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = stroke; c.lineJoin = 'round'; c.stroke(); }
}
export const poly = p => c => { p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
export const circ = (x, y, r, r2 = r, a = 0) => c => c.ellipse(x, y, max(.1, r), max(.1, r2), a, 0, TAU);
export const starPath = (x, y, r, r2, n, a = 0) => c => {
  for (let i = 0; i < n * 2; i++) { const q = a + i * PI / n - PI / 2, d = i % 2 ? r2 : r; c[i ? 'lineTo' : 'moveTo'](x + cos(q) * d, y + sin(q) * d); }
  c.closePath();
};
function limb(c, pts, w, col, hi) {
  const go = (lw, s, o = 0) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] + o, p[1] + o)); c.lineWidth = lw; c.strokeStyle = s; c.stroke(); };
  c.lineCap = c.lineJoin = 'round';
  go(w + 9, INK); go(w, col);
  if (hi) go(w * .28, hi, -w * .2);
}
const flame = (x, y, w, h, b = 0) => c => {
  c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 1.1 + b * .3, y - h * .5, x + b, y - h);
  c.quadraticCurveTo(x + w * .5 + b * .4, y - h * .55, x + w, y); c.quadraticCurveTo(x, y + w * .7, x - w, y); c.closePath();
};
export const boltPath = (x, y, s) => poly([[x + 3 * s, y - 14 * s], [x - 9 * s, y + 2 * s], [x - 1 * s, y + 2 * s], [x - 4 * s, y + 14 * s], [x + 9 * s, y - 3 * s], [x + 1 * s, y - 3 * s]]);

export function emblem(c, id, x, y, s, col, lw = 3) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (id === 'fire') { shape(c, flame(0, 9, 9, 24, 3), col, lw); }
  if (id === 'bolt') shape(c, boltPath(0, 0, 1), col, lw);
  if (id === 'ice') {
    c.lineCap = 'round';
    for (const [w, k] of [[4 + lw * 1.6, INK], [4, col]]) { c.beginPath(); for (let i = 0; i < 3; i++) { const a = i * PI / 3 + PI / 2; c.moveTo(cos(a) * 12, sin(a) * 12); c.lineTo(-cos(a) * 12, -sin(a) * 12); } c.lineWidth = w; c.strokeStyle = k; c.stroke(); }
  }
  if (id === 'rock') shape(c, poly([[-13, 10], [-5, -9], [0, -2], [5, -12], [14, 10]]), col, lw);
  if (id === 'star') shape(c, starPath(0, 0, 14, 6.5, 5), col, lw);
  c.restore();
}

function drawCape(c, h, t, wx, wy) {
  const n = 6, L = 98, pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n - .5, f = sin(t * 7 + i * 1.3) * 7;
    pts.push([u * 118 + wx * 62 + f * .5 * abs(wx), -14 + L * wy + abs(wx) * 6 + f + cos(u * PI) * 14]);
  }
  const body = (c2) => {
    c2.moveTo(-26, -24); c2.quadraticCurveTo(-46 + wx * 10, 20, pts[0][0], pts[0][1]);
    for (let i = 1; i <= n; i++) {
      const p = pts[i - 1], q = pts[i], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      if (h.id === 'fire') { c2.lineTo(mx - 4, my + 26); c2.lineTo(q[0], q[1]); }
      else if (h.id === 'ice') { c2.lineTo(mx, my - 16); c2.lineTo(q[0], q[1] + 6); }
      else if (h.id === 'bolt') { c2.lineTo(mx - 5, my + (i % 2 ? 20 : -10)); c2.lineTo(q[0], q[1]); }
      else c2.quadraticCurveTo(mx, my + 12, q[0], q[1]);
    }
    c2.quadraticCurveTo(46 + wx * 10, 20, 26, -24); c2.closePath();
  };
  const g = c.createLinearGradient(0, -20, wx * 40, 90); g.addColorStop(0, h.cape2); g.addColorStop(1, h.cape);
  shape(c, body, g, 5);
  c.save(); c.beginPath(); body(c); c.clip();
  if (h.id === 'star') for (let i = 0; i < 16; i++) { const a = i * 2.4; c.fillStyle = ['#fff', '#ff9be0', '#8fe3f7'][i % 3]; c.beginPath(); c.arc(sin(a * 3) * 52 + wx * 34, 6 + (i * 37 % 78), 1.6 + abs(sin(t * 3 + i)) * 2, 0, TAU); c.fill(); }
  else { c.strokeStyle = 'rgba(26,18,53,.25)'; c.lineWidth = 5; for (const i of [1, 3, 5]) { c.beginPath(); c.moveTo((i / n - .5) * 40, -10); c.quadraticCurveTo((i / n - .5) * 70, 30, pts[i][0], pts[i][1]); c.stroke(); } }
  c.restore();
}

function defaultFace(c, h, rx, ry, mood, t) {
  c.fillStyle = h.skin; c.fillRect(-rx - 2, -ry - 2, rx * 2 + 4, ry * 2 + 4);
  c.fillStyle = 'rgba(255,90,80,.28)'; c.beginPath(); c.ellipse(-rx * .62, ry * .34, 7, 5, 0, 0, TAU); c.ellipse(rx * .62, ry * .34, 7, 5, 0, 0, TAU); c.fill();
  // 眼罩
  shape(c, c2 => { c2.moveTo(-rx - 6, -ry * .5); c2.quadraticCurveTo(0, -ry * .1 - 12, rx + 6, -ry * .5); c2.lineTo(rx + 6, ry * .2); c2.quadraticCurveTo(rx * .4, ry * .52, 0, ry * .06); c2.quadraticCurveTo(-rx * .4, ry * .52, -rx - 6, ry * .2); c2.closePath(); }, h.id === 'ice' ? h.acc : h.dark, 3);
  const blink = (t % 3.7) < .12 ? .12 : 1;
  for (const s of [-1, 1]) {
    if (mood === 'hurt') { c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(s * 7, -7); c.lineTo(s * 17, -1); c.lineTo(s * 7, 5); c.stroke(); continue; }
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(s * 13, -1, 8.5, 9 * blink, 0, 0, TAU); c.fill();
    c.fillStyle = INK; c.beginPath(); c.ellipse(s * 12, 0, 4.4, 5.8 * blink, 0, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(s * 12 + 2, -3, 1.8 * blink, 0, TAU); c.fill();
    if (mood === 'fierce') { c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(s * 4, -7); c.lineTo(s * 22, -14); c.stroke(); }
  }
  if (mood === 'fierce' || mood === 'joy') { shape(c, c2 => { c2.moveTo(-11, ry * .5); c2.quadraticCurveTo(0, ry * .58, 11, ry * .5); c2.quadraticCurveTo(8, ry * .95, 0, ry * .95); c2.quadraticCurveTo(-8, ry * .95, -11, ry * .5); }, '#b3202f', 3); c.fillStyle = '#ff8f8f'; c.beginPath(); c.ellipse(0, ry * .84, 5, 3, 0, 0, TAU); c.fill(); }
  else if (mood === 'hurt') shape(c, circ(0, ry * .66, 6, 5), '#b3202f', 3);
  else { c.strokeStyle = INK; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-8, ry * .55); c.quadraticCurveTo(1, ry * .82, 10, ry * .5); c.stroke(); }
}

function drawHead(c, h, o) {
  const t = o.t, R = 45, rx = 34, ry = 31, fy = 5;
  // 頭盔後方裝飾
  if (h.id === 'fire') for (const [x, w, hh, b, k] of [[-26, 13, 40, -20, h.dark], [26, 13, 40, 20, h.dark], [-13, 14, 56, -9, h.light], [13, 14, 56, 9, h.light], [0, 14, 70, 0, h.acc]]) shape(c, flame(x, -28, w, hh + sin(t * 11 + x) * 4, b + sin(t * 9 + x) * 4), k, 5);
  if (h.id === 'bolt') for (const s of [-1, 1]) { shape(c, poly([[s * 12, -36], [s * 24, -84], [s * 30, -62], [s * 48, -78], [s * 44, -14]]), h.main, 5); shape(c, poly([[s * 24, -42], [s * 28, -62], [s * 33, -52], [s * 40, -60], [s * 38, -28]]), h.acc, 0); }
  if (h.id === 'ice') for (const [x, a, l] of [[-32, -.6, 34], [32, .6, 34], [-17, -.28, 46], [17, .28, 46], [0, 0, 62]]) { c.save(); c.translate(x, -30 + abs(x) * .3); c.rotate(a); shape(c, poly([[-10, 6], [-8, -l * .62], [0, -l], [8, -l * .62], [10, 6]]), '#7fdcff', 5); shape(c, poly([[-3, 4], [-2, -l * .6], [0, -l + 6], [4, -l * .6], [3, 4]]), '#fff', 0); c.restore(); }
  if (h.id === 'rock') for (const s of [-1, 1]) shape(c, c2 => { c2.moveTo(s * 30, -26); c2.quadraticCurveTo(s * 66, -30, s * 60, -70); c2.quadraticCurveTo(s * 82, -22, s * 40, 2); c2.closePath(); }, '#f6e2b8', 5);
  if (h.id === 'star') { shape(c, poly([[-34, -26], [-14, -58], [20, -104 + sin(t * 4) * 3], [24, -62], [36, -26]]), h.main, 5); shape(c, starPath(22, -106 + sin(t * 4) * 3, 15, 7, 5, t), h.acc, 4); shape(c, starPath(2, -52, 7, 3, 5, .3), '#ffe45e', 0); }
  shape(c, circ(0, 0, R), h.main, 5);
  c.save(); c.beginPath(); c.arc(0, 0, R - 2, 0, TAU); c.clip();
  c.fillStyle = h.dark; c.globalAlpha = .55; c.beginPath(); c.arc(12, 14, R, 0, TAU); c.arc(-6, -8, R + 3, 0, TAU, true); c.fill('evenodd');
  c.globalAlpha = .85; c.fillStyle = h.light; c.beginPath(); c.ellipse(-20, -30, 13, 6, -.6, 0, TAU); c.fill(); c.restore();
  // 臉
  const win = circ(0, fy, rx, ry);
  c.save(); c.beginPath(); win(c); c.clip(); c.translate(0, fy);
  if (!(o.face && o.face(c, rx, ry))) defaultFace(c, h, rx, ry, o.mood, t);
  c.restore();
  shape(c, win, null, 9); shape(c, win, null, 4, h.acc);
  if (h.id === 'star') shape(c, c2 => { c2.moveTo(-60, -20); c2.quadraticCurveTo(0, -48, 60, -20); c2.quadraticCurveTo(0, -30, -60, -20); }, h.acc, 5);
  if (h.id === 'rock') shape(c, poly([[-40, -20], [-26, -36], [26, -36], [40, -20], [22, -25], [-22, -25]]), h.acc, 4);
  if (h.id === 'bolt') shape(c, poly([[-13, -40], [0, -20], [13, -40]]), h.acc, 4);
  if (h.id === 'fire') shape(c, poly([[-12, -36], [0, -16], [12, -36], [0, -42]]), h.acc, 4);
}

/* o: x y s t rot vx vy arms[[a1,a2],[a1,a2]](0=畫面左手) face mood legs fists */
export function drawHero(c, h, o) {
  const t = o.t || 0, s = o.s || 1, vx = max(-1, min(1, o.vx || 0)), vy = max(-1, min(1, o.vy || 0));
  const rot = o.rot ?? vx * .32;
  c.save(); c.translate(o.x, o.y); c.scale(s, s); c.rotate(rot);
  const bk = h.big ? 1.25 : 1, W = 27 * bk;
  if (o.noCape !== true) drawCape(c, h, t, o.capeX ?? -vx * 1.1 + sin(t * 2) * .08, o.capeY ?? 1 - vy * .35);
  // 腿
  const lx = -vx * .55, k = sin(t * 3) * .06, legs = o.legs || [[PI / 2 - lx + .12 + k, PI / 2 - lx + .5 + k], [PI / 2 - lx - .35 - k, PI / 2 - lx + .75 - k]];
  legs.forEach(([a, b], i) => {
    const x = (i ? 1 : -1) * 13 * bk, y = 34, kx = x + cos(a) * 27, ky = y + sin(a) * 27, ex = kx + cos(b) * 27, ey = ky + sin(b) * 27;
    limb(c, [[x, y], [kx, ky], [ex, ey]], 19 * bk, h.dark, h.main);
    limb(c, [[kx + cos(b) * 13, ky + sin(b) * 13], [ex, ey]], 22 * bk, h.acc, 'rgba(255,255,255,.65)');
    limb(c, [[ex, ey], [ex + cos(b - 1.1) * 9, ey + sin(b - 1.1) * 9]], 19 * bk, h.acc);
  });
  // 身體
  const torso = c2 => { c2.moveTo(-W - 6, -24); c2.quadraticCurveTo(0, -34, W + 6, -24); c2.quadraticCurveTo(W + 6, 8, 19 * bk, 34); c2.quadraticCurveTo(0, 46, -19 * bk, 34); c2.quadraticCurveTo(-W - 6, 8, -W - 6, -24); c2.closePath(); };
  shape(c, torso, h.main, 5);
  c.save(); c.beginPath(); torso(c); c.clip(); c.fillStyle = h.dark; c.globalAlpha = .5; c.beginPath(); c.ellipse(W + 8, 18, 22, 60, .2, 0, TAU); c.fill(); c.globalAlpha = 1;
  shape(c, c2 => c2.rect(-60, 24, 120, 10), h.acc, 4); c.restore();
  emblem(c, h.id, 0, -1, 1.12, h.acc);
  // 頭
  c.save(); c.translate(0, -62); c.rotate(-rot * .6 + (o.headRot || 0)); drawHead(c, h, { ...o, t }); c.restore();
  // 手
  const def = [[PI * .72, PI * .55], [PI * .28, PI * .45]];
  (o.arms || def).forEach((pr, i) => {
    const [a, b] = (pr || def[i]).map(v => v - rot), x = (i ? 1 : -1) * (W + 2), y = -15, U = 27 * (o.armLen || 1);
    const ex = x + cos(a) * U, ey = y + sin(a) * U, wx = ex + cos(b) * U, wy = ey + sin(b) * U;
    limb(c, [[x, y], [ex, ey], [wx, wy]], 17 * bk, h.main, h.light);
    limb(c, [[ex + cos(b) * 12, ey + sin(b) * 12], [wx, wy]], 20 * bk, h.acc, 'rgba(255,255,255,.65)');
    if (h.big) shape(c, circ(x, y, 17), h.acc, 5);
    const g = o.glow && o.glow[i]; if (g) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, wx, wy, 46, h.glow, .9); c.restore(); }
    if (o.fists !== false) {
      c.save(); c.translate(wx + cos(b) * 8, wy + sin(b) * 8); c.rotate(b); const f = h.big ? 1.45 : 1.08; c.scale(f, f);
      shape(c, c2 => c2.roundRect(-10, -11, 23, 22, 8), h.acc, 4.5); c.lineWidth = 2.5; c.beginPath(); for (const q of [-4, 2]) { c.moveTo(5, q); c.lineTo(12, q); } c.stroke(); c.restore();
    }
  });
  c.restore();
}

const glowCache = {};
export function glow(c, x, y, r, col, a = 1) {
  let g = glowCache[col];
  if (!g) { g = glowCache[col] = document.createElement('canvas'); g.width = g.height = 128; const q = g.getContext('2d'), k = q.createRadialGradient(64, 64, 0, 64, 64, 64); k.addColorStop(0, '#ffffffcc'); k.addColorStop(.16, col + 'aa'); k.addColorStop(.5, col + '44'); k.addColorStop(1, col + '00'); q.fillStyle = k; q.fillRect(0, 0, 128, 128); }
  const p = c.globalAlpha; c.globalAlpha = p * a; c.drawImage(g, x - r, y - r, r * 2, r * 2); c.globalAlpha = p;
}

/* ---------- 怪物 ---------- */
function eye(c, x, y, r, lx, ly, iris = INK, lid = 0) {
  shape(c, circ(x, y, r), '#fff', 4);
  c.fillStyle = iris; c.beginPath(); c.arc(x + lx * r * .35, y + ly * r * .35, r * .55, 0, TAU); c.fill();
  c.fillStyle = '#120a28'; c.beginPath(); c.arc(x + lx * r * .42, y + ly * r * .42, r * .3, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x + lx * r * .3 - r * .16, y + ly * r * .3 - r * .2, r * .14, 0, TAU); c.fill();
  if (lid) { c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - r * 1.1, y - r * (lid > 0 ? 1.15 : .55)); c.lineTo(x + r * 1.1, y - r * (lid > 0 ? .55 : 1.15)); c.stroke(); }
}
function mouth(c, x, y, w, hh, teeth = 3) {
  const m = c2 => { c2.moveTo(x - w, y); c2.quadraticCurveTo(x, y + hh * .35, x + w, y); c2.quadraticCurveTo(x + w * .6, y + hh * 1.3, x, y + hh * 1.3); c2.quadraticCurveTo(x - w * .6, y + hh * 1.3, x - w, y); };
  shape(c, m, '#5a0f33', 4); c.save(); c.beginPath(); m(c); c.clip(); c.fillStyle = '#fff';
  for (let i = 0; i < teeth; i++) { const a = x - w + (i + .15) * w * 2 / teeth, b = a + w * 1.4 / teeth; c.beginPath(); c.moveTo(a, y - 4); c.lineTo(b, y - 4); c.lineTo((a + b) / 2, y + hh * .75); c.fill(); }
  c.restore(); shape(c, m, null, 4);
}
export const PAL = [['#5fd44a', '#2f9a3e', '#c4ff7a'], ['#ff7a2e', '#c8371c', '#ffd85e'], ['#39d6c8', '#1a8f9c', '#b6fff0']];
export function drawMonster(c, type, o) {
  const t = o.t, d = o.dir || -1, p = PAL[o.pal || 0];
  c.save(); c.translate(o.x, o.y); c.scale(o.s || 1, o.s || 1);
  if (type === 'blob') {
    const q = sin(t * 5) * .08; c.scale(1 + q, 1 - q);
    shape(c, c2 => { c2.moveTo(-38, 14); c2.bezierCurveTo(-44, -46, 44, -46, 38, 14); for (let i = 0; i < 4; i++) { const x = 38 - i * 19; c2.quadraticCurveTo(x - 3, 38 + sin(t * 6 + i) * 9, x - 19, 16); } c2.closePath(); }, p[0], 5);
    c.fillStyle = p[2]; c.beginPath(); c.ellipse(-16, -20, 9, 5, -.6, 0, TAU); c.fill();
    shape(c, c2 => { c2.moveTo(-3, -30); c2.quadraticCurveTo(-2, -46, 8, -48); }, null, 5); shape(c, circ(10, -49, 6), '#ff5a8a', 4);
    eye(c, d * 4, -8, 15, d, .1, '#e0342c'); mouth(c, d * 4, 11, 14, 10, 3);
  }
  if (type === 'bat') {
    const f = sin(t * 13) * .75;
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.translate(12, -4); c.rotate(-f * .8); shape(c, c2 => { c2.moveTo(0, -8); c2.quadraticCurveTo(28, -44, 62, -24); c2.quadraticCurveTo(50, -10, 54, 8); c2.quadraticCurveTo(40, -2, 34, 14); c2.quadraticCurveTo(22, 2, 6, 14); c2.closePath(); }, '#c23ad0', 5); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(6, -2); c.lineTo(48, -18); c.moveTo(10, 2); c.lineTo(34, 8); c.stroke(); c.restore(); }
    for (const s of [-1, 1]) shape(c, poly([[s * 6, -18], [s * 20, -42], [s * 24, -10]]), '#6a1f9c', 5);
    shape(c, circ(0, 0, 25), '#8a2fc4', 5); eye(c, -10, -5, 9, d, 0, '#ffb800', 1); eye(c, 10, -5, 9, d, 0, '#ffb800', -1); mouth(c, 0, 8, 12, 8, 2);
  }
  if (type === 'octo') {
    for (let i = 0; i < 5; i++) { const x = -24 + i * 12, w = sin(t * 5 + i) * 9; limb(c, [[x, 14], [x + w * .5, 30], [x + w, 46]], 8, '#ff5a7a'); }
    shape(c, c2 => { c2.moveTo(-34, 16); c2.bezierCurveTo(-42, -56, 42, -56, 34, 16); c2.quadraticCurveTo(0, 28, -34, 16); }, '#ff5a7a', 5);
    shape(c, c2 => { c2.ellipse(0, -30, 27, 14, 0, PI, TAU); c2.closePath(); }, '#8f9bb8', 5); shape(c, circ(0, -46, 6), sin(t * 8) > 0 ? '#ffe02e' : '#ff8a1a', 4);
    eye(c, -13, -6, 11, d, 0, '#22327e', 1); eye(c, 13, -6, 11, d, 0, '#22327e', -1);
    shape(c, c2 => c2.roundRect(d > 0 ? 10 : -40, 8, 30, 15, 6), '#8f9bb8', 5); shape(c, circ(d * 38, 15.5, 8), o.charge ? '#ffe02e' : '#39456e', 4);
  }
  if (type === 'rock') {
    c.save(); c.rotate(sin(t * 1.5) * .2); const P = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = 42 + (i * 7 % 5) * 3 - 5; P.push([cos(a) * r, sin(a) * r]); }
    shape(c, poly(P), '#8d7a9c', 5); shape(c, poly([[-26, -26], [-6, -38], [12, -32], [-12, -20]]), '#bfaecb', 0);
    c.strokeStyle = '#ff8a2e'; c.lineWidth = 5; c.beginPath(); c.moveTo(-36, 6); c.lineTo(-24, 14); c.lineTo(-28, 26); c.moveTo(26, 28); c.lineTo(20, 20); c.lineTo(32, 10); c.stroke(); c.restore();
    eye(c, -14, -6, 11, d, 0, '#ff5a1a', 1); eye(c, 14, -6, 11, d, 0, '#ff5a1a', -1); mouth(c, 0, 12, 16, 10, 4);
  }
  if (type === 'shark') {
    c.scale(-d, 1); if (o.charge) c.translate(sin(t * 60) * 3, 0);
    const fl = 26 + sin(t * 40) * 8 + (o.dash ? 34 : 0);
    shape(c, poly([[44, -34], [44 + fl, -26], [44, -16]]), '#ffb02e', 4); shape(c, poly([[44, -30], [44 + fl * .5, -26], [44, -20]]), '#fff3a0', 0);
    shape(c, c2 => c2.roundRect(-14, -38, 58, 24, 9), '#e8edf8', 5); shape(c, c2 => { c2.moveTo(-12, -38); c2.quadraticCurveTo(-38, -26, -12, -14); c2.closePath(); }, '#f0342c', 5);
    const tl = sin(t * 9) * 6; shape(c, poly([[42, 2], [70, -20 + tl], [62, 2], [72, 22 + tl], [40, 10]]), '#2f7fd0', 5);
    shape(c, c2 => { c2.moveTo(-54, 2); c2.bezierCurveTo(-34, -32, 24, -28, 52, 4); c2.bezierCurveTo(24, 34, -30, 34, -54, 2); }, '#3f9cf0', 5);
    shape(c, c2 => { c2.moveTo(-46, 10); c2.quadraticCurveTo(0, 6, 34, 14); c2.bezierCurveTo(10, 32, -26, 32, -46, 10); }, '#eaf6ff', 0);
    shape(c, poly([[4, 16], [20, 40], [24, 12]]), '#2f7fd0', 5); mouth(c, -28, 7, 15, 10, 4); eye(c, -22, -7, 9, -1, 0, '#e0342c', 1);
  }
  c.restore();
}

export const BOSSES = [{ name: '章魚王', r: 120 }, { name: '熔岩巨魔', r: 125 }, { name: '外星眼魔王', r: 125 }];
export function drawBoss(c, k, o) {
  const t = o.t, lx = o.lx ?? -1, ly = o.ly ?? 0, a = o.angry;
  c.save(); c.translate(o.x, o.y); c.scale(o.s || 1, o.s || 1);
  if (k === 0) {
    for (let i = 0; i < 8; i++) {
      const s = i < 4 ? -1 : 1, j = i % 4, bx = s * (26 + j * 20), w = sin(t * 3 + i * .9) * 20, pts = [[bx * .8, 50], [bx * 1.25, 92 - j * 8], [bx * 1.5 + s * 18, 118 - j * 20 + w], [bx * 1.6 + s * (34 + w * .5), 92 - j * 26 + w]];
      limb(c, pts, 23, '#8a3ff0'); c.fillStyle = '#ffb3e6'; for (const p of pts.slice(1)) { c.beginPath(); c.arc(p[0], p[1], 6, 0, TAU); c.fill(); }
    }
    shape(c, c2 => { c2.moveTo(-92, 40); c2.bezierCurveTo(-130, -140, 130, -140, 92, 40); c2.quadraticCurveTo(0, 92, -92, 40); }, '#9d4bff', 6);
    c.fillStyle = '#7a2be0'; c.beginPath(); c.ellipse(62, 8, 24, 58, .25, 0, TAU); c.fill(); c.fillStyle = '#cfa0ff'; c.beginPath(); c.ellipse(-54, -52, 24, 11, -.8, 0, TAU); c.fill();
    c.fillStyle = '#7a2be0'; for (const p of [[24, -66, 9], [44, -48, 6], [8, -78, 5]]) { c.beginPath(); c.arc(...p, 0, TAU); c.fill(); }
    shape(c, poly([[-50, -84], [-60, -142], [-28, -114], [0, -156], [28, -114], [60, -142], [50, -84], [0, -96]]), '#ffd23e', 6); shape(c, circ(0, -114, 9), '#f0342c', 4); shape(c, circ(-34, -106, 6), '#3cbcf5', 3); shape(c, circ(34, -106, 6), '#3cbcf5', 3);
    eye(c, -36, -16, 29, lx, ly, a ? '#ff2a1a' : '#ffb800', 1); eye(c, 36, -16, 29, lx, ly, a ? '#ff2a1a' : '#ffb800', -1); mouth(c, 0, 22, 44, 26, 6);
  }
  if (k === 1) {
    for (const s of [-1, 1]) { c.save(); c.translate(s * 142, 40 + sin(t * 2.4 + s) * 20); c.scale(s, 1); shape(c, poly([[-32, -20], [-10, -38], [24, -32], [38, -4], [26, 28], [-14, 34], [-36, 12]]), '#5b3a55', 6); c.strokeStyle = '#ff8a2e'; c.lineWidth = 6; c.beginPath(); c.moveTo(-18, -14); c.lineTo(0, 0); c.lineTo(-8, 20); c.moveTo(0, 0); c.lineTo(22, -8); c.stroke(); c.restore(); }
    for (const s of [-1, 1]) shape(c, c2 => { c2.moveTo(s * 54, -72); c2.quadraticCurveTo(s * 126, -84, s * 112, -152); c2.quadraticCurveTo(s * 160, -80, s * 92, -32); c2.closePath(); }, '#ffd8a0', 6);
    for (let i = -2; i <= 2; i++) shape(c, flame(i * 22, -76, 17, 54 + sin(t * 9 + i) * 10 - abs(i) * 8, i * 6), i % 2 ? '#ffd23e' : '#ff7a1a', 5);
    shape(c, poly([[-94, -46], [-62, -86], [0, -94], [62, -86], [94, -46], [102, 22], [70, 80], [0, 98], [-70, 80], [-102, 22]]), '#6d4464', 6); shape(c, poly([[-80, -44], [-54, -74], [0, -82], [-20, -58]]), '#9a6a8c', 0); shape(c, poly([[94, -40], [98, 20], [68, 74], [20, 90], [62, 40]]), '#4c2c48', 0);
    c.strokeStyle = '#ff5a1a'; c.lineWidth = 10; const cr = () => { c.beginPath(); c.moveTo(-88, 6); c.lineTo(-62, 20); c.lineTo(-68, 48); c.moveTo(20, -90); c.lineTo(8, -66); c.lineTo(22, -50); c.moveTo(92, 6); c.lineTo(72, 26); c.lineTo(78, 46); c.stroke(); }; cr(); c.strokeStyle = '#ffe45e'; c.lineWidth = 4; cr();
    for (const s of [-1, 1]) { shape(c, poly([[s * 12, -10], [s * 66, -38], [s * 62, 6], [s * 24, 12]]), a ? '#fff3a0' : '#ffd23e', 6); c.fillStyle = '#c8201c'; c.beginPath(); c.arc(s * 40 + lx * 9, -8 + ly * 6, 10, 0, TAU); c.fill(); }
    mouth(c, 0, 32, 54, 34, 5);
  }
  if (k === 2) {
    for (let i = 0; i < 6; i++) { const an = PI * .5 + (i - 2.5) * .42, w = sin(t * 3 + i) * 16; limb(c, [[cos(an) * 80, sin(an) * 80], [cos(an) * 118 + w * .4, sin(an) * 118], [cos(an) * 148 + w, sin(an) * 146]], 17, '#1fae9c'); shape(c, circ(cos(an) * 150 + w, sin(an) * 150, 12), '#ff6ec4', 4); }
    const ring = (f, to) => { c.save(); c.rotate(-.22); for (const [w, k2] of [[26, INK], [15, '#ffd23e'], [4, '#fff3a0']]) { c.beginPath(); c.ellipse(0, 8, 158, 40, 0, f, to); c.lineWidth = w; c.strokeStyle = k2; c.lineCap = 'butt'; c.stroke(); } c.restore(); };
    ring(PI, TAU);
    for (const [x, r2] of [[-46, -.5], [0, 0], [46, .5]]) { c.save(); c.rotate(r2); limb(c, [[0, -88], [sin(t * 3 + x) * 6, -126]], 9, '#1fae9c'); eye(c, sin(t * 3 + x) * 6, -136, 17, lx, ly, '#8a3ff0'); c.restore(); }
    shape(c, circ(0, 0, 100), '#2fd4bc', 6); c.save(); c.beginPath(); c.arc(0, 0, 97, 0, TAU); c.clip(); c.fillStyle = '#1a9c9c'; c.beginPath(); c.arc(0, 0, 100, 0, TAU); c.arc(-18, -20, 104, 0, TAU, true); c.fill('evenodd'); c.fillStyle = '#b6fff0'; c.beginPath(); c.ellipse(-56, -58, 20, 10, -.8, 0, TAU); c.fill(); c.restore();
    eye(c, 0, -14, 56, lx, ly, a ? '#ff2a4a' : '#ff3d9a'); shape(c, c2 => { c2.moveTo(-66, -52); c2.quadraticCurveTo(0, -30 + (a ? 12 : 0), 66, -52); c2.quadraticCurveTo(0, -112, -66, -52); }, '#1fae9c', 6);
    ring(0, PI); mouth(c, 0, 56, 34, 18, 5);
  }
  c.restore();
}

/* ---------- 特效 ---------- */
export function drawPhoenix(c, x, y, s, t, dir = 1) {
  c.save(); c.translate(x, y); c.scale(s * dir, s); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, 260, '#ff7a1a', .7); c.restore();
  const f = sin(t * 9) * .35;
  for (let i = -2; i <= 2; i++) shape(c, c2 => { c2.moveTo(-40, i * 6); c2.quadraticCurveTo(-130, i * 34 + sin(t * 8 + i) * 16, -220, i * 30 + sin(t * 7 + i) * 26); c2.quadraticCurveTo(-120, i * 20 + 24, -30, i * 6 + 12); }, i % 2 ? '#ffd23e' : '#ff5a1a', 5);
  for (const w of [-1, 1]) { c.save(); c.scale(1.15, .92); c.rotate(w * (.42 + f)); shape(c, c2 => { c2.moveTo(30, 0); c2.quadraticCurveTo(30, w * 110, -40, w * 196); for (let i = 0; i < 4; i++) { const y0 = w * (196 - i * 44); c2.lineTo(-34 - i * 6, y0 - w * 30); c2.lineTo(-84 + i * 6, y0 - w * 34); } c2.lineTo(-40, 0); c2.closePath(); }, w < 0 ? '#ff7a1a' : '#f0342c', 6); shape(c, c2 => { c2.moveTo(20, w * 12); c2.quadraticCurveTo(14, w * 80, -24, w * 140); c2.quadraticCurveTo(-24, w * 70, -20, w * 12); }, '#ffd23e', 0); c.restore(); }
  shape(c, c2 => { c2.moveTo(-70, 0); c2.quadraticCurveTo(0, -62, 74, -24); c2.quadraticCurveTo(96, 0, 74, 16); c2.quadraticCurveTo(0, 60, -70, 0); }, '#ff8a1e', 6);
  shape(c, poly([[88, -14], [126, 2], [86, 12]]), '#ffe45e', 5); for (const [a, l] of [[2.6, 46], [2.3, 52], [2.0, 44]]) shape(c, poly([[62, -22], [70 + cos(a) * l, -26 - sin(a) * l], [76, -20]]), '#ffd23e', 4); eye(c, 70, -6, 9, 1, 0, INK, -1);
  c.restore();
}
export function drawCrystal(c, x, y, s, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  shape(c, poly([[0, -46], [22, -18], [18, 26], [0, 48], [-18, 26], [-22, -18]]), '#6fd4ff', 5); shape(c, poly([[0, -40], [-16, -16], [-12, 22], [-3, 0]]), '#e6fbff', 0); shape(c, poly([[4, -30], [16, -14], [13, 20], [6, 2]]), '#2a9df0', 0); c.restore();
}
export function drawFist(c, x, y, s, a) {
  c.save(); c.translate(x, y); c.rotate(a); if (abs(a) > PI / 2) c.scale(1, -1); c.scale(s, s);
  shape(c, c2 => c2.roundRect(-34, -17, 26, 34, 6), '#5e3a28', 5); shape(c, c2 => c2.roundRect(-14, -24, 44, 48, 14), '#e8a24a', 5); shape(c, c2 => c2.roundRect(-8, 6, 28, 15, 7), '#f6c06a', 4);
  c.lineWidth = 4; c.strokeStyle = INK; c.beginPath(); for (const q of [-12, -1]) { c.moveTo(14, q); c.lineTo(29, q); } c.stroke(); c.restore();
}
export function boom(c, x, y, r, col, col2, txt, a = 0, size = r * .8) {
  shape(c, starPath(x, y, r * 1.35, r * .86, 11, a), col2, max(3, r * .08)); shape(c, starPath(x, y, r * 1.02, r * .66, 11, a + .15), col, 0);
  if (txt) word(c, txt, x, y, size, '#fff', a);
}
export function word(c, txt, x, y, size, fill = '#fff', a = 0, lw = .2) {
  c.save(); c.translate(x, y); c.rotate(a); c.font = size < 40 ? `900 ${size}px GoRound,"PingFang TC",sans-serif` : `${size}px Dela,"PingFang TC",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.strokeStyle = INK; c.lineWidth = size * lw; c.strokeText(txt, 0, 0); c.fillStyle = fill; c.fillText(txt, 0, 0); c.restore();
}

/* ---------- 場景 ---------- */
function rng(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function layer(w, hh, fn) { const k = document.createElement('canvas'); k.width = w; k.height = hh; fn(k.getContext('2d'), w, hh, rng(w + hh + 7)); return k; }
const cloud = (c, x, y, s, col) => { c.fillStyle = col; c.beginPath(); for (const [a, b, r] of [[-46, 6, 24], [-16, -12, 34], [24, -6, 30], [54, 8, 20]]) { c.moveTo(x + a * s + r * s, y + b * s); c.arc(x + a * s, y + b * s, r * s, 0, TAU); } c.rect(x - 62 * s, y + 6 * s, 128 * s, 22 * s); c.fill(); };
export function makeScene(k, H = 960) {
  const L = [], W = 1400;
  if (k === 0) {
    L.push([.08, layer(W, 420, (c, w, h, r) => { for (let i = 0; i < 6; i++) cloud(c, 120 + i * 230, 90 + r() * 250, .8 + r() * .8, 'rgba(255,255,255,.85)'); }), 'top']);
    const city = (col, win, lo, hi, step) => (c, w, h, r) => { for (let x = 0; x < w; x += step) { const bw = step - 4 + r() * 3, bh = lo + r() * (hi - lo); c.fillStyle = col; c.fillRect(x, h - bh, bw, bh); const q = r(); if (q < .3) { c.beginPath(); c.moveTo(x, h - bh); c.lineTo(x + bw / 2, h - bh - 40); c.lineTo(x + bw, h - bh); c.fill(); } else if (q < .55) c.fillRect(x + bw / 2 - 3, h - bh - 46, 6, 46); c.fillStyle = win; for (let y = h - bh + 16; y < h; y += 26) for (let i = 12; i < bw - 16; i += 24) if (r() < .72) c.fillRect(x + i, y, 11, 14); } };
    L.push([.2, layer(W, 420, city('#8ec9e8', '#bfe6f5', 120, 330, 70)), 'bot']); L.push([.45, layer(W, 320, city('#4a86c8', '#ffe99a', 70, 230, 100)), 'bot']); L.push([.9, layer(W, 170, city('#2b4a92', '#ffd23e', 40, 130, 140)), 'bot']);
    return { sky: ['#2fb4f0', '#8fe0f5', '#fff2c4'], sun: ['#fff6b8', .76, .3, 90], ray: 'rgba(255,255,255,.16)', L };
  }
  if (k === 1) {
    const mt = (col, lava, lo, hi, n) => (c, w, h, r) => { const st = w / n; for (let i = 0; i < n; i++) { const x = i * st + st / 2, mh = lo + r() * (hi - lo), g = st * .52; c.fillStyle = col; c.beginPath(); c.moveTo(x - g, h); c.lineTo(x - 26, h - mh); c.lineTo(x - 8, h - mh + 10); c.lineTo(x + 8, h - mh + 6); c.lineTo(x + 26, h - mh); c.lineTo(x + g, h); c.fill(); if (lava) { c.strokeStyle = lava; c.lineWidth = 9; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, h - mh + 6); c.lineTo(x - 12, h - mh * .72); c.lineTo(x + 10, h - mh * .5); c.lineTo(x - 6, h); c.stroke(); } } };
    L.push([.06, layer(W, 420, (c, w, h, r) => { for (let i = 0; i < 6; i++) cloud(c, 120 + i * 230, 70 + r() * 260, .8 + r(), 'rgba(90,20,80,.4)'); }), 'top']);
    L.push([.18, layer(W, 420, mt('#a83a68', 0, 200, 360, 5)), 'bot']); L.push([.42, layer(W, 330, mt('#6d1f58', '#ff8a2e', 130, 280, 5)), 'bot']); L.push([.9, layer(W, 150, mt('#35103f', '#ff5a1a', 50, 120, 8)), 'bot']);
    return { sky: ['#4a1466', '#d83a62', '#ffb04a'], sun: ['#ffe08a', .3, .42, 120], ray: 'rgba(255,220,120,.12)', L };
  }
  L.push([.03, layer(W, H, (c, w, h, r) => { for (let i = 0; i < 230; i++) { c.fillStyle = ['#fff', '#ffd6f0', '#aef0ff'][i % 3]; c.globalAlpha = .3 + r() * .7; c.beginPath(); c.arc(r() * w, r() * h, .8 + r() * 2.2, 0, TAU); c.fill(); } }), 'top']);
  L.push([.12, layer(W, H, (c, w) => { const pl = (x, y, r, a, b, ring) => { c.fillStyle = a; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.save(); c.clip(); c.fillStyle = b; c.beginPath(); c.arc(x + r * .3, y + r * .3, r * 1.05, 0, TAU); c.arc(x - r * .15, y - r * .15, r, 0, TAU, true); c.fill('evenodd'); for (let i = -2; i < 3; i++) { c.globalAlpha = .25; c.fillRect(x - r, y + i * r * .36, r * 2, r * .12); } c.restore(); if (ring) { c.strokeStyle = ring; c.lineWidth = r * .16; c.beginPath(); c.ellipse(x, y, r * 1.7, r * .42, -.3, -.35, PI + .35); c.stroke(); } }; pl(330, 210, 88, '#ff9a5a', '#d84a7a', '#ffe0a0'); pl(960, 560, 130, '#5a7bff', '#3a3ac0'); pl(1230, 150, 44, '#8ff0c8', '#2fa8a0'); }), 'top']);
  L.push([.8, layer(W, 150, (c, w, h, r) => { c.fillStyle = '#2b1f6a'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, 80); for (let x = 0; x <= w; x += 40) c.lineTo(x, x === 0 || x >= w - 40 ? 80 : 50 + r() * 50); c.lineTo(w, h); c.fill(); c.fillStyle = '#1d1350'; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse(60 + i * 96, 118 + r() * 20, 26, 8, 0, 0, TAU); c.fill(); } }), 'bot']);
  return { sky: ['#0d0a35', '#2a1670', '#7a2a9c'], ray: null, L };
}
export function drawScene(c, sc, W, H, sx, t, py = 0) {
  if (sc.H !== H) { sc.g = c.createLinearGradient(0, 0, 0, H); sc.sky.forEach((k, i) => sc.g.addColorStop(i / 2, k)); sc.H = H; }
  c.fillStyle = sc.g; c.fillRect(0, 0, W, H);
  if (sc.sun) {
    const [col, ux, uy, r] = sc.sun, x = W * ux, y = H * uy;
    c.fillStyle = sc.ray; const R = W + H; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * .02; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a) * R, y + sin(a) * R); c.lineTo(x + cos(a + .22) * R, y + sin(a + .22) * R); c.fill(); }
    c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  for (const [sp, im, at] of sc.L) { const o = -((sx * sp) % im.width + im.width) % im.width, y = (at === 'bot' ? H - im.height + 8 : 0) - py * sp * 14; for (let x = o; x < W; x += im.width - 1) c.drawImage(im, x, y); }
}
