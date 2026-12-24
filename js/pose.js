// 鏡頭體感：MediaPipe Pose 全程在裝置上運算，影像不會上傳。
const { abs, atan2, hypot, max, min } = Math;
const lerp = (a, b, k) => a + (b - a) * k;

export class PoseInput {
  constructor(video) { this.v = video; this.lm = null; this.seenAt = 0; this.last = 0; this.frame = -1; this.center = null; this.reset(); }
  reset() { this.ctl = { x: 0, y: 0, arms: [null, null], aim: [null, null], cross: false, up: false, hips: false }; this.hold = { cross: 0, up: 0, hips: 0 }; this.armA = [[1.9, 1.7], [1.2, 1.4]]; }

  async openCamera() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no camera api'), { name: 'NotSupportedError' });
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
    this.v.srcObject = this.stream; await this.v.play();
  }
  async loadModel() {
    if (this.det) return;
    const { PoseLandmarker } = await import('../vendor/mediapipe/vision_bundle.mjs');
    const at = p => new URL(p, import.meta.url).href;
    const files = { wasmLoaderPath: at('../vendor/mediapipe/wasm/vision_wasm_internal.js'), wasmBinaryPath: at('../vendor/mediapipe/wasm/vision_wasm_internal.wasm') };
    const mk = delegate => PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: at('../models/pose_landmarker_lite.task'), delegate }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: .5, minTrackingConfidence: .5 });
    try { this.det = await mk('GPU'); } catch (e) { console.warn('GPU 不可用，改用 CPU', e); this.det = await mk('CPU'); }
  }
  stop() { this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; this.v.srcObject = null; this.lm = null; this.center = null; }
  get visible() { return !!this.lm && performance.now() - this.seenAt < 900; }

  update(now) {
    if (!this.det || !this.stream || this.v.readyState < 2 || now - this.last < 30 || this.v.currentTime === this.frame) return;
    const dt = min(.2, (now - this.last) / 1000); this.last = now; this.frame = this.v.currentTime;
    let r; try { r = this.det.detectForVideo(this.v, now); } catch (e) { console.warn(e); return; }
    if (r.landmarks[0]) this.feed(r.landmarks[0], dt);
  }

  // lm: 正規化座標（未鏡像）。轉成鏡像、以畫面高度為單位，左右就和玩家看到的一致。
  feed(raw, dt) {
    const asp = (this.v.videoWidth || 640) / (this.v.videoHeight || 480);
    const P = raw.map(p => ({ x: (1 - p.x) * asp, y: p.y, v: p.visibility ?? 1 }));
    if (P[11].v < .4 || P[12].v < .4 || P[0].v < .4) return;
    if (!this.lm) this.lm = P; else P.forEach((p, i) => { const q = this.lm[i], k = min(1, .35 + hypot(p.x - q.x, p.y - q.y) * 8); q.x = lerp(q.x, p.x, k); q.y = lerp(q.y, p.y, k); q.v = p.v; });
    this.seenAt = performance.now();
    const L = this.lm, A = [L[11], L[13], L[15]], B = [L[12], L[14], L[16]]; // A 在鏡像畫面左側
    const mid = { x: (A[0].x + B[0].x) / 2, y: (A[0].y + B[0].y) / 2 };
    // 側身時肩寬會縮，用鼻子到肩膀的距離當下限
    const sw = max(abs(A[0].x - B[0].x), abs(mid.y - L[0].y) * 1.1, .06); this.sw = this.sw ? lerp(this.sw, sw, .12) : sw;
    const S = this.sw, body = { x: (mid.x + L[0].x) / 2, y: (mid.y + L[0].y) / 2, s: S }; this.body = body;
    const C = this.ctl;
    if (this.center) {
      const dz = (v, d) => abs(v) < d ? 0 : v - Math.sign(v) * d;
      C.x = max(-1, min(1, dz((body.x - this.center.x) / this.center.s, .05) / .85));
      C.y = max(-1, min(1, dz((body.y - this.center.y) / this.center.s, .12) / .4));
    }
    [A, B].forEach(([s, e, w], i) => {
      const up = atan2(e.y - s.y, e.x - s.x), fo = atan2(w.y - e.y, w.x - e.x), ang = atan2(w.y - s.y, w.x - s.x);
      this.armA[i] = [turn(this.armA[i][0], up, .6), turn(this.armA[i][1], fo, .6)]; C.arms[i] = this.armA[i];
      const len = hypot(w.x - s.x, w.y - s.y), seg = hypot(e.x - s.x, e.y - s.y) + hypot(w.x - e.x, w.y - e.y);
      const on = C.aim[i] !== null, straight = len / (seg || 1);
      const ok = straight > (on ? .8 : .88) && len > S * (on ? .75 : .9) && Math.sin(ang) < (on ? .75 : .62) && w.v > .25;
      C.aim[i] = ok ? ang : null;
    });
    const [ls, , lw] = A, [rs, , rw] = B, head = L[0].y, lo = mid.y + S * 1.5;
    const crossed = lw.x > rw.x + S * .08 && min(lw.y, rw.y) > head - S * .2 && max(lw.y, rw.y) < lo && lw.x > ls.x && rw.x < rs.x;
    const both = lw.y < head - S * .25 && rw.y < head - S * .25;
    // 叉腰：兩邊手肘往外撐，手腕收回腰側
    const akimbo = [[A, -1], [B, 1]].every(([[s, e, w], d]) => (e.x - s.x) * d > S * .22 && (e.x - w.x) * d > S * .16 && e.y > s.y + S * .3 && w.y > e.y && w.y > s.y + S * .7 && w.y < s.y + S * 2) && rw.x - lw.x > S * .5;
    if (crossed || akimbo) C.aim = [null, null];
    this.hold.cross = crossed ? this.hold.cross + dt : 0; this.hold.up = both ? this.hold.up + dt : 0;
    this.hold.hips = akimbo ? this.hold.hips + dt : 0; C.hips = this.hold.hips > .4; C.cross = this.hold.cross > .15; C.up = this.hold.up > .22;
    // 臉的位置，給英雄頭盔用（影片像素座標）
    const h = this.v.videoHeight || 480, eye = { x: (L[2].x + L[5].x) / 2, y: (L[2].y + L[5].y) / 2 }, mo = { x: (L[9].x + L[10].x) / 2, y: (L[9].y + L[10].y) / 2 };
    const r = max(hypot(eye.x - mo.x, eye.y - mo.y) * 1.75, abs(L[7].x - L[8].x) * .6), f = { x: eye.x * .45 + mo.x * .55, y: eye.y * .55 + mo.y * .45, r };
    const g = this.face; this.face = g ? { x: lerp(g.x, f.x * h, .6), y: lerp(g.y, f.y * h, .6), r: lerp(g.r, f.r * h, .25) } : { x: f.x * h, y: f.y * h, r: f.r * h };
  }
  calibrate() { if (this.body) this.center = { ...this.body }; }

  drawFace = (c, rx, ry) => {
    if (!this.stream || !this.face || !this.lm) return false;
    const { x, y, r } = this.face, k = ry / r, w = this.v.videoWidth, h = this.v.videoHeight;
    c.save(); c.scale(-k, k); c.translate(-(w - x), -y); c.drawImage(this.v, 0, 0, w, h); c.restore(); return true;
  };
  drawPreview(c, W, H, col) {
    const w = this.v.videoWidth, h = this.v.videoHeight; if (!w) return;
    const k = max(W / w, H / h), ox = (W - w * k) / 2, oy = (H - h * k) / 2;
    c.save(); c.translate(W, 0); c.scale(-1, 1); c.drawImage(this.v, ox, oy, w * k, h * k); c.restore();
    if (!this.visible) return;
    const q = i => [ox + this.lm[i].x * h * k, oy + this.lm[i].y * h * k];
    c.lineCap = c.lineJoin = 'round';
    for (const [lw, s] of [[W * .045, '#1a1235'], [W * .022, col]]) { c.lineWidth = lw; c.strokeStyle = s; c.beginPath(); for (const ch of [[15, 13, 11, 12, 14, 16]]) ch.forEach((i, n) => c[n ? 'lineTo' : 'moveTo'](...q(i))); c.stroke(); }
    c.fillStyle = '#fff'; for (const i of [15, 16]) { c.beginPath(); c.arc(...q(i), W * .035, 0, 7); c.fill(); }
  }
}
function turn(a, b, k) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; }
