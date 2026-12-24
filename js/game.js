import * as A from './art.js';
import { sfx, music } from './audio.js';
const { sin, cos, abs, min, max, PI, hypot, atan2, random } = Math, TAU = PI * 2;
const rnd = (a, b) => a + random() * (b - a), clamp = (v, a, b) => max(a, min(b, v));
const adiff = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const SPEC = { blob: { hp: 3, r: 38, sc: 100, v: 105 }, bat: { hp: 2, r: 34, sc: 120, v: 185 }, octo: { hp: 5, r: 40, sc: 200, v: 90 }, rock: { hp: 8, r: 44, sc: 180, v: 85 }, shark: { hp: 5, r: 40, sc: 220, v: 130 } };
export const STAGES = [
  { name: '天空城', waves: [['blob', 'blob', 'bat', 'blob', 'bat'], ['bat', 'blob', 'octo', 'bat', 'blob', 'octo', 'bat'], ['octo', 'bat', 'blob', 'bat', 'octo', 'blob', 'blob', 'bat']], hp: 170 },
  { name: '熔岩群島', waves: [['blob', 'rock', 'bat', 'rock', 'octo', 'bat', 'blob'], ['shark', 'bat', 'rock', 'shark', 'octo', 'bat', 'rock', 'shark'], ['rock', 'octo', 'shark', 'bat', 'bat', 'shark', 'octo', 'rock', 'bat']], hp: 250 },
  { name: '星際戰場', waves: [['shark', 'octo', 'bat', 'rock', 'bat', 'shark', 'octo', 'bat'], ['rock', 'shark', 'octo', 'bat', 'shark', 'rock', 'octo', 'bat', 'shark', 'octo']], hp: 340 },
];
const RATE = { fire: .34, bolt: .3, ice: .36, rock: .6, star: .22 };
export const TAGS = ['#ffd23e', '#5fe3ff'];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Game {
  // heroes、faces 各一格代表一位玩家
  constructor(heroes, faces, hooks) {
    heroes = [].concat(heroes); faces = [].concat(faces); this.hooks = hooks; this.W = 960; this.H = 720; this.t = 0; this.sx = 0;
    this.ps = heroes.map((h, i) => ({ h, i, face: faces[i], cds: {}, swapT: 0, ultT: 0, energy: 0, shield: 0, aimNow: null, down: 0, away: false, x: 260, y: heroes.length > 1 ? 260 + i * 200 : 360, vx: 0, vy: 0, hp: 6, inv: 0, giant: 0, scale: 1, cd: [0, 0], arms: [[1.9, 1.7], [1.2, 1.4]] })); this.p = this.ps[0]; this.duo = heroes.length > 1;
    Object.assign(this, { mons: [], shots: [], bad: [], fx: [], parts: [], words: [], items: [], acts: [], score: 0, kills: 0, combo: 0, comboT: 0, best: 0, stage: -1, queue: [], boss: null, freeze: 0, shake: 0, over: false, cut: null, snap: null, elapsed: 0 });
    this.nextStage();
  }
  // 每位英雄的技能各自冷卻，換人就能馬上放另一招
  // this.p 是「正在處理的玩家」，下面這些都跟著它走
  get h() { return this.p.h; }
  set h(v) { this.p.h = v; }
  get cds() { return this.p.cds; }
  set cds(v) { this.p.cds = v; }
  get swapT() { return this.p.swapT; }
  set swapT(v) { this.p.swapT = v; }
  get ultT() { return this.p.ultT; }
  set ultT(v) { this.p.ultT = v; }
  get energy() { return this.p.energy; }
  set energy(v) { this.p.energy = v; }
  get shield() { return this.p.shield; }
  set shield(v) { this.p.shield = v; }
  get aimNow() { return this.p.aimNow; }
  set aimNow(v) { this.p.aimNow = v; }
  act(a) { a.p = this.p; this.acts.push(a); }
  as(p, f) { const o = this.p; this.p = p; const r = f(); this.p = o; return r; }
  // 可以被攻擊的玩家裡最近的一位
  foe(x, y) { const L = this.ps.filter(p => !p.down && !p.away), q = L.length ? L : this.ps; return q.reduce((a, b) => hypot(b.x - x, b.y - y) < hypot(a.x - x, a.y - y) ? b : a); }
  get skill() { return this.cds[this.h.id] || 0; }
  set skill(v) { this.cds[this.h.id] = v; }
  swap(h) {
    if (h === this.h || this.swapT > 0 || this.over || this.cut || this.p.down) return false;
    const p = this.p; this.h = h; this.swapT = 1.4; p.inv = max(p.inv, 1); p.cd = [0, 0]; p.spin = .45; sfx('ready');
    this.explode(p.x, p.y, 95 * p.scale, '#fff', h.acc); this.ring(p.x, p.y, 230, h.acc, .5); this.spark(p.x, p.y, 16, h.glow); this.words = this.words.filter(w => !w.big); this.words.push({ x: p.x, y: p.y - 185, s: `變身！${h.name}`, t: -.4, big: 1 }); this.hooks.swap?.(h, p.i); return true;
  }
  resize(W, H) { if (W === this.W && H === this.H) return; for (const p of this.ps) { p.x *= W / this.W; p.y *= H / this.H; } this.W = W; this.H = H; }
  nextStage() { this.stage++; this.scene = A.makeScene(this.stage); this.wave = -1; this.gap = 2.4; this.banner(`第 ${this.stage + 1} 關`, STAGES[this.stage].name); }
  banner(a, b, d = 2.2) { this.ban = { a, b, t: 0, d }; }

  /* ---- 主迴圈。c: {x:-1..1|null, y, arms, aim, cross, up, tx, ty, auto} ---- */
  update(dt, cs) {
    cs = [].concat(cs);
    this.t += dt;
    if (this.ban && (this.ban.t += dt) > this.ban.d) this.ban = null;
    if (this.cut) { this.cut.t += dt; if (this.cut.t > 1.05) { const { go, p } = this.cut; this.cut = null; this.p = p; go(); } return; }
    if (this.over) { this.tickFx(dt); return; }
    this.elapsed += dt; this.sx += dt * (this.boss ? 60 : 150);
    this.freeze = max(0, this.freeze - dt); this.comboT -= dt; if (this.comboT < 0) this.combo = 0;
    for (const p of this.ps) { this.p = p; if (p.down) this.tickDown(p, dt); else if (cs[p.i]) this.tickPlayer(p, dt, cs[p.i]); }
    this.tickWorld(dt);
  }
  // 倒下的玩家躲在泡泡裡，隊友靠近就能救，等久一點也會自己醒來
  tickDown(p, dt) {
    p.down -= dt; p.glow = [0, 0]; p.scale += (1 - p.scale) * min(1, dt * 6); p.y = clamp(p.y + sin(this.t * 2) * 20 * dt, 110, this.H - 130);
    const near = this.ps.some(q => q !== p && !q.down && !q.away && hypot(q.x - p.x, q.y - p.y) < 135); if (near) p.save = (p.save || 0) + dt; else p.save = max(0, (p.save || 0) - dt);
    if (p.down <= 0 || p.save > .8) { p.down = 0; p.save = 0; p.hp = near ? 4 : 2; p.inv = 2.5; sfx('ready'); this.explode(p.x, p.y, 80, '#fff', p.h.acc); this.words.push({ x: p.x, y: p.y - 150, s: near ? '救到了！' : '回來了！', t: -.4, big: 1 }); }
  }
  tickPlayer(p, dt, c) {
    const { W, H } = this;
    let tx = p.x, ty = p.y; const ox = p.x, oy = p.y, l = 150, m = this.duo ? 150 : 60; // 兩側留給變身頭像
    if (c.auto) { tx = clamp(p.x + (c.dx || 0), l, W - m); ty = clamp(p.y + (c.dy || 0), 90, H - 80); p.x += (tx - p.x) * min(1, dt * 14); p.y += (ty - p.y) * min(1, dt * 14); }
    else {
      const mid = (W + l - m) / 2 + (this.duo ? (p.i ? 1 : -1) * (W - l - m) * .2 : 0); tx = clamp(mid + c.x * (W - l - m) * (this.duo ? .72 : .5), l, W - m); p.x += (tx - p.x) * min(1, dt * 6);
      let v = c.y * 460; const on = c.aim.filter(a => a !== null); if (on.length) { const s = on.reduce((q, a) => q + sin(a), 0) / on.length; if (abs(s) > .16) v += (s - Math.sign(s) * .16) * 560; }
      p.vyc = (p.vyc || 0) + (v - (p.vyc || 0)) * min(1, dt * 7); p.y = clamp(p.y + p.vyc * dt, 90, H - 80);
    }
    p.vx += ((p.x - ox) / dt / 420 - p.vx) * min(1, dt * 7); p.vy += ((p.y - oy) / dt / 420 - p.vy) * min(1, dt * 7);
    p.inv = max(0, p.inv - dt); p.giant = max(0, p.giant - dt); p.scale += ((p.giant > 0 ? 2.3 : 1) - p.scale) * min(1, dt * 6);
    for (const k in this.cds) this.cds[k] = max(0, this.cds[k] - dt); this.swapT = max(0, this.swapT - dt); p.spin = max(0, (p.spin || 0) - dt); if (c.hips) this.swap(A.HEROES[(A.HEROES.indexOf(this.h) + 1) % A.HEROES.length]);
    if (p.away) p.inv = max(p.inv, 1.2);
    // 出手
    let aim = c.aim, arms = c.arms;
    if (c.auto) { const n = this.near(p.x, p.y, 9999); const a = n ? atan2(n.y - p.y, n.x - p.x) : 0, k = cos(a) >= 0 ? 1 : 0; aim = [null, null]; if (n) aim[k] = a; arms = [[1.95, 1.7], [1.2, 1.45]]; if (n) arms[k] = [a, a]; }
    arms.forEach((a, i) => a && (p.arms[i] = a.map((v, j) => p.arms[i][j] + adiff(v, p.arms[i][j]) * min(1, dt * 18))));
    this.aimNow = aim; p.glow = [0, 0];
    aim.forEach((a, i) => { p.cd[i] -= dt; if (a === null || !this.fighting()) return; p.glow[i] = 1; if (p.cd[i] <= 0) { p.cd[i] = RATE[this.h.id] * (c.auto ? .62 : 1); this.fire(i, a); } });
    if (c.cross) this.useSkill(); this.ultT = c.up ? 1.5 : max(0, (this.ultT || 0) - dt); if (this.ultT > 0) this.useUlt();
  }
  tickWorld(dt) {
    // 關卡流程
    if (this.gap > 0) { this.gap -= dt; if (this.gap <= 0) this.nextWave(); }
    if (this.queue.length) { this.spT -= dt; if (this.spT <= 0) { this.spT = (1.15 - this.stage * .12) * (this.duo ? .68 : 1); this.spawn(this.queue.shift()); } }
    else if (this.gap <= 0 && !this.mons.length && !this.boss) this.gap = 1.2;
    this.tickMons(dt); if (this.boss) this.tickBoss(dt);
    this.tickShots(dt); this.tickBad(dt); this.tickActs(dt); this.tickFx(dt);
    this.items = this.items.filter(o => { const p = this.p = this.foe(o.x, o.y); o.t += dt; o.x -= 55 * dt; const d = hypot(p.x - o.x, p.y - o.y); if (d < 170) { o.x += (p.x - o.x) * dt * 5; o.y += (p.y - o.y) * dt * 5; } if (d < 60) { sfx('pick'); if (o.k === 'heart') p.hp = min(6, p.hp + 1); else this.gain(16); this.ring(o.x, o.y, 60, '#fff'); return false; } return o.x > -40; });
  }
  fighting() { return this.mons.length || this.boss; }
  targets() { return this.boss && !this.boss.enter ? [...this.mons, this.boss] : this.mons; }
  near(x, y, R, skip) { let b = null, bd = R; for (const m of this.targets()) { if (skip?.includes(m) || m.x > this.W + 20) continue; const d = hypot(m.x - x, m.y - y) - m.r; if (d < bd) { bd = d; b = m; } } return b; }
  hand(i) { const p = this.p, [a, b] = p.arms[i], s = p.scale; return [p.x + s * ((i ? 29 : -29) + cos(a) * 27 + cos(b) * 38), p.y + s * (-15 + sin(a) * 27 + sin(b) * 38)]; }
  gain(v) { const was = this.energy; this.energy = min(100, was + v); if (was < 100 && this.energy >= 100) { sfx('ready'); this.hooks.ready?.(this.p.i); } }

  nextWave() {
    this.wave++; const S = STAGES[this.stage];
    if (this.wave < S.waves.length) { this.queue = S.waves[this.wave].slice(); this.spT = 0; return; }
    sfx('warn'); music(true, true); const b = A.BOSSES[this.stage]; this.banner('魔王來了！', b.name);
    this.boss = { boss: true, k: this.stage, name: b.name, r: b.r, hp: S.hp * (this.duo ? 1.8 : 1), max: S.hp * (this.duo ? 1.8 : 1), x: this.W + 220, y: this.H * .45, t: 0, enter: true, atk: 1.5, hit: 0, mode: '', kx: 0, ky: 0 };
  }
  spawn(type, x, y, mini) {
    const s = SPEC[type], side = this.stage > 0 && random() < .22 ? -1 : 1;
    this.mons.push({ type, hp: mini ? 2 : s.hp * (1 + this.stage * .15) * (this.duo ? 1.3 : 1), r: mini ? 24 : s.r, mini, sc: s.sc, v: s.v * (1 + this.stage * .1), x: x ?? (side > 0 ? this.W + 60 : -60), y: y ?? rnd(110, this.H - 150), t: rnd(0, 6), age: 0, hit: 0, slow: 0, ice: 0, kx: 0, ky: 0, atk: rnd(1.5, 2.8), y0: 0, dir: side > 0 ? -1 : 1, pal: this.stage });
  }
  tickMons(dt0) {
    this.mons = this.mons.filter(m => {
      if (m.dead) return false; const p = this.p = this.foe(m.x, m.y); m.age += dt0; m.hit = max(0, m.hit - dt0); m.slow = max(0, m.slow - dt0);
      m.x += m.kx * dt0; m.y += m.ky * dt0; m.kx *= 1 - min(1, 4 * dt0); m.ky *= 1 - min(1, 4 * dt0);
      const dt = this.freeze > 0 ? 0 : dt0 * (m.slow > 0 ? .45 : 1); m.t += dt;
      const dx = p.x - m.x, dy = p.y - m.y, d = hypot(dx, dy) || 1;
      if (m.type !== 'shark' || !m.dash) m.dir = dx > 0 ? 1 : -1;
      if (m.type === 'blob' || m.type === 'rock') { m.x += dx / d * m.v * dt; m.y += (dy / d * m.v + sin(m.t * 2.4) * 60) * dt; }
      if (m.type === 'bat') { m.x += dx / d * m.v * dt; m.y += (dy / d * m.v * .7 + cos(m.t * 4) * 230) * dt; }
      if (m.type === 'octo') { const wx = clamp(p.x + (m.x > p.x ? 420 : -420), 70, this.W - 70); m.x += clamp(wx - m.x, -1, 1) * m.v * dt; m.y += (sin(m.t * 1.6) * 70 + clamp(dy, -40, 40)) * dt; m.atk -= dt; m.charge = m.atk < .5; if (m.atk <= 0) { m.atk = 2.8; this.shootBad(m.x + m.dir * 40, m.y + 14, atan2(dy, dx), 235, 'ink'); } }
      if (m.type === 'shark') {
        m.atk -= dt; if (m.dash) { m.x += m.dx * 640 * dt; m.y += m.dy * 640 * dt; if (m.atk <= 0) { m.dash = false; m.atk = 2.2; } }
        else if (m.atk < .75) { m.charge = true; if (m.atk <= 0) { m.dash = true; m.charge = false; m.atk = 1; m.dx = dx / d; m.dy = dy / d; } } else { m.charge = false; m.x += dx / d * m.v * dt * (d > 380 ? 1 : -.3); m.y += clamp(dy, -1, 1) * m.v * .7 * dt; }
      }
      m.y = clamp(m.y, 60, this.H - 60); if (m.age > 4) m.x = clamp(m.x, 40, this.W - 40);
      if (this.freeze <= 0 && d < m.r * .75 + 34 * p.scale) { if (p.giant > 0) { this.dmg(m, 12, m.x, m.y); } else if (this.hurt()) { m.kx = -dx / d * 520; m.ky = -dy / d * 520; m.dash = false; } }
      return !m.dead;
    });
  }
  tickBoss(dt0) {
    const b = this.boss, p = this.p = this.foe(b.x, b.y); b.hit = max(0, b.hit - dt0); b.slow = max(0, (b.slow || 0) - dt0); const dt = this.freeze > 0 ? 0 : dt0 * (b.slow > 0 ? .75 : 1); b.t += dt; b.angry = b.hp < b.max * .45;
    if (b.dying) { b.dying -= dt0; if (random() < dt0 * 14) { this.explode(b.x + rnd(-100, 100), b.y + rnd(-90, 90), rnd(40, 80), '#ffd23e', '#f0342c'); sfx('pop'); } if (b.dying <= 0) this.bossDown(); return; }
    const hx = this.W - min(210, this.W * .24);
    if (b.enter) { b.x += (hx - b.x) * dt * 1.6; if (b.x < hx + 14) b.enter = false; return; }
    const dx = p.x - b.x, dy = p.y - b.y, d = hypot(dx, dy) || 1;
    if (b.mode === 'aim') { b.mt -= dt; b.x += (hx + 50 - b.x) * dt * 4; if (b.mt <= 0) { b.mode = 'dash'; b.mt = .85; b.dx = dx / d; b.dy = dy / d; sfx('skill'); } }
    else if (b.mode === 'dash') { b.mt -= dt; b.x += b.dx * 780 * dt; b.y += b.dy * 780 * dt; b.x = clamp(b.x, 90, this.W - 60); b.y = clamp(b.y, 130, this.H - 130); if (b.mt <= 0) b.mode = ''; }
    else {
      b.x += (hx + sin(b.t * .8) * 36 - b.x) * dt * 2; b.y += (this.H * .46 + sin(b.t * .9) * this.H * .22 - b.y) * dt * 2; b.atk -= dt;
      if (b.atk <= 0) {
        const r = random(), n = b.k + (b.angry ? 2 : 0), a = atan2(dy, dx);
        if (r < .42) { const c = 3 + n; for (let i = 0; i < c; i++) this.shootBad(b.x + cos(a) * 80, b.y + sin(a) * 80, a + (i - (c - 1) / 2) * .24, 230 + b.k * 20, ['ink', 'lava', 'orb'][b.k]); }
        else if (r < .68) { b.mode = 'aim'; b.mt = .95; sfx('warn'); }
        else if (r < .84 && this.mons.length < 4) { for (let i = 0; i < 2; i++) this.spawn(['bat', 'rock', 'octo'][b.k], b.x - 60, b.y + (i ? 90 : -90)); }
        else { const c = 10 + n; for (let i = 0; i < c; i++) this.shootBad(b.x, b.y, i / c * TAU + b.t, 170, ['ink', 'lava', 'orb'][b.k]); }
        b.atk = (b.angry ? 1.7 : 2.4) - b.k * .15;
      }
    }
    if (this.freeze <= 0 && d < b.r * .8 + 30 * p.scale) { if (p.giant > 0) { if ((b.gt = (b.gt || 0) - dt0) <= 0) { b.gt = .25; this.dmg(b, 4, (b.x + p.x) / 2, (b.y + p.y) / 2); } } else this.hurt(); }
  }
  bossDown() {
    const b = this.boss; this.boss = null; this.score += 3000; this.explode(b.x, b.y, 240, '#ffd23e', '#f0342c', '轟！'); sfx('big'); this.quake(18);
    for (let i = 0; i < 3; i++) this.items.push({ k: i ? 'heart' : 'star', x: b.x + (i - 1) * 60, y: b.y, t: 0 });
    if (this.stage === 2) { this.end(true); return; } music(true, false); this.gap = 99; this.later(2.2, () => this.nextStage());
  }
  end(win) { this.over = true; this.win = win; music(false); sfx(win ? 'win' : 'lose'); if (!this.snap) this.takeSnap = true; setTimeout(() => this.hooks.end(this), win ? 1900 : 1500); }
  hurt() {
    const p = this.p; if (p.inv > 0 || p.down || p.away || p.giant > 0 || this.over) return false; p.hp--; p.inv = 1.7; this.combo = 0; sfx('hurt'); this.quake(10); this.pow(p.x, p.y - 60, '好痛', '#fff', '#f0342c'); this.hooks.hurt?.();
    if (p.hp <= 0) { if (this.ps.some(q => q !== p && !q.down && !q.away)) { p.down = 10; p.save = 0; p.giant = 0; this.acts = this.acts.filter(a => a.p !== p || !a.k); p.shield = 0; this.hooks.down?.(p.i); } else this.end(false); } return true;
  }
  dmg(m, v, x, y) {
    if (m.dead || m.dying || m.enter) return; m.hp -= v; m.hit = .1; this.gain(v * (m.boss ? .42 : .55)); sfx('hit'); this.spark(x ?? m.x, y ?? m.y, 4, this.h.glow);
    if (m.hp > 0) return;
    if (m.boss) { m.dying = 1.6; this.bad = []; this.mons.forEach(q => this.dmg(q, 99)); return; }
    m.dead = true; this.kills++; this.combo++; this.comboT = 3; this.best = max(this.best, this.combo); const got = m.sc * min(5, 1 + (this.combo / 5 | 0)); this.score += got; sfx('pop');
    const f = this.h; this.explode(m.x, m.y, m.mini ? 34 : 56, f.acc, f.id === 'ice' ? f.acc : f.main, random() < .45 ? ['碰！', '轟！', '炸！', '嘩！'][random() * 4 | 0] : ''); this.words.push({ x: m.x, y: m.y - 50, s: '+' + got, t: 0 });
    if (m.type === 'rock' && !m.mini) for (const k of [-1, 1]) this.spawn('rock', m.x, m.y + k * 40, true);
    if (random() < .13) this.items.push({ k: 'star', x: m.x, y: m.y, t: 0 }); else if (random() < (this.p.hp < 3 ? .16 : .05)) this.items.push({ k: 'heart', x: m.x, y: m.y, t: 0 });
  }
  shootBad(x, y, a, v, k) { if (this.bad.length < 60) this.bad.push({ x, y, vx: cos(a) * v, vy: sin(a) * v, k, r: k === 'ink' ? 13 : 15, t: 0 }); }
  tickBad(dt) {
    if (this.freeze > 0) return;
    this.bad = this.bad.filter(b => { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; for (const p of this.ps) if (!p.down && !p.away && hypot(b.x - p.x, b.y - (p.y - 20 * p.scale)) < b.r + 32 * p.scale) { this.p = p; if (this.shield > 0) { this.spark(b.x, b.y, 6, this.h.glow); return false; } if (p.giant > 0) return false; if (this.hurt()) return false; } return !b.gone && b.x > -40 && b.x < this.W + 40 && b.y > -40 && b.y < this.H + 40; });
  }

  /* ---- 普通攻擊 ---- */
  fire(i, a) {
    const id = this.h.id, [x, y] = this.hand(i), s = this.p.scale; let best = null, bd = .42;
    for (const m of this.targets()) { if (m.x > this.W + 30 || m.x < -30) continue; const q = abs(adiff(atan2(m.y - y, m.x - x), a)) - atan2(m.r * .5, hypot(m.x - x, m.y - y)); if (q < bd) { bd = q; best = m; } }
    if (best) a = atan2(best.y - y, best.x - x); sfx(id);
    const add = (o) => this.shots.push({ p: this.p, x, y, a, vx: cos(o.a ?? a) * o.v, vy: sin(o.a ?? a) * o.v, t: 0, hits: [], k: id, ...o });
    if (id === 'fire') add({ v: 640, r: 18, d: 1.9 });
    if (id === 'ice') for (const q of [-.17, 0, .17]) add({ a: a + q, v: 700, r: 13, d: 1 });
    if (id === 'rock') add({ v: 620, r: 34 * s, d: 3.2, sc: s });
    if (id === 'star') add({ v: 480, r: 15, d: 1.35 });
    if (id === 'bolt') {
      const pts = [[x, y]]; let cur = best && hypot(best.x - x, best.y - y) < 640 + best.r ? best : null; const got = [];
      if (!cur) pts.push([x + cos(a) * 340, y + sin(a) * 340]);
      for (let n = 0; n < 4 && cur; n++) { pts.push([cur.x, cur.y]); got.push(cur); const nx = this.near(cur.x, cur.y, 230, got); this.dmg(cur, n ? 1 : 1.75); cur = nx; }
      this.fx.push({ k: 'bolt', pts, t: 0, d: .16, w: 9 });
    }
  }
  tickShots(dt) {
    this.shots = this.shots.filter(b => {
      this.p = b.p; b.t += dt;
      if (b.k === 'star') { const n = this.near(b.x, b.y, 620); if (n) { const cur = atan2(b.vy, b.vx), k = cur + clamp(adiff(atan2(n.y - b.y, n.x - b.x), cur), -7 * dt, 7 * dt); b.vx = cos(k) * 560; b.vy = sin(k) * 560; } }
      if (b.k === 'rock' && b.t > .62) { if (!b.back) { b.back = true; b.hits = []; } const [hx, hy] = [this.p.x, this.p.y], q = atan2(hy - b.y, hx - b.x); b.vx = cos(q) * 760; b.vy = sin(q) * 760; if (hypot(hx - b.x, hy - b.y) < 46) return false; }
      b.x += b.vx * dt; b.y += b.vy * dt; if (random() < dt * 40) this.parts.push({ x: b.x, y: b.y, vx: rnd(-30, 30), vy: rnd(-30, 30), t: 0, d: .35, r: b.r * .45, c: this.h.glow });
      for (const m of this.targets()) {
        if (b.hits.includes(m) || hypot(m.x - b.x, m.y - b.y) > m.r + b.r) continue; b.hits.push(m); if (b.k === 'ice') m.slow = 1.6; this.dmg(m, b.d, b.x, b.y);
        if (b.k === 'rock') { if (!m.boss) { m.kx = b.vx * .5; m.ky = b.vy * .5; } this.spark(b.x, b.y, 6, '#e8a24a'); continue; }
        if (b.k === 'fire') { this.explode(b.x, b.y, 36, '#ffd23e', '#ff5a1a'); for (const q of this.targets()) if (q !== m && hypot(q.x - b.x, q.y - b.y) < 90 + q.r) this.dmg(q, 1); } return false;
      }
      return b.t < 2.4 && (b.k === 'rock' || (b.x > -50 && b.x < this.W + 50 && b.y > -50 && b.y < this.H + 50));
    });
  }

  /* ---- 技能 ---- */
  later(t, f) { this.act({ t: 0, d: t, end: f }); }
  useSkill() {
    if (this.skill > 0 || this.over) return; this.skill = 7; const p = this.p, id = this.h.id; sfx('skill'); this.words.push({ x: p.x, y: p.y - 185, s: this.h.moves[1][0], t: -.5, big: 1 });
    if (id === 'fire') { this.shield = 1; this.act({ k: 'feather', t: 0, d: 5, tick: (a, dt) => { a.n = (a.n || 0) - dt; if (a.n <= 0) { a.n = .2; for (const m of this.targets()) if (hypot(m.x - p.x, m.y - p.y) < 125 + m.r) { this.dmg(m, 1.6); if (!m.boss) { m.kx = (m.x - p.x) * 3; m.ky = (m.y - p.y) * 3; } } } }, end: () => { this.shield = 0; } }); }
    if (id === 'bolt') { p.inv = max(p.inv, 1.5); const hit = [], pts = [[p.x, p.y]]; for (let i = 0; i < 6; i++) { let n = this.near(...pts[pts.length - 1], 9999, hit); if (!n && this.boss && !this.boss.enter) n = this.boss; if (!n) break; hit.push(n); const jit = n.boss ? rnd(-70, 70) : 0; pts.push([n.x + jit, n.y + jit]); this.later(i * .09, () => { this.dmg(n, 5); this.explode(n.x + jit, n.y + jit, 48, '#ffe02e', '#4f7bff'); sfx('bolt'); this.fx.push({ k: 'bolt', pts: [pts[i], pts[i + 1]], t: 0, d: .4, w: 18, ghost: 1 }); }); } this.quake(6); }
    if (id === 'ice') { this.freeze = 3.6; this.bad.forEach(b => this.spark(b.x, b.y, 5, '#aef0ff')); this.bad = []; this.targets().slice().forEach(m => this.dmg(m, 2.5)); this.ring(p.x, p.y, 900, '#aef0ff', .7); }
    if (id === 'rock') { this.bad = []; this.quake(14); sfx('big'); for (let i = 0; i < 3; i++) this.later(i * .13, () => this.ring(p.x, p.y, 480, i % 2 ? '#d8ff7a' : '#e8a24a', .5)); this.targets().slice().forEach(m => { const d = hypot(m.x - p.x, m.y - p.y) || 1; if (d < 520) { this.dmg(m, m.boss ? 9 : 5); if (!m.boss) { m.kx = (m.x - p.x) / d * 1000; m.ky = (m.y - p.y) / d * 1000; } } }); }
    if (id === 'star') { const n = this.near(p.x, p.y, 9999), x = n ? clamp(n.x, 120, this.W - 120) : p.x + 260, y = n ? n.y : p.y; this.act({ k: 'hole', x, y, t: 0, d: 3.6, tick: (a, dt) => { for (const m of this.targets()) { const dx = a.x - m.x, dy = a.y - m.y, d = hypot(dx, dy) || 1; if (!m.boss && d < 440) { m.x += dx / d * 330 * dt; m.y += dy / d * 330 * dt; } } for (const b of this.bad) { const dx = a.x - b.x, dy = a.y - b.y, d = hypot(dx, dy); b.vx += dx / d * 1300 * dt; b.vy += dy / d * 1300 * dt; if (d < 60) b.gone = 1; } a.n = (a.n || 0) - dt; if (a.n <= 0) { a.n = .25; for (const m of this.targets()) if (hypot(a.x - m.x, a.y - m.y) < 110 + m.r) this.dmg(m, 1.1); } }, end: a => { this.explode(a.x, a.y, 90, '#ff9be0', '#7a3ff0', '轟！'); for (const m of this.targets().slice()) if (hypot(a.x - m.x, a.y - m.y) < 170 + m.r) this.dmg(m, 3); } }); }
  }
  useUlt() {
    if (this.energy < 100 || this.over || this.cut || !this.fighting()) return; this.energy = 0; this.ultT = 0; sfx('ult'); this.p.inv = max(this.p.inv, 2.5); this.takeSnap = true;
    this.cut = { t: 0, p: this.p, go: () => this.doUlt() };
  }
  doUlt() {
    const p = this.p, id = this.h.id; this.quake(12); sfx('big'); this.bad = [];
    const live = () => this.targets().filter(m => !m.dead && !m.dying);
    if (id === 'fire') this.act({ k: 'phoenix', t: 0, d: 2.8, tick: (a, dt) => { const u = a.t / 1.4, back = u > 1; a.dir = back ? -1 : 1; const w = this.W + 700; a.x = back ? this.W + 350 - (u - 1) * w : -350 + u * w; a.y = this.H * (back ? .66 : .36) + sin(a.t * 5) * 40; a.n = (a.n || 0) - dt; if (a.n <= 0) { a.n = .1; for (const m of live()) if (abs(m.x - a.x) < 230 + m.r) this.dmg(m, 3.4); this.explode(a.x + rnd(-120, 120), a.y + rnd(-160, 160), rnd(30, 60), '#ffd23e', '#ff5a1a'); } } });
    if (id === 'bolt') for (let i = 0; i < 18; i++) this.later(i * .13, () => { const L = live(), m = L[random() * L.length | 0], x = m ? m.x : rnd(80, this.W - 80), y = m ? m.y : rnd(200, this.H - 80), pts = [[x + rnd(-90, 90), -20]]; for (let q = 1; q < 6; q++) pts.push([x + rnd(-46, 46), y * q / 6]); pts.push([x, y]); this.fx.push({ k: 'bolt', pts, t: 0, d: .3, w: 22 }); if (m) this.dmg(m, 3.4); this.explode(x, y, 60, '#fff27a', '#4f7bff'); sfx('big'); this.quake(7); });
    if (id === 'ice') for (let i = 0; i < 12; i++) this.later(i * .18, () => { const L = live(), m = L[random() * L.length | 0], x = m ? m.x + rnd(-30, 30) : rnd(80, this.W - 80), y = m ? m.y : rnd(200, this.H - 100); this.act({ k: 'crystal', x, y0: -160, y1: y, t: 0, d: .42, s: rnd(1.6, 2.6), end: () => { this.explode(x, y, 90, '#e6fbff', '#2aa8f2', i % 3 ? '' : '碰！'); sfx('big'); this.quake(8); for (const q of live()) if (hypot(q.x - x, q.y - y) < 120 + q.r) { q.slow = 3; this.dmg(q, 4.6); } } }); });
    if (id === 'rock') { p.giant = 7; this.ring(p.x, p.y, 400, '#d8ff7a', .6); }
    if (id === 'star') { this.beamA = null; this.act({ k: 'beam', t: 0, d: 3.4, tick: (a, dt) => { p.inv = max(p.inv, .3); const q = p.aimNow?.filter(v => v !== null) || []; let w = q.length ? q[0] : null; const n = w === null ? this.near(p.x, p.y, 9999) : null; if (n) w = atan2(n.y - p.y, n.x - p.x); a.a = a.a === undefined ? (w ?? 0) : a.a + adiff(w ?? a.a, a.a) * min(1, dt * 7); a.n = (a.n || 0) - dt; if (a.n <= 0) { a.n = .1; this.quake(4); for (const m of live()) { const dx = m.x - p.x, dy = m.y - p.y, al = dx * cos(a.a) + dy * sin(a.a), si = abs(-dx * sin(a.a) + dy * cos(a.a)); if (al > 0 && si < 62 + m.r) this.dmg(m, 1.75, p.x + cos(a.a) * al, p.y + sin(a.a) * al); } this.bad = this.bad.filter(b => { const dx = b.x - p.x, dy = b.y - p.y; return !(dx * cos(a.a) + dy * sin(a.a) > 0 && abs(-dx * sin(a.a) + dy * cos(a.a)) < 70); }); } } }); }
  }
  tickActs(dt) { const L = this.acts; this.acts = []; const keep = L.filter(a => { this.p = a.p; a.t += dt; a.tick?.(a, dt); if (a.t >= a.d) { a.end?.(a); return false; } return true; }); this.acts = keep.concat(this.acts); }

  /* ---- 特效 ---- */
  quake(v) { if (!calm) this.shake = max(this.shake, v); }
  ring(x, y, r, c, d = .4) { this.fx.push({ k: 'ring', x, y, r, c, t: 0, d }); }
  pow(x, y, s, c, c2) { this.fx.push({ k: 'boom', x, y, r: 44, s, c: c2, c2: '#fff', t: 0, d: .6, a: rnd(-.2, .2) }); }
  explode(x, y, r, c, c2, s = '') { this.fx.push({ k: 'boom', x, y, r, s, c, c2, t: 0, d: s ? .55 : .3, a: rnd(-.3, .3) }); this.spark(x, y, 7, c); }
  spark(x, y, n, c) { if (this.parts.length > 160) return; for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(80, 340); this.parts.push({ x, y, vx: cos(a) * v, vy: sin(a) * v, t: 0, d: rnd(.25, .55), r: rnd(3, 8), c }); } }
  tickFx(dt) {
    this.shake = max(0, this.shake - dt * 32); this.fx = this.fx.filter(f => (f.t += dt) < f.d); this.words = this.words.filter(f => (f.t += dt) < .8);
    this.parts = this.parts.filter(f => { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - 2 * dt; f.vy *= 1 - 2 * dt; return (f.t += dt) < f.d; });
  }
  bolt(c, pts, w, al) {
    const P = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], d = hypot(x1 - x0, y1 - y0), n = max(2, d / 46 | 0); for (let q = 1; q < n; q++) P.push([x0 + (x1 - x0) * q / n + rnd(-15, 15), y0 + (y1 - y0) * q / n + rnd(-15, 15)]); P.push([x1, y1]); }
    c.save(); c.globalAlpha = al; c.lineJoin = 'miter'; c.lineCap = 'round'; for (const [k, s] of [[w + 9, A.INK], [w, '#ffe02e'], [w * .4, '#fff']]) { c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.lineWidth = k; c.strokeStyle = s; c.stroke(); } c.restore();
  }

  draw(c) {
    const { W, H, t } = this, p = this.boss ? this.foe(this.boss.x, this.boss.y) : this.ps[0]; c.save(); if (this.shake > 0) c.translate(rnd(-1, 1) * this.shake, rnd(-1, 1) * this.shake);
    A.drawScene(c, this.scene, W, H, this.sx, t, (p.y / H - .5) * 2);
    for (const a of this.acts) if (a.k === 'hole') { const s = min(1, a.t * 3, (a.d - a.t) * 4); c.save(); c.translate(a.x, a.y); A.glow(c, 0, 0, 190 * s, '#ff6ec4', .8); for (let i = 0; i < 3; i++) { c.save(); c.rotate(t * (5 - i) + i * 2); c.strokeStyle = ['#ff6ec4', '#b07cff', '#8fe3f7'][i]; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, (118 - i * 24) * s, 0, 4.2); c.stroke(); c.restore(); } A.shape(c, A.circ(0, 0, 50 * s), '#0d0626', 6); c.restore(); }
    if (this.boss) { const b = this.boss, d = hypot(p.x - b.x, p.y - b.y) || 1; if (b.mode === 'aim' && (t * 10 | 0) % 2) { c.save(); c.strokeStyle = '#ff2a3a'; c.globalAlpha = .55; c.lineWidth = 90; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(p.x, p.y); c.stroke(); c.restore(); } A.drawBoss(c, b.k, { x: b.x + (b.dying || b.mode === 'aim' ? rnd(-6, 6) : 0), y: b.y, t: b.t, lx: (p.x - b.x) / d, ly: (p.y - b.y) / d, angry: b.angry || b.mode === 'aim' }); if (b.hit > 0 && !this.freeze) A.glow(c, b.x, b.y, 170, '#ffffff', .5); if (this.freeze > 0) this.iced(c, b); }
    for (const m of this.mons) { A.drawMonster(c, m.type, { x: m.x, y: m.y, t: m.t, dir: m.dir, pal: m.pal, charge: m.charge, dash: m.dash, s: (m.mini ? .58 : 1) * (m.hit > 0 ? 1.12 : 1) }); if (m.hit > 0) A.glow(c, m.x, m.y, m.r * 1.6, '#ffffff', .9); if (this.freeze > 0) this.iced(c, m); else if (m.slow > 0) A.glow(c, m.x, m.y, m.r * 1.6, '#6fd4ff', .6); }
    for (const b of this.bad) { const k = { ink: ['#5a2a9c', '#b48aff'], lava: ['#ff5a1a', '#ffe45e'], orb: ['#ff3d9a', '#ffd6f0'] }[b.k]; A.glow(c, b.x, b.y, b.r * 2.4, k[0], .7); A.shape(c, A.circ(b.x, b.y, b.r), k[0], 4.5); c.fillStyle = k[1]; c.beginPath(); c.arc(b.x - 4, b.y - 4, b.r * .4, 0, TAU); c.fill(); }
    for (const o of this.items) { const y = o.y + sin(o.t * 4) * 8; A.glow(c, o.x, y, 52, '#ffffff', .6); if (o.k === 'heart') heart(c, o.x, y, 1.3, '#ff3d5a'); else A.shape(c, A.starPath(o.x, y, 26, 12, 5, sin(o.t * 3) * .3), '#ffe02e', 5); }
    c.globalAlpha = 1; for (const f of this.parts) { c.globalAlpha = 1 - f.t / f.d; c.fillStyle = f.c; c.beginPath(); c.arc(f.x, f.y, f.r * (1 - f.t / f.d * .6), 0, TAU); c.fill(); } c.globalAlpha = 1;
    for (const beam of this.acts) if (beam.k === 'beam' && beam.a !== undefined) { const p = beam.p; if (beam?.a !== undefined) { const s = min(1, beam.t * 6, (beam.d - beam.t) * 5), L = W + H; c.save(); c.translate(p.x, p.y - 10); c.rotate(beam.a); const cs = ['#1a1235', '#ff3d9a', '#ff9a3e', '#ffe45e', '#5fe08a', '#4fb4ff', '#fff']; cs.forEach((k, i) => { const w = (142 - i * 19 + sin(t * 40 + i) * 5) * s; c.fillStyle = k; c.beginPath(); c.roundRect(20, -w / 2, L, w, w / 2); c.fill(); }); c.restore(); } }
    this.ps.forEach(p => this.as(p, () => this.drawPlayer(c, p)));
    for (const b of this.shots) this.drawShot(c, b);
    for (const a of this.acts) { if (a.k === 'phoenix' && a.x !== undefined) A.drawPhoenix(c, a.x, a.y, 1.5, t, a.dir); if (a.k === 'crystal') A.drawCrystal(c, a.x, a.y0 + (a.y1 - a.y0) * (a.t / a.d) ** 2, a.s, .15); }
    for (const f of this.fx) { const u = f.t / f.d; if (f.k === 'bolt') this.bolt(c, f.pts, f.w * (1 - u * .5), 1 - u * u); if (f.k === 'ring') { c.globalAlpha = 1 - u; c.strokeStyle = f.c; c.lineWidth = 26 * (1 - u) + 4; c.beginPath(); c.arc(f.x, f.y, f.r * (1 - (1 - u) ** 2), 0, TAU); c.stroke(); c.globalAlpha = 1; } if (f.k === 'boom') { const s = u < .25 ? .5 + u * 2.4 : 1.1 - (u - .25) * .2; c.globalAlpha = min(1, (1 - u) * 3); A.boom(c, f.x, f.y, f.r * s, f.c, f.c2, f.s, f.a, f.r * s * (f.s.length > 2 ? .6 : .74)); c.globalAlpha = 1; } }
    for (const f of this.words) { if (f.t < -.5) continue; c.globalAlpha = min(1, (.8 - f.t) * 3); A.word(c, f.s, clamp(f.x, 120, W - 120), max(50, f.y - max(0, f.t) * 50), f.big ? 46 : 27, f.big ? '#ffe02e' : '#fff'); c.globalAlpha = 1; }
    if (this.freeze > 0) { c.fillStyle = `rgba(140,220,255,${min(.22, this.freeze * .2)})`; c.fillRect(-20, -20, W + 40, H + 40); }
    c.restore(); this.hud(c); if (this.cut) this.drawCut(c);
  }
  iced(c, m) { c.save(); c.globalAlpha = .62; A.shape(c, A.poly([0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 7 * TAU + m.r, r = m.r * (i % 2 ? 1.22 : 1.4); return [m.x + cos(a) * r, m.y + sin(a) * r]; })), '#9fe6ff', 5, '#eafcff'); c.restore(); }
  drawPlayer(c, p) {
    const t = this.t; if (p.away) c.globalAlpha = .35;
    if (!this.over || this.win) this.drawHero(c, p.away ? .4 : p.inv > 0 && !(p.spin > 0) && !this.cut && p.giant <= 0 && !this.acts.some(a => a.k === 'beam' && a.p === p) && (t * 14 | 0) % 2 ? .45 : 1); else this.drawHero(c, max(0, .9));
    const fe = this.acts.find(a => a.k === 'feather' && a.p === p); if (fe) { const s = min(1, fe.t * 4, (fe.d - fe.t) * 4); A.glow(c, p.x, p.y, 170 * s, '#ff7a1a', .5); for (let i = 0; i < 8; i++) { const q = t * 4 + i * TAU / 8, x = p.x + cos(q) * 118 * s, y = p.y - 8 + sin(q) * 118 * s; c.save(); c.translate(x, y); c.rotate(q + PI); A.shape(c, k => { k.moveTo(-12, 12); k.quadraticCurveTo(-16, -14, 0, -34); k.quadraticCurveTo(16, -14, 12, 12); k.quadraticCurveTo(0, 22, -12, 12); }, i % 2 ? '#ffd23e' : '#ff5a1a', 4.5); c.restore(); } }
    if (p.down > 0 && !this.over) this.drawBubble(c, p);
    if (this.duo) A.word(c, `${p.i + 1}P`, p.x, p.y - 128 * p.scale - (p.h.id === 'star' ? 50 : 26) * p.scale, 30, TAGS[p.i]);
  }
  drawBubble(c, p) {
    const r = 112 + sin(this.t * 5) * 4, k = clamp((p.save || 0) / .8, 0, 1); c.save(); c.globalAlpha = .35; c.fillStyle = '#bfeaff'; c.beginPath(); c.arc(p.x, p.y - 20, r, 0, TAU); c.fill(); c.globalAlpha = 1; c.lineWidth = 9; c.strokeStyle = A.INK; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke();
    c.lineWidth = 12; c.strokeStyle = '#6fe06a'; if (k > 0) { c.beginPath(); c.arc(p.x, p.y - 20, r, -PI / 2, -PI / 2 + k * TAU); c.stroke(); } c.restore(); A.word(c, `靠近救 ${p.i + 1}P！`, p.x, p.y - 20 + r + 26, 28, '#fff');
  }
  drawHero(c, al = 1) {
    const p = this.p; c.globalAlpha = al; const low = p.hp <= 0 || p.down > 0;
    A.drawHero(c, this.h, { x: p.x, y: p.y + 10, s: p.scale, t: this.t, vx: p.vx, vy: p.vy, capeX: -clamp(p.vx, -1, 1) * 1.1 - .55 + sin(this.t * 3) * .08, rot: low ? 1.2 : clamp(p.vx, -1, 1) * .34 + (calm ? 0 : (p.spin || 0) / .45 * TAU), arms: p.arms, face: this.p.face, glow: p.glow, mood: low || p.inv > 1 && !this.cut ? 'hurt' : this.win ? 'joy' : p.glow?.some(Boolean) ? 'fierce' : '' }); c.globalAlpha = 1;
  }
  drawShot(c, b) {
    const a = atan2(b.vy, b.vx), t = b.t;
    if (b.k === 'fire') { A.glow(c, b.x, b.y, 48, '#ff7a1a'); c.save(); c.translate(b.x, b.y); c.rotate(a); A.shape(c, k => { k.arc(0, 0, 16, -1.5, 1.5); k.quadraticCurveTo(-20, 10, -44 + sin(t * 40) * 8, 0); k.quadraticCurveTo(-20, -10, 1, -16); }, '#ff5a1a', 4.5); A.shape(c, A.circ(3, 0, 9), '#ffe45e', 0); c.restore(); }
    if (b.k === 'ice') A.drawCrystal(c, b.x, b.y, .46, a + PI / 2);
    if (b.k === 'rock') A.drawFist(c, b.x, b.y, b.sc, b.back ? a + PI : a);
    if (b.k === 'star') { A.glow(c, b.x, b.y, 42, '#ff6ec4'); A.shape(c, A.starPath(b.x, b.y, 18, 8.5, 5, t * 9), '#ffe45e', 4.5); }
  }
  drawCut(c) {
    const { W, H } = this, { h, face } = this.cut.p, u = this.cut.t, e = min(1, u * 6), out = max(0, (u - .85) * 5), bh = H * .46 * e * (1 - out), y = H / 2;
    c.fillStyle = `rgba(26,18,53,${.55 * e * (1 - out)})`; c.fillRect(0, 0, W, H);
    c.save(); c.beginPath(); c.moveTo(0, y - bh / 2 + 30); c.lineTo(W, y - bh / 2 - 30); c.lineTo(W, y + bh / 2 - 30); c.lineTo(0, y + bh / 2 + 30); c.closePath(); c.save(); c.clip(); c.fillStyle = h.bg; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 22; i++) { const ly = y - H * .3 + i * H * .03, x = ((i * 397 - u * 2600) % (W * 1.6) + W * 1.6) % (W * 1.6) - W * .3; c.fillRect(x, ly, 260, 5 + i % 3 * 3); }
    const hx = min(W * .27, 270) - (1 - e) * 300 + u * 20; A.drawHero(c, h, { x: hx, y: y + H * .16, s: H / 330, t: this.t, vx: .3, rot: .05, arms: [[-2.4, -1.9], [-.7, -1.2]], face, mood: 'fierce' });
    const nm = h.moves[2][0], tw = W - hx - 130, fs = min(H * .17, tw / nm.length); A.word(c, nm, hx + 110 + tw / 2 + (1 - e) * 500, y + 4, fs, '#fff', -.06, .24);
    c.restore(); c.lineWidth = 9; c.strokeStyle = A.INK; if (bh > 4) c.stroke(); c.restore();
  }
  hud(c) {
    const { W, duo } = this, wide = W > (duo ? 900 : 800), R = this.hudR || 150;
    for (const p of this.ps) { const st = duo ? 32 : 40, x0 = p.i ? W - R - 24 - st * 5 : 38, z = duo ? .85 : 1.1; for (let i = 0; i < 6; i++) heart(c, x0 + i * st, 40, i < p.hp ? z : z * .87, i < p.hp ? '#ff3d5a' : 'rgba(255,255,255,.35)'); }
    c.textBaseline = 'middle'; const sx = duo ? W / 2 : W - R - 66, sy = duo && !wide ? 92 : 40;
    A.word(c, String(this.score).padStart(5, '0'), sx, sy, 36, '#fff');
    if (this.combo > 2) A.word(c, `${this.combo} 連擊`, duo ? sx - 150 : sx, duo ? sy : 82, 28, '#ffe02e');
    if (this.boss && !this.boss.enter) { const b = this.boss, w = min(420, W * .42), x = wide && !duo ? W / 2 - w / 2 - 20 : W / 2 - w / 2, y = duo ? (wide ? 66 : 120) : wide ? 28 : 120; A.shape(c, k => k.roundRect(x, y, w, 24, 12), '#fff', 5); const f = max(0, b.hp / b.max); if (f > .02) { c.fillStyle = b.angry ? '#ff3d3d' : '#ff9a1e'; c.beginPath(); c.roundRect(x + 3, y + 3, max(16, (w - 6) * f), 18, 9); c.fill(); } A.word(c, b.name, x + w / 2, y + 42, 22, '#fff'); }
    if (this.ban && !this.cut) { const b = this.ban, e = min(1, b.t * 5), o = clamp((b.d - b.t) * 4, 0, 1); c.globalAlpha = o; A.word(c, b.a, W / 2, this.H * .36, 44 * (2 - e), '#ffe02e', -.04); A.word(c, b.b, W / 2, this.H * .36 + 74, 82 * (2 - e), '#fff', -.04); c.globalAlpha = 1; }
  }
}
export function heart(c, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s, s); A.shape(c, k => { k.moveTo(0, 15); k.bezierCurveTo(-26, -4, -14, -20, 0, -8); k.bezierCurveTo(14, -20, 26, -4, 0, 15); k.closePath(); }, col, 4.5); c.restore(); }
Game.prototype.revive = function () { Object.assign(this, { over: false, win: false, bad: [], acts: [], shots: [], freeze: 0, cut: null }); for (const p of this.ps) Object.assign(p, { hp: 6, inv: 3, giant: 0, down: 0, shield: 0, energy: max(p.energy, 50) }); for (const m of this.mons) m.kx = m.x < this.W / 2 ? -500 : 500; music(true, !!this.boss); this.banner('再戰一次', '英雄不放棄！'); };
