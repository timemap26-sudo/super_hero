let ac, master, noise, timer, step = 0, next = 0, tense = false;
export let muted = false;
try { muted = localStorage.getItem('sh-mute') === '1'; } catch { }
export function unlock() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)(); const cp = ac.createDynamicsCompressor(); master = ac.createGain(); master.gain.value = muted ? 0 : .5; master.connect(cp).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume();
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : .5; try { localStorage.setItem('sh-mute', muted ? '1' : '0'); } catch { } return muted; }
function tone(f, f2, d, type, v, at = 0) { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d); }
function hiss(d, f, f2, v, at = 0, q = 1) { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b).connect(g).connect(master); s.start(t, Math.random() * .3, d); }
const lastAt = {};
export function sfx(n) {
  if (!ac || muted) return; const now = ac.currentTime; if (now - (lastAt[n] || 0) < .06) return; lastAt[n] = now;
  ({
    fire: () => { hiss(.18, 900, 300, .35); tone(320, 120, .15, 'triangle', .2); }, bolt: () => { hiss(.1, 5000, 2500, .22); tone(1500, 200, .1, 'sawtooth', .08); },
    ice: () => { tone(1800, 2600, .1, 'sine', .14); tone(2400, 1900, .12, 'triangle', .08, .03); }, rock: () => { tone(180, 60, .22, 'square', .2); hiss(.12, 500, 200, .3); }, star: () => { tone(900, 1700, .12, 'triangle', .14); },
    hit: () => { tone(260, 110, .08, 'square', .1); }, pop: () => { hiss(.22, 1600, 200, .5); tone(400, 60, .2, 'square', .16); }, hurt: () => { tone(420, 90, .35, 'sawtooth', .28); },
    pick: () => { [660, 880, 1320].forEach((f, i) => tone(f, f, .12, 'triangle', .2, i * .06)); }, skill: () => { tone(200, 1200, .4, 'sawtooth', .16); hiss(.4, 400, 4000, .3); },
    ult: () => { [220, 330, 440, 660].forEach((f, i) => tone(f, f * 1.5, .6, 'sawtooth', .12, i * .07)); hiss(.9, 200, 5000, .4); }, big: () => { hiss(.8, 700, 60, .9); tone(120, 30, .8, 'sine', .6); },
    warn: () => { for (let i = 0; i < 3; i++) tone(520, 390, .25, 'square', .14, i * .35); }, win: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, .22, 'square', .14, i * .13)); }, lose: () => { [392, 349, 311, 262].forEach((f, i) => tone(f, f, .3, 'triangle', .25, i * .22)); },
    ready: () => { tone(700, 700, .1, 'square', .12); tone(1050, 1050, .2, 'square', .12, .1); }, tick: () => tone(880, 880, .09, 'square', .12),
  })[n]?.();
}
const BASS = [45, 45, 57, 45, 41, 41, 53, 41, 48, 48, 60, 48, 43, 43, 55, 47], LEAD = [69, 0, 72, 76, 0, 77, 76, 72, 67, 0, 72, 76, 74, 0, 71, 67, 69, 72, 76, 81, 0, 77, 81, 77, 79, 76, 72, 0, 74, 71, 74, 79];
const mf = m => 440 * 2 ** ((m - 69) / 12);
export function music(on, boss = false) {
  tense = boss; if (!on) { clearInterval(timer); timer = 0; return; } if (timer || !ac) return; next = ac.currentTime + .05; step = 0;
  timer = setInterval(() => { if (ac.state !== 'running') return; if (next < ac.currentTime - .5) next = ac.currentTime; while (next < ac.currentTime + .2) { const at = next - ac.currentTime, up = tense ? 1 : 0, b = BASS[(step >> 1) % 16] + up * 1; tone(mf(b), mf(b), .13, 'square', .07, at); const l = LEAD[step % 32]; if (l && (step >> 5) % 2) tone(mf(l + up), mf(l + up), .16, 'triangle', .1, at); if (step % 4 === 0) tone(130, 40, .12, 'sine', .4, at); if (step % 4 === 2) hiss(.05, 7000, 6000, .1, at); if (step % 8 === 4) hiss(.12, 1800, 1200, .2, at); step++; next += tense ? .115 : .135; } }, 60);
}
