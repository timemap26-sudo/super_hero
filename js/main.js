import * as A from './art.js';
import { Game } from './game.js';
import { PoseInput } from './pose.js';
import { unlock, sfx, music, toggleMute, muted } from './audio.js';

const $ = id => document.getElementById(id), cv = $('game'), c = cv.getContext('2d'), body = document.body;
const pose = new PoseInput($('cam')), mc = $('mini').getContext('2d'), bigc = $('mirror').getContext('2d');
let hero = A.HEROES[0], game = null, mode = 'touch', paused = false, W = 960, H = 720, K = 1, last = 0, T = 0, calib = null, run = 0, hudR = 150;
const scene = A.makeScene(0), keys = {}, drag = { on: null, dx: 0, dy: 0 }, press = { skill: false, ult: false };
const show = s => { body.dataset.screen = s; };

function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.75); cv.width = w * dpr; cv.height = h * dpr;
  K = Math.min(w, h) / 720; W = w / K; H = h / K; hudR = 146 / K; K *= dpr; if (game) { game.resize(W, H); game.hudR = hudR; }
}
addEventListener('resize', resize); resize();

/* ---- 標題 / 選角 ---- */
if (/FBAN|FBAV|Instagram|Line\//i.test(navigator.userAgent)) $('inapp').hidden = false;
$('go').onclick = () => { unlock(); sfx('pick'); show('select'); };
const cards = A.HEROES.map((h, i) => {
  const b = document.createElement('button'); b.className = 'card'; b.style.setProperty('--c', h.bg); b.setAttribute('role', 'radio');
  b.innerHTML = `<canvas width="400" height="540"></canvas>${h.name}<small>${h.title}</small>`; b.onclick = () => { pick(i); unlock(); sfx('pick'); }; $('cards').append(b); return { b, c: b.querySelector('canvas').getContext('2d') };
});
const mates = A.HEROES.map((h, i) => {
  const b = document.createElement('button'), k = document.createElement('canvas'); k.width = k.height = 160; b.className = 'mate'; b.style.setProperty('--c', h.bg); b.setAttribute('aria-label', `變身成${h.name}`); b.append(k);
  A.drawHero(k.getContext('2d'), h, { x: 80, y: 176, s: 1.32, t: 1, vx: 0, rot: 0, noCape: true }); b.onclick = () => { press.swap = A.HEROES[i]; }; $('team').append(b); return b;
});
function pick(i) {
  mates.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
  hero = A.HEROES[i]; cards.forEach((k, j) => k.b.setAttribute('aria-checked', i === j)); body.style.setProperty('--hero', hero.id === 'ice' ? '#6fd4ff' : hero.id === 'star' ? '#ff6ec4' : hero.acc);
  $('moves').innerHTML = hero.moves.map(([n, d], j) => `<li><svg><use href="#${['g-point', 'g-cross', 'g-up'][j]}"/></svg><i>${['伸手', '雙手交叉', '雙手舉高'][j]}</i><b>${n}</b><span>${d}</span></li>`).join('');
  $('bSkill').lastElementChild.textContent = hero.moves[1][0]; $('bUlt').lastElementChild.textContent = hero.moves[2][0];
}
pick(0);
$('startCam').onclick = () => { unlock(); startCamera(); };
$('startTouch').onclick = $('calTouch').onclick = () => { unlock(); startTouch(); };

/* ---- 鏡頭與對準 ---- */
async function startCamera() {
  const id = ++run; show('calib'); calib = null; $('calGo').hidden = $('calRetry').hidden = $('tries').hidden = true; $('count').textContent = '';
  say('正在打開鏡頭', '請按「允許」使用相機。');
  try {
    if (!pose.stream) await pose.openCamera(); if (id !== run) return pose.stop();
    say('準備體感模型', '第一次要下載，請等一下。'); await pose.loadModel(); if (id !== run) return;
    pose.reset(); pose.center = null; calib = { step: 'find', t: 0, done: {} };
  } catch (e) {
    console.warn(e); if (id !== run) return; pose.stop(); $('calRetry').hidden = false;
    if (e.name === 'NotAllowedError') say('相機沒有打開', '到 iPad 的「設定 > App > Safari > 相機」改成允許，再試一次。');
    else if (e.name === 'NotFoundError' || e.name === 'NotSupportedError') say('這裡用不了相機', '請用 iPad 的 Safari 開啟，或改用手指玩。');
    else say('體感模型沒載入成功', '檢查網路後再試一次，或先用手指玩。');
  }
}
$('calRetry').onclick = startCamera;
function say(a, b) { if ($('calMsg').textContent !== a) $('calMsg').textContent = a; if ($('calSub').textContent !== b) $('calSub').textContent = b; }
function tickCalib(dt) {
  if (pose.stream) { const v = pose.v; if (v.videoWidth && bigc.canvas.height !== Math.round(640 * v.videoHeight / v.videoWidth)) bigc.canvas.height = Math.round(640 * v.videoHeight / v.videoWidth); pose.drawPreview(bigc, bigc.canvas.width, bigc.canvas.height, hero.acc); }
  const k = calib; if (!k) return;
  if (k.step === 'find') {
    const fits = pose.visible && pose.body.s < .42; k.t = fits ? k.t + dt : 0; const n = 3 - Math.floor(k.t / .8);
    if (pose.visible && !fits) say('再退後一點', '讓鏡頭看到你的頭和雙手。'); else if (fits) say('很好，站著別動', '這裡就是你的起飛點。'); else say('站到 iPad 前面', '把 iPad 立好，退後大約兩大步。');
    if (k.n !== n) { k.n = n; $('count').textContent = k.t > 0 && n > 0 ? n : ''; if (k.t > 0) sfx('tick'); }
    if (n <= 0) { pose.calibrate(); k.step = 'try'; $('count').textContent = ''; $('tries').hidden = $('calGo').hidden = false; document.querySelectorAll('#tries li').forEach(l => l.classList.remove('ok')); sfx('ready'); say('試試四個動作', '伸手的方向，就是發射和上下飛的方向。'); }
  } else {
    const C = pose.ctl, now = { aim: C.aim.some(a => a !== null), cross: C.cross, up: C.up, hips: C.hips };
    if (pose.visible) for (const q in now) if (now[q] && !k.done[q]) { k.done[q] = 1; sfx('pick'); document.querySelector(`#tries [data-k=${q}]`).classList.add('ok'); }
    if (k.done.aim && k.done.cross && k.done.up && k.done.hips) { k.end = (k.end || 0) + dt; say('變身完成！', '出發打怪獸。'); if (k.end > 1.2) startGame('cam'); }
  }
}
$('calGo').onclick = () => startGame('cam');
function startTouch() { run++; pose.stop(); startGame('touch'); }

/* ---- 遊戲 ---- */
let wake = null; const keepAwake = async () => { try { wake = await navigator.wakeLock?.request('screen'); } catch { } };
function startGame(m) {
  mode = m; calib = null; body.classList.toggle('touch', m === 'touch'); paused = false; $('menu').hidden = $('lost').hidden = true; press.skill = press.ult = false; press.swap = null; drag.on = null;
  game = new Game(hero, m === 'cam' ? pose.drawFace : null, { swap: h => { pick(A.HEROES.indexOf(h)); if (!swapped) { swapped = true; hint('每位英雄的技能分開冷卻，換人就能再放一招', 5); } }, end: result, ready: () => hint(m === 'cam' ? '必殺技好了，雙手舉高！' : '必殺技好了，按大圓鈕！', 4) });
  game.resize(W, H); game.hudR = hudR; game.p.x = W * .3; show('play'); music(true); keepAwake();
  swapped = tipped = false; hint(m === 'cam' ? '身體左右移動閃躲，手伸向怪物發射' : '手指拖曳就能飛，靠近會自動攻擊', 6);
}
let swapped = false, tipped = false, hintT = 0; function hint(s, d) { $('hint').textContent = s; $('hint').classList.add('on'); hintT = d; }
function pause(v) { if (!game || body.dataset.screen !== 'play') return; paused = v; $('menu').hidden = !v; $('recal').hidden = mode !== 'cam'; music(!v, !!game.boss); }
$('pause').onclick = () => pause(true); $('resume').onclick = () => { unlock(); pause(false); };
$('recal').onclick = () => { pose.calibrate(); pause(false); hint('對準好了', 2); };
$('quit').onclick = $('other').onclick = () => { game = null; paused = false; music(false); show('select'); };
const icon = () => { $('mute').innerHTML = `<svg viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3z"/>${muted ? '<path d="m16 9 6 6m0-6-6 6" stroke="#f0342c" stroke-width="2.6" stroke-linecap="round"/>' : '<path d="M16 8q3 4 0 8M19 5q5 7 0 14" fill="none" stroke="#1a1235" stroke-width="2.2" stroke-linecap="round"/>'}</svg>`; }; icon();
$('mute').onclick = () => { unlock(); toggleMute(); icon(); };
$('bSkill').onclick = () => { press.skill = true; }; $('bUlt').onclick = () => { press.ult = true; };
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!paused && !game?.over) pause(true); } else { if (pose.stream) pose.v.play().catch(() => {}); if (game) keepAwake(); } });

cv.addEventListener('pointerdown', e => { if (drag.on === null) { drag.on = e.pointerId; drag.x = e.clientX; drag.y = e.clientY; cv.setPointerCapture(e.pointerId); } });
cv.addEventListener('pointermove', e => { if (e.pointerId !== drag.on) return; const k = W / innerWidth * 1.35; drag.dx += (e.clientX - drag.x) * k; drag.dy += (e.clientY - drag.y) * k; drag.x = e.clientX; drag.y = e.clientY; });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (e.pointerId === drag.on) drag.on = null; });
addEventListener('keydown', e => { keys[e.code] = true; if (body.dataset.screen !== 'play') return; if (e.code === 'KeyJ') press.skill = true; if (e.code === 'KeyK') press.ult = true; if (/^Digit[1-5]$/.test(e.code)) press.swap = A.HEROES[e.code[5] - 1]; if (e.code === 'Escape' && !e.repeat) pause(!paused); });
addEventListener('keyup', e => { keys[e.code] = false; });
document.addEventListener('gesturestart', e => e.preventDefault());

function controls(dt) {
  const btn = { cross: press.skill, up: press.ult }; press.skill = press.ult = false;
  if (mode === 'cam') { const C = pose.ctl; return { x: C.x, y: C.y, arms: C.arms, aim: C.aim, hips: C.hips, cross: C.cross || btn.cross, up: C.up || btn.up }; }
  const kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), ky = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  // 拖曳量分幾格消化，飛起來比較滑順
  const f = Math.min(1, dt * 14), o = { auto: true, dx: drag.dx + kx * 460 * dt / f, dy: drag.dy + ky * 460 * dt / f, aim: [null, null], arms: [null, null], ...btn }; drag.dx *= 1 - f; drag.dy *= 1 - f; return o;
}

function result(g) {
  if (g !== game) return; pose.reset(); const first = localGet() || 0, best = Math.max(first, g.score); try { localStorage.setItem('sh-best', best); } catch { }
  $('rTitle').textContent = g.win ? '世界得救了！' : '差一點點！'; $('shotBox').hidden = !g.snap; if (g.snap) $('shot').src = g.snap;
  $('stats').innerHTML = [['分數', g.score], ['打倒怪物', g.kills], ['最高分', best]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('again').textContent = g.win ? '再玩一次' : '繼續這一關'; $('again').onclick = () => { unlock(); if (g.win) startGame(mode); else { g.revive(); show('play'); } }; show('result');
}
const localGet = () => { try { return +localStorage.getItem('sh-best'); } catch { return 0; } };

function snapshot() {
  // 只拍必殺技特寫那一格，照片留在頁面裡
  const s = document.createElement('canvas'), h = cv.height * .5, w = cv.width; s.width = 1000; s.height = 1000 * h / w; s.getContext('2d').drawImage(cv, 0, cv.height * .25, w, h, 0, 0, s.width, s.height); game.snap = s.toDataURL('image/jpeg', .88);
}

/* ---- 每一格 ---- */
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.045, (now - last) / 1000 || 0); last = now; T += dt; const scr = body.dataset.screen;
  if (pose.stream && (scr === 'calib' || scr === 'play')) pose.update(now);
  c.setTransform(K, 0, 0, K, 0, 0);
  if (scr === 'play' && game) {
    const lost = mode === 'cam' && !pose.visible && !game.over; $('lost').hidden = !lost || paused;
    if (!paused && !lost) { if (press.swap) { game.swap(press.swap); press.swap = null; } if (!swapped && !tipped && game.elapsed > 11) { tipped = true; hint(mode === 'cam' ? '雙手叉腰，變身成下一位英雄' : '點左邊的頭像，變身成別的英雄', 5); } game.update(dt, controls(dt)); if ((hintT -= dt) < 0) $('hint').classList.remove('on'); }
    game.draw(c);
    if (game.takeSnap && (game.cut ? game.cut.t > .6 : game.over)) { game.takeSnap = false; if (game.cut) snapshot(); }
    const sk = 100 - game.skill / 7 * 100; $('bSkill').style.setProperty('--v', sk); $('bUlt').style.setProperty('--v', game.energy); $('bSkill').classList.toggle('ready', sk >= 100 && !!game.fighting()); $('bUlt').classList.toggle('ready', game.energy >= 100);
    if (mode === 'cam') pose.drawPreview(mc, 240, 180, hero.acc);
    return;
  }
  if (scr === 'result' && game) { game.t += dt; game.draw(c); return; }
  A.drawScene(c, scene, W, H, T * 150, T);
  if (scr === 'title') {
    const wide = W > H, P = wide ? [[.13, .3, 1.25], [.87, .27, 1.15], [.12, .76, 1.2], [.88, .74, 1.3], [.5, .92, .62]] : [[.2, .16, 1], [.8, .14, 1], [.2, .84, 1.05], [.8, .85, 1.1], [.5, .87, .8]];
    [[.32, .13, 'bat'], [.68, .11, 'blob'], [.3, .93, 'shark'], [.7, .93, 'octo']].forEach(([x, y, m], i) => A.drawMonster(c, m, { x: W * x + Math.sin(T + i) * 20, y: H * y + Math.cos(T * 1.3 + i) * 12, t: T + i, pal: 0, dir: x < .5 ? -1 : 1, s: .85 }));
    A.HEROES.forEach((h, i) => { const [x, y, s] = P[i], d = x < .5 ? 1 : -1, a = d > 0 ? -.35 : Math.PI + .35, r = [[2.4, 2.1], [.7, 1]]; r[d > 0 ? 1 : 0] = [a, a]; if (d < 0) r[1] = [.7, 1]; A.drawHero(c, h, { x: W * x + Math.sin(T * .9 + i * 2) * 14, y: H * y + Math.sin(T * 1.7 + i) * 16, s, t: T + i, vx: d * .55, arms: r, mood: i % 2 ? 'joy' : 'fierce' }); });
  }
  if (scr === 'select') cards.forEach((k, i) => { const h = A.HEROES[i], on = h === hero, q = k.c; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, 400, 540); A.drawHero(q, h, { x: 200, y: 320 + Math.sin(T * 2.4 + i) * 10, s: on ? 1.62 : 1.5, t: T + i, vx: 0, rot: 0, arms: on ? [[2.5, -2.2], [-.7, -1.1]] : null, mood: on ? 'joy' : '' }); });
  if (scr === 'calib') tickCalib(dt);
}
requestAnimationFrame(frame);
if (location.hash === '#test') window.__t = { HEROES: A.HEROES, get game() { return game; }, pose, startGame, pick, tickCalib };
