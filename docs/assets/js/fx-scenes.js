// 理高緒管理顧問｜各區塊的即時 3D 動畫場景。每個場景回傳每格更新函式；配色由 fx.js 依明暗模式套用。
import * as THREE from 'three'

const TAU = Math.PI * 2
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const P3 = (list) => list.flatMap((p) => [p.x, p.y, p.z])
const ring = (r, n, y = 0) => { const a = []; for (let i = 0; i <= n; i++) { const t = (i / n) * TAU; a.push(Math.cos(t) * r, y, Math.sin(t) * r) } return a }
const ringPts = (r, n, y = 0) => { const a = []; for (let i = 0; i < n; i++) { const t = (i / n) * TAU; a.push(Math.cos(t) * r, y, Math.sin(t) * r) } return a }
const ringSeg = (r, n, y = 0) => { const a = []; for (let i = 0; i < n; i++) { const t = (i / n) * TAU, u = ((i + 1) / n) * TAU; a.push(Math.cos(t) * r, y, Math.sin(t) * r, Math.cos(u) * r, y, Math.sin(u) * r) } return a }
const fib = (n, r, c = [0, 0, 0]) => { const a = []; for (let i = 0; i < n; i++) { const y = 1 - ((i + 0.5) / n) * 2, q = Math.sqrt(1 - y * y), t = i * 2.399963; a.push(c[0] + Math.cos(t) * q * r, c[1] + y * r, c[2] + Math.sin(t) * q * r) } return a }
const ticks = (r, n, s, l, every = 6, y = 0) => { const a = []; for (let i = 0; i < n; i++) { const t = (i / n) * TAU, q = i % every ? s : l; a.push(Math.cos(t) * r, y, Math.sin(t) * r, Math.cos(t) * (r + q), y, Math.sin(t) * (r + q)) } return a }
const gridPts = (x0, x1, z0, z1, st, y = 0) => { const a = []; for (let x = x0; x <= x1 + 1e-6; x += st) for (let z = z0; z <= z1 + 1e-6; z += st) a.push(x, y, z); return a }
const gridSeg = (x0, x1, z0, z1, st, y = 0) => { const a = []; for (let x = x0; x <= x1 + 1e-6; x += st) a.push(x, y, z0, x, y, z1); for (let z = z0; z <= z1 + 1e-6; z += st) a.push(x0, y, z, x1, y, z); return a }
const BOX = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)).attributes.position.array
const box = (K, p = {}) => { const b = K.seg(Array.from(BOX), p); return b }
const rect = (w, h) => [-w / 2, -h / 2, 0, w / 2, -h / 2, 0, w / 2, h / 2, 0, -w / 2, h / 2, 0, -w / 2, -h / 2, 0]
const arc = (a, b, lift) => { const m = a.clone().add(b).multiplyScalar(0.5); m.y += lift; return new THREE.QuadraticBezierCurve3(a.clone(), m, b.clone()) }
// 折線改為圓角轉彎，避免生硬的直角
const route = (...pts) => {
  const c = new THREE.CurvePath(), R = 0.22; let cur = pts[0].clone()
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = pts[i - 1], b = pts[i + 1], da = p.distanceTo(a), db = p.distanceTo(b), r = Math.min(R, da / 2, db / 2)
    if (r < 1e-3) continue
    const p0 = p.clone().addScaledVector(a.clone().sub(p).normalize(), r), p1 = p.clone().addScaledVector(b.clone().sub(p).normalize(), r)
    if (cur.distanceTo(p0) > 1e-4) c.add(new THREE.LineCurve3(cur, p0.clone()))
    c.add(new THREE.QuadraticBezierCurve3(p0, p.clone(), p1)); cur = p1
  }
  c.add(new THREE.LineCurve3(cur, pts[pts.length - 1].clone())); return c
}
const dashC = (K, c, p = {}, n = 64) => K.dash(P3(c.getPoints(n)), p)
const pulse = (t, period, ph = 0) => (((t + ph) % period) + period) % period / period

export const SCENES = {}
const S = SCENES

// ========== 六項服務 ==========
// 01 轉型健檢：掃描中的球體與取樣點
S.diagnosis = (K) => {
  K.extent = 2.35
  const g = K.group(); g.rotation.x = 0.3
  const R = 1.5, a = []
  for (let k = 1; k < 12; k++) { const ph = (k / 12) * Math.PI, y = R * Math.cos(ph), rr = R * Math.sin(ph), n = Math.round(rr * 92); for (let i = 0; i < n; i++) { const t = (i / n) * TAU; a.push(Math.cos(t) * rr, y, Math.sin(t) * rr) } }
  K.pts(a, { parent: g, size: 1.9, a: 0.8 })
  const mer = []; for (let m = 0; m < 8; m++) { const t = (m / 8) * Math.PI; for (let i = 0; i < 40; i++) { const p1 = (i / 40) * Math.PI, p2 = ((i + 1) / 40) * Math.PI; mer.push(Math.cos(t) * R * Math.sin(p1), R * Math.cos(p1), Math.sin(t) * R * Math.sin(p1), Math.cos(t) * R * Math.sin(p2), R * Math.cos(p2), Math.sin(t) * R * Math.sin(p2)) } }
  K.seg(mer, { parent: g, col: 'g2', a: 0.15 })
  const scan = K.group(g)
  K.dash(ring(1, 150), { parent: scan, col: 'g1', a: 0.95, w: 1.7, ds: 0.05, gs: 0.03, sp: 0.4 })
  const disc = []; for (let i = 0; i < 380; i++) { const t = K.rnd() * TAU, r = Math.sqrt(K.rnd()); disc.push(Math.cos(t) * r, 0, Math.sin(t) * r) }
  K.pts(disc, { parent: scan, size: 1.5, a: 0.45, cols: ['g1', 'g1', 'g2'] })
  const hits = fib(52, R), hp = K.pts(hits, { parent: g, size: 7, s: () => 0.2, c: () => 0.5, cols: ['hot', 'g1', 'g1'], jit: 0 }), hd = hp.geometry.attributes.aD
  K.dash(ring(2.12, 220), { parent: g, col: 'g3', a: 0.5, ds: 0.02, gs: 0.06, w: 1, sp: 0.05 })
  const tk = K.seg(ticks(1.95, 120, 0.05, 0.13, 10), { parent: g, col: 'g1', a: 0.3 })
  return (t) => {
    const y = Math.sin(t * 0.55) * 1.35, rr = Math.sqrt(Math.max(0, R * R - y * y)) * 1.08 + 0.03
    scan.position.y = y; scan.scale.set(rr, 1, rr)
    for (let i = 0; i < 52; i++) { const d = Math.abs(hits[i * 3 + 1] - y), on = Math.max(0, 1 - d * 3); hd.array[i * 4 + 1] = 0.22 + on * 1.1; hd.array[i * 4] = on > 0.2 ? 0 : 0.5 }
    hd.needsUpdate = true; g.rotation.y = t * 0.12; tk.rotation.y = -t * 0.05
  }
}

// 02 流程盤點與藍圖：四層網格與跨層路線
S.blueprint = (K) => {
  K.extent = 2.45
  const g = K.group(); g.rotation.set(0.62, 0.6, 0)
  const layers = [], s = 1.25
  for (let L = 0; L < 4; L++) {
    const lg = K.group(g), a = []; layers.push(lg)
    for (let k = 0; k < 7; k++) { const v = -s + (k * s) / 3; for (let i = 0; i < 34; i++) { const u = -s + (i / 33) * 2 * s; a.push(v, 0, u, u, 0, v) } }
    K.pts(a, { parent: lg, size: 1.4, a: 0.62, cols: L === 3 ? ['g1', 'g1', 'g2'] : ['g2', 'g3', 'g2'] })
    K.dash([-s, 0, -s, s, 0, -s, s, 0, s, -s, 0, s, -s, 0, -s], { parent: lg, col: L === 3 ? 'g1' : 'g2', a: 0.85, w: 1.2, ds: 0.1, gs: 0.06, sp: 0.18 * (L % 2 ? 1 : -1) })
    const bl = []; for (let b = 0; b < 3; b++) { const x = -s + 0.25 + K.rnd() * 1.6, z = -s + 0.25 + K.rnd() * 1.6, w = 0.32 + K.rnd() * 0.3; bl.push(x, 0, z, x + w, 0, z, x + w, 0, z, x + w, 0, z + w, x + w, 0, z + w, x, 0, z + w, x, 0, z + w, x, 0, z) }
    K.seg(bl, { parent: lg, col: 'g1', a: 0.55 })
  }
  const path = new THREE.CatmullRomCurve3([V(-1, -1.35, -0.8), V(-0.25, -0.45, -0.2), V(0.5, 0.45, 0.35), V(1, 1.35, 0.9)])
  dashC(K, path, { parent: g, col: 'hot', a: 0.9, w: 1.4, ds: 0.06, gs: 0.05, sp: 0.5 })
  const pk = K.packets([path], 3, { parent: g, size: 6, speed: 0.16, cols: ['hot', 'hot', 'g1'], c: () => 0 })
  const ver = []; [[-s, -s], [s, -s], [s, s], [-s, s]].forEach(([x, z]) => ver.push(x, -1.4, z, x, 1.4, z)); K.seg(ver, { parent: g, col: 'g2', a: 0.18 })
  return (t) => { layers.forEach((lg, L) => { lg.position.y = (L - 1.5) * (0.88 + 0.08 * Math.sin(t * 0.8)) }); pk.userData.run(t); g.rotation.y = 0.6 + Math.sin(t * 0.2) * 0.35 }
}

// 03 ERP 與系統整合：模組方塊與資料匯流
S.erp = (K) => {
  K.extent = 2.7
  const g = K.group(); g.rotation.set(0.58, 0.78, 0)
  const mods = []
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const c = i === 1 && j === 1, x = (i - 1) * 1.25, z = (j - 1) * 1.25, hgt = 0.35 + ((i * 7 + j * 3) % 5) * 0.17 + (c ? 0.55 : 0)
    const m = box(K, { parent: g, col: c ? 'g1' : 'g2', a: c ? 0.95 : 0.5 }); m.scale.set(0.8, hgt, 0.8)
    const top = gridPts(-0.33, 0.33, -0.33, 0.33, 0.132), tp = K.pts(top, { parent: g, size: c ? 2.2 : 1.6, a: 0.85, cols: c ? ['g1', 'g1', 'g3'] : ['g2', 'g3', 'g1'] }); tp.position.set(x, 0, z)
    mods.push({ m, tp, x, z, hgt, ph: K.rnd() * 6 })
  }
  K.seg(gridSeg(-2.2, 2.2, -2.2, 2.2, 0.55, -0.6), { parent: g, col: 'g2', a: 0.12 })
  const c0 = V(0, -0.6, 0), curves = mods.filter((_, k) => k !== 4).map(({ x, z }) => route(c0, V(x, -0.6, 0), V(x, -0.6, z)))
  curves.forEach((c) => dashC(K, c, { parent: g, col: 'g1', a: 0.6, w: 1.2, ds: 0.07, gs: 0.07, sp: 0.3 }, 24))
  const pk = K.packets(curves, 2, { parent: g, size: 5.5, speed: 0.3, back: true })
  return (t) => {
    mods.forEach((o) => { const h = o.hgt * (1 + 0.07 * Math.sin(t * 1.3 + o.ph)); o.m.scale.y = h; o.m.position.set(o.x, h / 2 - 0.6, o.z); o.tp.position.y = h - 0.6 })
    pk.userData.run(t); g.rotation.y = 0.78 + Math.sin(t * 0.18) * 0.25
  }
}

// 04 AI 應用導入：環結光流與神經節點
const knotP = (u, o = new THREE.Vector3()) => { const q = Math.cos(3 * u) + 2.2; return o.set(q * Math.cos(2 * u) * 0.62, q * Math.sin(2 * u) * 0.62, -Math.sin(3 * u) * 0.62) }
class KnotCurve extends THREE.Curve { getPoint(u, o = new THREE.Vector3()) { return knotP(u * TAU, o) } }
S.ai = (K) => {
  K.extent = 2.35
  const g = K.group(), curve = new KnotCurve(), a = [], n = 2600, v = new THREE.Vector3()
  for (let i = 0; i < n; i++) { knotP((i / n) * TAU, v); const r = 0.2 * Math.cbrt(K.rnd()), th = K.rnd() * TAU, ph = Math.acos(2 * K.rnd() - 1); a.push(v.x + r * Math.sin(ph) * Math.cos(th), v.y + r * Math.cos(ph), v.z + r * Math.sin(ph) * Math.sin(th)) }
  K.pts(a, { parent: g, size: 1.8, a: 0.72, c: (i) => ((i / n) * 3) % 1 })
  dashC(K, curve, { parent: g, col: 'g1', a: 0.9, w: 1.5, ds: 0.18, gs: 0.12, sp: 0.6 }, 420)
  const pk = K.packets([curve], 14, { parent: g, size: 6, speed: 0.06 })
  const nodes = fib(14, 2.3), ln = []
  for (let i = 0; i < 14; i++) { knotP((i / 14) * TAU, v); ln.push(nodes[i * 3], nodes[i * 3 + 1], nodes[i * 3 + 2], v.x, v.y, v.z) }
  K.pts(nodes, { parent: g, size: 6, s: () => 1, c: () => 0.6, jit: 0 }); K.soft(ln, { parent: g, col: 'g3', a: 0.3, bend: 0.1, n: 10 })
  return (t) => { pk.userData.run(t); g.rotation.y = t * 0.15; g.rotation.x = Math.sin(t * 0.2) * 0.3 }
}

// 05 人才培訓：逐層點亮的階梯環與上升螺旋
S.training = (K) => {
  K.extent = 2.3
  const g = K.group(); g.rotation.x = 0.38
  const lv = []
  for (let L = 0; L < 5; L++) {
    const y = -1.25 + L * 0.62, r = 1.9 - L * 0.33
    K.pts(ringPts(r, Math.round(r * 120), y), { parent: g, size: 1.8, a: 0.75 })
    lv.push(K.dash(ring(r, 160, y), { parent: g, col: 'g1', a: 0.95, w: 1.5, ds: 0.26, gs: 0.12, sp: 0.3 * (L % 2 ? 1 : -1) }))
  }
  const sp = new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => { const u = i / 59, y = -1.25 + u * 2.5, r = 1.9 - u * 1.32, a = u * TAU * 3; return V(Math.cos(a) * r, y, Math.sin(a) * r) }))
  dashC(K, sp, { parent: g, col: 'g3', a: 0.5, w: 1, ds: 0.05, gs: 0.08, sp: 0.3 }, 260)
  const pk = K.packets([sp], 8, { parent: g, size: 6, speed: 0.07, cols: ['hot', 'g1', 'g1'], c: () => 0 })
  return (t) => { const lit = (t * 0.55) % 6.2; lv.forEach((d, L) => K.fade(d, lit > L ? 1 : 0.18)); pk.userData.run(t); g.rotation.y = t * 0.1 }
}

// 06 AI 治理：多面體護盾守住核心
S.governance = (K) => {
  K.extent = 2.6
  const g = K.group(), geo = new THREE.IcosahedronGeometry(1.7, 1)
  const shell = K.seg(Array.from(new THREE.EdgesGeometry(geo).attributes.position.array), { parent: g, col: 'g2', a: 0.45 })
  const vs = geo.attributes.position.array, uniq = new Map(); for (let i = 0; i < vs.length; i += 3) uniq.set(vs.slice(i, i + 3).map((x) => x.toFixed(3)).join(), [vs[i], vs[i + 1], vs[i + 2]])
  const vp = K.pts([...uniq.values()].flat(), { parent: g, size: 4.5, s: () => 1, c: () => 0.2, jit: 0 })
  K.pts(fib(760, 0.62), { parent: g, size: 2, cols: ['ok', 'g1', 'g1'], a: 0.9 })
  const eq = K.dash(ring(2.15, 200), { parent: g, col: 'g1', a: 0.7, w: 1.2, ds: 0.3, gs: 0.1, sp: 0.2 }); eq.rotation.z = 0.35
  const M = 240, ps = new Float32Array(M * 3), dir = fib(M, 1), ph = Array.from({ length: M }, () => K.rnd() * TAU), sd = Array.from({ length: M }, () => 0.35 + K.rnd() * 0.4)
  const out = K.pts(ps, { parent: g, size: 2.6, cols: ['hot', 'g3', 'g3'], c: (i) => (i % 6 === 0 ? 0 : 0.8), jit: 0 })
  return (t) => {
    for (let i = 0; i < M; i++) { const r = 1.8 + 1.05 * Math.abs(Math.sin(t * sd[i] + ph[i])); ps[i * 3] = dir[i * 3] * r; ps[i * 3 + 1] = dir[i * 3 + 1] * r; ps[i * 3 + 2] = dir[i * 3 + 2] * r }
    out.geometry.attributes.position.needsUpdate = true; g.rotation.y = t * 0.1; shell.rotation.y = vp.rotation.y = -t * 0.04
  }
}

// ========== 內頁主視覺 ==========
// 服務：六顆衛星繞行核心
S.orbit6 = (K) => {
  K.extent = 2.95
  const g = K.group(); g.rotation.x = 0.36
  K.pts(fib(900, 0.68), { parent: g, size: 2.1, a: 0.9 })
  K.pts([0, 0, 0], { parent: g, glow: true, size: 120, a: 0.45, la: 0.3, s: () => 1, c: () => 0.5, jit: 0 })
  const sats = [], cols = ['g1', 'g2', 'g3']
  for (let k = 0; k < 6; k++) {
    const r = 1.25 + k * 0.29, tilt = (k - 2.5) * 0.15, og = K.group(g); og.rotation.z = tilt
    K.dash(ring(r, 180), { parent: og, col: cols[k % 3], a: 0.45, w: 1, ds: 0.06, gs: 0.09, sp: 0.06 })
    const sg = K.group(og); K.pts(fib(80, 0.13), { parent: sg, size: 2.6, s: () => 1, cols: [cols[k % 3], 'g1', 'g3'], c: () => 0, jit: 0 })
    sats.push({ sg, r, tilt, sp: 0.34 - k * 0.035, ph: k * 1.3 })
  }
  const ln = K.seg(new Array(36).fill(0), { parent: g, col: 'g1', a: 0.1 }), arr = ln.geometry.attributes.position.array
  return (t) => {
    sats.forEach((s, k) => { const a = t * s.sp + s.ph, x = Math.cos(a) * s.r, z = Math.sin(a) * s.r; s.sg.position.set(x, 0, z); arr[k * 6 + 3] = x * Math.cos(s.tilt); arr[k * 6 + 4] = x * Math.sin(s.tilt); arr[k * 6 + 5] = z })
    ln.geometry.attributes.position.needsUpdate = true; g.rotation.y = t * 0.05
  }
}

// 流程：沿上升路徑前進的五個階段節點
S.path = (K) => {
  K.extent = 3.1
  const g = K.group(); g.rotation.set(0.5, -0.3, 0)
  const P = [V(-2.8, -0.7, 0.4), V(-1.4, 0, -0.5), V(0, -0.15, 0.5), V(1.4, 0.45, -0.4), V(2.8, 0.95, 0.3)], c = new THREE.CatmullRomCurve3(P)
  dashC(K, c, { parent: g, col: 'g1', a: 0.95, w: 1.7, ds: 0.14, gs: 0.08, sp: 0.45 }, 220)
  K.pts(P3(c.getPoints(700)), { parent: g, size: 1.5, a: 0.55, jit: 0.05 })
  const pk = K.packets([c], 4, { parent: g, size: 7, speed: 0.08 })
  K.pts(gridPts(-3.4, 3.4, -1.6, 1.6, 0.24, -1.3), { parent: g, size: 1.2, a: 0.35, la: 0.6, cols: ['g2', 'g2', 'g3'] })
  const nodes = P.map((p, k) => { const og = K.group(g); og.position.copy(p); K.dash(ring(0.3, 64), { parent: og, col: 'g2', a: 0.85, w: 1.3, ds: 0.05, gs: 0.04, sp: 0.2 }); K.pts(fib(60, 0.09), { parent: og, size: 3, s: () => 1, c: () => 0.1, jit: 0 }); const pr = K.line(ring(0.3, 64), { parent: og, col: 'g1', a: 0.8 }); K.seg([0, 0, 0, 0, -1.3 - p.y, 0], { parent: og, col: 'g2', a: 0.25 }); return pr })
  return (t) => {
    const act = Math.floor(t * 0.55) % 5, q = pulse(t * 0.55, 1)
    nodes.forEach((pr, k) => { const on = k === act; pr.scale.setScalar(on ? 1 + q * 1.8 : 1); K.fade(pr, on ? 1 - q : 0) })
    pk.userData.run(t); g.rotation.y = -0.3 + Math.sin(t * 0.15) * 0.18
  }
}

// 應用情境：四個產業聚落彼此交換資料
S.clusters = (K) => {
  K.extent = 2.9
  const g = K.group(); g.rotation.x = 0.46
  const C = [V(-1.9, 0, 0), V(0, 0, -1.45), V(1.9, 0, 0), V(0, 0, 1.45)], parts = []
  const a0 = []; for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) for (let z = 0; z < 4; z++) a0.push(C[0].x - 0.27 + x * 0.18, -0.2 + y * 0.18, C[0].z - 0.27 + z * 0.18)
  parts.push(K.pts(a0, { parent: g, size: 2.4, cols: ['g1', 'g2', 'g1'] }))
  const r1 = K.group(g); r1.position.copy(C[1]); K.pts(ringPts(0.5, 90), { parent: r1, size: 2.2, cols: ['g2', 'g3', 'g2'] }); K.dash(ring(0.68, 90), { parent: r1, col: 'g2', a: 0.7, ds: 0.05, gs: 0.05, sp: 0.2 }); parts.push(r1)
  const a2 = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const h = 0.25 + ((i * 5 + j * 3) % 4) * 0.18; for (let k = 0; k <= h / 0.06; k++) a2.push(C[2].x - 0.3 + i * 0.3, -0.25 + k * 0.06, C[2].z - 0.3 + j * 0.3) }
  parts.push(K.pts(a2, { parent: g, size: 2.4, cols: ['g3', 'g1', 'g3'] }))
  const sh = K.group(g); sh.position.copy(C[3]); for (let k = 0; k < 3; k++) { const l = K.line(rect(0.62, 0.8), { parent: sh, col: 'g1', a: 0.7 - k * 0.15 }); l.position.set(k * 0.08, k * 0.06, -k * 0.08); l.rotation.x = -0.4 }
  K.pts(gridPts(-0.22, 0.22, -0.3, 0.3, 0.075), { parent: sh, size: 1.4, a: 0.7 }); parts.push(sh)
  const pairs = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]], curves = pairs.map(([a, b], i) => arc(C[a], C[b], i > 3 ? 1.35 : 0.8))
  curves.forEach((c, i) => dashC(K, c, { parent: g, col: i > 3 ? 'g3' : 'g1', a: 0.55, w: 1.1, ds: 0.06, gs: 0.07, sp: 0.25 }, 48))
  const pk = K.packets(curves, 2, { parent: g, size: 5.5, speed: 0.2, vary: true, back: true })
  K.pts(gridPts(-2.6, 2.6, -2, 2, 0.26, -0.45), { parent: g, size: 1.1, a: 0.3, la: 0.6, cols: ['g2', 'g2', 'g3'] })
  return (t) => { parts.forEach((p, i) => { p.position.y = Math.sin(t * 0.8 + i) * 0.06 }); r1.rotation.y = t * 0.4; pk.userData.run(t); g.rotation.y = t * 0.06 }
}

// 自評：五個面向的雷達，數值持續變化
S.radar = (K) => {
  K.extent = 3
  const g = K.group(); g.rotation.x = -0.12
  const pt = (R, k) => { const a = -Math.PI / 2 + (k / 5) * TAU; return [Math.cos(a) * R, -Math.sin(a) * R, 0] }
  const web = []; for (let L = 1; L <= 4; L++) for (let k = 0; k < 5; k++) web.push(...pt(L * 0.5, k), ...pt(L * 0.5, k + 1)); for (let k = 0; k < 5; k++) web.push(0, 0, 0, ...pt(2, k))
  K.seg(web, { parent: g, col: 'g2', a: 0.32 })
  const wp = []; for (let L = 1; L <= 4; L++) for (let k = 0; k < 5; k++) for (let i = 0; i < 26; i++) { const a = pt(L * 0.5, k), b = pt(L * 0.5, k + 1), u = i / 26; wp.push(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 0) }
  K.pts(wp, { parent: g, size: 1.4, a: 0.55 })
  const poly = K.dash(new Array(18).fill(0), { parent: g, dash: false, col: 'g1', a: 1, w: 2 })
  const F = 520, fill = new Float32Array(F * 3), smp = Array.from({ length: F }, () => { let u = K.rnd(), v = K.rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v } return [(K.rnd() * 5) | 0, u, v] })
  const fp = K.pts(fill, { parent: g, size: 1.7, a: 0.7, cols: ['g1', 'g3', 'g2'] })
  const vtx = new Float32Array(15), vp = K.pts(vtx, { parent: g, size: 7, s: () => 1, c: () => 0.1, jit: 0 })
  const tk = K.seg(ticks(2.2, 100, 0.05, 0.13, 10), { parent: g, col: 'g1', a: 0.32 }); tk.rotation.x = Math.PI / 2
  K.dash(ring(2.45, 200), { parent: g, col: 'g3', a: 0.45, ds: 0.03, gs: 0.07, sp: 0.06 }).rotation.x = Math.PI / 2
  const val = (k, t) => 0.48 + 0.34 * (0.5 + 0.5 * Math.sin(t * 0.45 + k * 1.9)) + 0.12 * Math.sin(t * 0.9 + k)
  return (t) => {
    const p = []; for (let k = 0; k <= 5; k++) { const q = pt(2 * val(k % 5, t), k); p.push(q[0], q[1], 0.02); if (k < 5) vtx.set(q, k * 3) }
    K.setDash(poly, p); vp.geometry.attributes.position.needsUpdate = true
    for (let i = 0; i < F; i++) { const [k, u, v] = smp[i], a = pt(2 * val(k, t), k), b = pt(2 * val((k + 1) % 5, t), k + 1); fill[i * 3] = a[0] * u + b[0] * v; fill[i * 3 + 1] = a[1] * u + b[1] * v; fill[i * 3 + 2] = 0 }
    fp.geometry.attributes.position.needsUpdate = true
    g.rotation.y = Math.sin(t * 0.25) * 0.38; tk.rotation.y = t * 0.05
  }
}

// 關於：經營數字的層疊走勢
S.ridges = (K) => {
  K.extent = 3.1
  const g = K.group(); g.rotation.x = 0.42
  const L = 16, M = 130, lines = []
  for (let l = 0; l < L; l++) { const arr = new Float32Array(M * 3); for (let i = 0; i < M; i++) { arr[i * 3] = -3.2 + (i / (M - 1)) * 6.4; arr[i * 3 + 2] = -2 + l * 0.25 } lines.push(K.line(arr, { parent: g, col: l === L - 1 ? 'g1' : l % 3 === 0 ? 'g3' : 'g2', a: 0.12 + 0.6 * (l / L) })) }
  const front = K.dash(new Array(M * 3).fill(0), { parent: g, dash: false, col: 'g1', a: 1, w: 1.8 })
  const cur = K.dash([0, -0.6, 1.75, 0, 1.4, 1.75], { parent: g, col: 'hot', a: 0.9, w: 1.2, ds: 0.05, gs: 0.05, sp: 0.2 })
  const dot = K.pts([0, 0, 1.75], { parent: g, size: 9, s: () => 1, c: () => 0, cols: ['hot', 'g1', 'g1'], jit: 0 })
  K.pts(gridPts(-3.2, 3.2, -2, 1.75, 0.25, -0.62), { parent: g, size: 1, a: 0.3, la: 0.6, cols: ['g2', 'g2', 'g3'] })
  const f = (x, l, t) => 0.5 * Math.exp(-((x - 1.7 * Math.sin(t * 0.25 + l * 0.35)) ** 2) * 1.1) + 0.18 * Math.sin(x * 2.1 + t * 0.8 + l * 0.7) + 0.09 * Math.sin(x * 5.1 - t * 1.2 + l)
  return (t) => {
    lines.forEach((ln, l) => { const a = ln.geometry.attributes.position.array; for (let i = 0; i < M; i++) a[i * 3 + 1] = f(a[i * 3], l, t); ln.geometry.attributes.position.needsUpdate = true })
    const fa = lines[L - 1].geometry.attributes.position.array, fr = []; for (let i = 0; i < M; i++) fr.push(fa[i * 3], fa[i * 3 + 1] + 0.004, fa[i * 3 + 2]); K.setDash(front, fr)
    const x = -3 + pulse(t, 14) * 6; cur.position.x = x; dot.position.set(x, f(x, L - 1, t), 0)
    g.rotation.y = Math.sin(t * 0.12) * 0.2
  }
}

// 聯絡：兩端節點互送訊號
S.ripple = (K) => {
  K.extent = 2.9
  const g = K.group(); g.rotation.x = 0.52
  const A = V(-1.85, 0, 0), B = V(1.85, 0, 0)
  K.pts(fib(520, 0.42, [A.x, 0, 0]), { parent: g, size: 2, cols: ['g2', 'g2', 'g3'] }); K.pts(fib(520, 0.42, [B.x, 0, 0]), { parent: g, size: 2, cols: ['g1', 'g1', 'g2'] })
  const rip = []; [A, B].forEach((c, s) => { for (let k = 0; k < 4; k++) { const l = K.line(ring(1, 96), { parent: g, col: s ? 'g1' : 'g2', a: 0.7 }); l.position.copy(c); rip.push({ l, k, s }) } })
  const curves = [0.7, 1.05, 1.4].map((h) => arc(A, B, h))
  curves.forEach((c, i) => dashC(K, c, { parent: g, col: i === 1 ? 'g1' : 'g3', a: 0.65, w: 1.2, ds: 0.06, gs: 0.06, sp: 0.3 }, 60))
  const pk = K.packets(curves, 3, { parent: g, size: 6, speed: 0.18, back: true, vary: true })
  K.pts(gridPts(-3.2, 3.2, -1.6, 1.6, 0.22, -0.5), { parent: g, size: 1.1, a: 0.3, la: 0.6, cols: ['g2', 'g2', 'g3'] })
  return (t) => { rip.forEach(({ l, k, s }) => { const q = pulse(t * 0.4 + s * 0.5, 1, k * 0.25); l.scale.setScalar(0.45 + q * 1.3); K.fade(l, (1 - q) * 0.9) }); pk.userData.run(t); g.rotation.y = Math.sin(t * 0.15) * 0.22 }
}

// 情境分段：各處資料匯入同一個資料庫
S.datahub = (K) => {
  K.extent = 2.8
  const g = K.group(); g.rotation.x = 0.42
  const disc = []; for (let d = 0; d < 3; d++) { const y = -0.55 + d * 0.48; K.pts(ringPts(0.72, 150, y), { parent: g, size: 2, a: 0.85 }); disc.push(K.dash(ring(0.72, 100, y), { parent: g, col: 'g1', a: 0.85, w: 1.4, ds: 0.08, gs: 0.05, sp: 0.25 * (d % 2 ? 1 : -1) })) }
  const ed = []; for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; ed.push(Math.cos(a) * 0.72, -0.55, Math.sin(a) * 0.72, Math.cos(a) * 0.72, 0.41, Math.sin(a) * 0.72) } K.seg(ed, { parent: g, col: 'g2', a: 0.3 })
  K.pts([0, 0.05, 0], { parent: g, glow: true, size: 90, a: 0.4, la: 0.25, s: () => 1, c: () => 0.5, jit: 0 })
  const src = [], curves = []
  for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + 0.2, r = 2.3 + (k % 3) * 0.25, y = -0.6 + ((k * 5) % 7) * 0.22, p = V(Math.cos(a) * r, y, Math.sin(a) * r); const b = box(K, { parent: g, col: k % 3 === 0 ? 'g3' : 'g2', a: 0.6 }); b.scale.setScalar(0.26); b.position.copy(p); src.push(b); curves.push(arc(p, V(0, 0.45, 0), 0.9)) }
  curves.forEach((c) => dashC(K, c, { parent: g, col: 'g2', a: 0.35, w: 1, ds: 0.04, gs: 0.07, sp: 0.2 }, 40))
  const pk = K.packets(curves, 2, { parent: g, size: 5.5, speed: 0.24, vary: true })
  return (t) => { src.forEach((b, k) => { b.rotation.set(t * 0.4 + k, t * 0.3, 0) }); pk.userData.run(t); g.rotation.y = t * 0.06 }
}

// 關於分段：財務走勢立體圖
S.ledger = (K) => {
  K.extent = 2.8
  const g = K.group(); g.rotation.set(0.32, -0.45, 0)
  const M = 26, xs = (i) => -2.4 + (i / (M - 1)) * 4.8, f = (i, t) => 0.15 + 0.55 * Math.sin(i * 0.32 + t * 0.35) + 0.25 * Math.sin(i * 0.9 - t * 0.5) + i * 0.035
  K.seg([-2.6, -1, 0, 2.6, -1, 0, -2.6, -1, 0, -2.6, 1.4, 0], { parent: g, col: 'g2', a: 0.5 }); K.seg(gridSeg(-2.6, 2.6, -1, 1, 0.4, -1).filter(() => true), { parent: g, col: 'g2', a: 0.1 })
  const hl = []; for (let k = 0; k < 5; k++) hl.push(-2.6, -1 + k * 0.6, 0, 2.6, -1 + k * 0.6, 0); K.seg(hl, { parent: g, col: 'g2', a: 0.12 })
  const candles = [], wicks = K.seg(new Array(M * 6).fill(0), { parent: g, col: 'g2', a: 0.6 })
  for (let i = 0; i < M; i++) { const b = box(K, { parent: g, col: 'g1', a: 0.8 }); b.scale.set(0.1, 0.2, 0.1); candles.push(b) }
  const line = K.dash(new Array(M * 3).fill(0), { parent: g, dash: false, col: 'g3', a: 0.95, w: 1.8 })
  const area = new Float32Array(M * 14 * 3), ap = K.pts(area, { parent: g, size: 1.5, a: 0.5, cols: ['g3', 'g2', 'g1'] })
  const dot = K.pts([0, 0, 0], { parent: g, size: 10, s: () => 1, c: () => 0, cols: ['hot', 'g1', 'g1'], jit: 0 })
  return (t) => {
    const w = wicks.geometry.attributes.position.array, lp = []
    for (let i = 0; i < M; i++) { const x = xs(i), y0 = f(i - 0.6, t), y1 = f(i, t), lo = Math.min(y0, y1), hi = Math.max(y0, y1), up = y1 >= y0; const b = candles[i]; b.position.set(x, (lo + hi) / 2, 0); b.scale.y = Math.max(0.03, hi - lo); K.recolor(b, up ? 'ok' : 'hot'); w.set([x, lo - 0.12, 0, x, hi + 0.12, 0], i * 6); lp.push(x, y1 + 0.35, -0.3); for (let k = 0; k < 14; k++) area.set([x, -1 + ((y1 + 1.35) * k) / 14, -0.3], (i * 14 + k) * 3) }
    wicks.geometry.attributes.position.needsUpdate = true; ap.geometry.attributes.position.needsUpdate = true; K.setDash(line, lp)
    const q = Math.floor(pulse(t, 13) * (M - 1)); dot.position.set(lp[q * 3], lp[q * 3 + 1], lp[q * 3 + 2])
    g.rotation.y = -0.45 + Math.sin(t * 0.15) * 0.2
  }
}

// ========== 導入五階段 ==========
// 1 對齊目標：同心環與向中心收斂的方向
S.target = (K) => {
  K.extent = 3.05
  const g = K.group(); g.rotation.x = 0.72
  const rs = [0.45, 0.9, 1.35, 1.8, 2.25].map((r, i) => K.dash(ring(r, 160), { parent: g, col: i === 0 ? 'hot' : i % 2 ? 'g1' : 'g2', a: 0.8, w: i === 0 ? 2 : 1.2, ds: 0.1 + i * 0.04, gs: 0.06, sp: 0.15 * (i % 2 ? 1 : -1) }))
  K.pts(fib(240, 0.22), { parent: g, size: 3, cols: ['hot', 'g1', 'hot'], c: () => 0.1 })
  const curves = Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * TAU + 0.13, s = V(Math.cos(a) * 2.7, 0.6 + (k % 3) * 0.35, Math.sin(a) * 2.7), m = V(Math.cos(a + 0.5) * 1.6, 0.4, Math.sin(a + 0.5) * 1.6); return new THREE.QuadraticBezierCurve3(s, m, V(0, 0, 0)) })
  curves.forEach((c) => dashC(K, c, { parent: g, col: 'g3', a: 0.32, w: 1, ds: 0.05, gs: 0.08, sp: 0.2 }, 40))
  const pk = K.packets(curves, 2, { parent: g, size: 5.5, speed: 0.2, vary: true })
  K.seg(ticks(2.25, 120, 0.06, 0.16, 10), { parent: g, col: 'g1', a: 0.3 })
  return (t) => { pk.userData.run(t); g.rotation.z = Math.sin(t * 0.2) * 0.12; rs[0].scale.setScalar(1 + 0.06 * Math.sin(t * 2)) }
}

// 2 盤點流程與資料：立體流程圖
S.mapping = (K) => {
  K.extent = 2.7
  const g = K.group(); g.rotation.set(0.62, -0.52, 0)
  const N = [[-2, -1.1], [-2, 0.4], [-0.4, -0.35], [1.2, -1.1], [1.2, 0.4], [2.4, -0.35]], cols = ['g2', 'g2', 'g3', 'g1', 'g1', 'ok']
  const bx = N.map(([x, z], i) => { const b = box(K, { parent: g, col: cols[i], a: 0.85 }); b.scale.set(0.95, 0.16, 0.6); b.position.set(x, 0, z); K.pts(gridPts(-0.38, 0.38, -0.2, 0.2, 0.095), { parent: K.group(g), size: 1.4, a: 0.6 }).parent.position.set(x, 0.09, z); return b })
  const E = [[0, 2], [1, 2], [2, 3], [2, 4], [3, 5], [4, 5]]
  const curves = E.map(([a, b]) => { const A = N[a], B = N[b], mx = (A[0] + B[0]) / 2; return route(V(A[0] + 0.48, 0, A[1]), V(mx, 0, A[1]), V(mx, 0, B[1]), V(B[0] - 0.48, 0, B[1])) })
  curves.forEach((c) => dashC(K, c, { parent: g, col: 'g1', a: 0.85, w: 1.4, ds: 0.06, gs: 0.05, sp: 0.35, edge: 0.1 }, 40))
  const pk = K.packets(curves, 2, { parent: g, size: 5.5, speed: 0.24 })
  K.pts(gridPts(-3, 3, -1.8, 1.2, 0.2, -0.3), { parent: g, size: 1, a: 0.3, la: 0.6, cols: ['g2', 'g2', 'g3'] })
  return (t) => { const act = Math.floor(t * 0.7) % 6; bx.forEach((b, i) => { b.scale.y = i === act ? 0.16 + 0.2 * (0.5 + 0.5 * Math.sin(t * 6)) : 0.16 }); pk.userData.run(t); g.rotation.y = -0.52 + Math.sin(t * 0.17) * 0.2 }
}

// 3 選題與小規模試行：一格點亮、指標上升
S.pilot = (K) => {
  K.extent = 2.6
  const g = K.group(); g.rotation.set(0.62, 0.55, 0)
  K.seg(gridSeg(-2.1, 2.1, -2.1, 2.1, 0.6, 0), { parent: g, col: 'g2', a: 0.22 })
  const cell = K.group(g); cell.position.set(0.3, 0, 0.3)
  const fillp = K.pts(gridPts(-0.27, 0.27, -0.27, 0.27, 0.06, 0.01), { parent: cell, size: 1.8, a: 0.9, cols: ['g1', 'g1', 'g3'] })
  const col = box(K, { parent: cell, col: 'g1', a: 0.95 }); col.scale.set(0.5, 1, 0.5)
  K.dash(ring(0.52, 64), { parent: cell, col: 'hot', a: 0.9, ds: 0.05, gs: 0.04, w: 1.4, sp: 0.4 })
  const others = []; for (let k = 0; k < 9; k++) { const x = -1.5 + (k % 3) * 1.2 + (k % 3 === 1 ? 0.6 : 0), z = -1.5 + Math.floor(k / 3) * 1.2; if (Math.abs(x - 0.3) < 0.4 && Math.abs(z - 0.3) < 0.4) continue; const b = box(K, { parent: g, col: 'g2', a: 0.28 }); b.scale.set(0.5, 0.2, 0.5); b.position.set(x, 0.1, z); others.push(b) }
  const chart = K.dash(new Array(6).fill(0), { parent: g, dash: false, col: 'ok', a: 1, w: 2 })
  return (t) => {
    const q = pulse(t, 7), grow = Math.min(1, q * 1.6), h = 0.2 + grow * 1.5
    col.scale.y = h; col.position.y = h / 2; K.fade(fillp, 0.3 + grow * 0.7)
    const pts = [], n = Math.max(2, Math.round(grow * 20)); for (let i = 0; i < n; i++) { const u = i / 19; pts.push(-2 + u * 2.4, 1.3 + u * 0.9 + 0.12 * Math.sin(u * 9), -2.1) } K.setDash(chart, pts)
    g.rotation.y = 0.55 + Math.sin(t * 0.18) * 0.2
  }
}

// 4 導入與培訓：網路一圈一圈擴大
S.scale = (K) => {
  K.extent = 2.6
  const g = K.group(); g.rotation.x = 0.7
  const rings = [], hub = K.pts(fib(120, 0.18), { parent: g, size: 3, cols: ['g1', 'g1', 'hot'], c: () => 0.1 })
  let prev = [V(0, 0, 0)]
  ;[6, 12, 20].forEach((n, L) => {
    const r = 0.8 + L * 0.72, nodes = [], seg = []
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + L * 0.3, p = V(Math.cos(a) * r, 0, Math.sin(a) * r); nodes.push(p); const q = prev[Math.floor((i / n) * prev.length)]; seg.push(q.x, q.y, q.z, p.x, p.y, p.z) }
    const s = K.soft(seg, { parent: g, col: L === 2 ? 'g3' : 'g2', a: 0.55, bend: 0.1, n: 10 }), p = K.pts(P3(nodes), { parent: g, size: 5, s: () => 1, cols: ['g1', 'g2', 'g3'], c: () => L / 2, jit: 0 }), d = K.dash(ring(r, 160), { parent: g, col: 'g1', a: 0.4, ds: 0.05, gs: 0.08, sp: 0.12 })
    rings.push([s, p, d]); prev = nodes
  })
  return (t) => { const q = pulse(t, 8) * 4.4; rings.forEach((o, L) => { const k = Math.max(0, Math.min(1, q - L - 0.3)); o.forEach((x) => K.fade(x, k)); o[1].scale.setScalar(0.9 + 0.1 * k) }); hub.scale.setScalar(1 + 0.08 * Math.sin(t * 3)); g.rotation.y = t * 0.08 }
}

// 5 治理與持續改善：不斷循環的改善迴路
S.loop = (K) => {
  K.extent = 2.95
  const g = K.group(); g.rotation.x = 0.85
  class Lem extends THREE.Curve { getPoint(u, o = new THREE.Vector3()) { const a = u * TAU, d = 1 + Math.sin(a) ** 2; return o.set((2.3 * Math.cos(a)) / d, 0.25 * Math.sin(2 * a), (2.3 * Math.sin(a) * Math.cos(a)) / d) } }
  const c = new Lem()
  dashC(K, c, { parent: g, col: 'g1', a: 0.95, w: 1.8, ds: 0.16, gs: 0.08, sp: 0.5 }, 260)
  K.pts(P3(c.getPoints(900)), { parent: g, size: 1.6, a: 0.6, jit: 0.06 })
  const pk = K.packets([c], 6, { parent: g, size: 6.5, speed: 0.08 })
  ;[-1.45, 1.45].forEach((x, i) => { const og = K.group(g); og.position.x = x; K.dash(ring(0.42, 80), { parent: og, col: i ? 'ok' : 'g3', a: 0.85, w: 1.3, ds: 0.05, gs: 0.04, sp: 0.3 }); K.seg(ticks(0.55, 48, 0.04, 0.1, 6), { parent: og, col: i ? 'ok' : 'g3', a: 0.4 }) })
  K.pts(fib(200, 0.2), { parent: g, size: 2.6, cols: ['ok', 'g1', 'g1'], c: () => 0.2 })
  const sh = K.dash(ring(2.55, 220), { parent: g, col: 'g2', a: 0.45, w: 1, ds: 0.04, gs: 0.07, sp: 0.08 })
  K.seg(ticks(2.75, 120, 0.05, 0.14, 10), { parent: g, col: 'g2', a: 0.3 })
  K.pts(gridPts(-3, 3, -2.2, 2.2, 0.22, -0.55), { parent: g, size: 1, a: 0.3, la: 0.6, cols: ['g2', 'g2', 'g3'] })
  return (t) => { pk.userData.run(t); g.rotation.y = Math.sin(t * 0.2) * 0.4; sh.rotation.y = t * 0.1 }
}

// ========== 服務頁兩大主軸、橫幅 ==========
// ERP 主軸：穩固的資料地基
S.lattice = (K) => {
  K.extent = 2.8
  const g = K.group(); g.rotation.x = 0.5
  K.pts(gridPts(-3.4, 3.4, -2.2, 2.2, 0.13, 0), { parent: g, size: 1.5, a: 0.75, wave: 1, jit: 0, c: (i, n) => (i / n) })
  K.seg(gridSeg(-3.4, 3.4, -2.2, 2.2, 0.65, -0.55), { parent: g, col: 'g2', a: 0.12 })
  const bars = []; for (let k = 0; k < 7; k++) { const b = box(K, { parent: g, col: k % 2 ? 'g1' : 'g3', a: 0.55 }); b.scale.set(0.16, 1, 0.16); b.position.set(-2.4 + k * 0.8, 0, -0.6 + ((k * 3) % 5) * 0.3); bars.push(b) }
  return (t) => { bars.forEach((b, k) => { const h = 0.3 + 0.9 * (0.5 + 0.5 * Math.sin(t * 0.7 + k * 1.2)); b.scale.y = h; b.position.y = h / 2 }); g.rotation.y = Math.sin(t * 0.12) * 0.25 }
}
S.lattice.cam = { z: 8, cy: 0.6 }

// AI 主軸：神經網路層層傳遞
S.neural = (K) => {
  K.extent = 2.7
  const g = K.group(); g.rotation.y = -0.35
  const L = [4, 7, 7, 3], layers = L.map((n, l) => Array.from({ length: n }, (_, i) => V(-2.1 + l * 1.4, (i - (n - 1) / 2) * 0.55, ((i * 7 + l * 3) % 5 - 2) * 0.12)))
  const seg = [], curves = []
  for (let l = 0; l < 3; l++) layers[l].forEach((a) => layers[l + 1].forEach((b) => { seg.push(a.x, a.y, a.z, b.x, b.y, b.z) }))
  K.soft(seg, { parent: g, col: 'g2', a: 0.22, bend: 0.06, n: 10 })
  for (let k = 0; k < 14; k++) { const p = layers.map((ly) => ly[(k * 5 + ly.length * 3 + k * k) % ly.length]); curves.push(route(...p)) }
  curves.forEach((c) => dashC(K, c, { parent: g, col: 'g1', a: 0.32, w: 1, ds: 0.06, gs: 0.08, sp: 0.3 }, 30))
  const pk = K.packets(curves, 1, { parent: g, size: 6, speed: 0.22, vary: true })
  const np = layers.map((ly, l) => K.pts(P3(ly), { parent: g, size: 7, s: () => 1, c: () => l / 3, jit: 0 }))
  layers.forEach((ly) => ly.forEach((p) => { const r = K.dash(ring(0.14, 32), { parent: g, col: 'g2', a: 0.6, ds: 0.03, gs: 0.03, sp: 0.2 }); r.position.copy(p); r.rotation.x = Math.PI / 2 }))
  return (t) => { pk.userData.run(t); np.forEach((p, l) => { const q = pulse(t * 0.6, 1, -l * 0.25); p.scale.setScalar(1 + 0.04 * Math.sin(q * TAU)) }); g.rotation.y = -0.35 + Math.sin(t * 0.18) * 0.25 }
}

// 首頁橫幅：迎面而來的資料隧道
S.tunnel = (K) => {
  const N = 16, rs = []
  for (let i = 0; i < N; i++) { const r = K.dash(ring(2.3, 160), { parent: K.scene, col: i % 3 === 0 ? 'g3' : i % 3 === 1 ? 'g1' : 'g2', a: 0.75, w: 1.3, ds: 0.22, gs: 0.14, sp: 0.15 * (i % 2 ? 1 : -1) }); r.rotation.x = Math.PI / 2; rs.push(r) }
  const ln = []; for (let k = 0; k < 28; k++) { const a = (k / 28) * TAU; ln.push(Math.cos(a) * 2.3, Math.sin(a) * 2.3, -34, Math.cos(a) * 2.3, Math.sin(a) * 2.3, 6) } K.seg(ln, { parent: K.scene, col: 'g2', a: 0.12 })
  const M = 520, sp = new Float32Array(M * 3), sv = []; for (let i = 0; i < M; i++) { const a = K.rnd() * TAU, r = 0.4 + K.rnd() * 1.8; sp.set([Math.cos(a) * r, Math.sin(a) * r, -34 + K.rnd() * 40], i * 3); sv.push(2 + K.rnd() * 5) }
  const st = K.pts(sp, { parent: K.scene, size: 2, a: 0.8, jit: 0 })
  return (t, dt) => {
    rs.forEach((r, i) => { const z = ((i * 2.5 + t * 2.2) % (N * 2.5)) - 34; r.position.z = z; K.fade(r, Math.min(1, (z + 34) / 10) * Math.min(1, (6 - z) / 3)) })
    for (let i = 0; i < M; i++) { let z = sp[i * 3 + 2] + sv[i] * (dt || 0.016); if (z > 6) z -= 40; sp[i * 3 + 2] = z }
    st.geometry.attributes.position.needsUpdate = true; K.scene.rotation.z = t * 0.03
  }
}
S.tunnel.cam = { z: 6, nofit: true, onfit: (K, w, h) => { K.cam.setViewOffset(w * 1.55, h, 0, 0, w, h); K.cam.updateProjectionMatrix() } }

// 服務頁橫幅：地平線上的掃描光
S.horizon = (K) => {
  const g = K.group()
  K.seg(gridSeg(-14, 14, -26, 4, 0.9, -1.4), { parent: g, col: 'g2', a: 0.34 })
  const sun = K.group(g); sun.position.set(0, 0.9, -11)
  for (let k = 0; k < 6; k++) K.dash(ring(1.1 + k * 0.5, 180), { parent: sun, col: k % 2 ? 'g3' : 'g1', a: 0.85 - k * 0.1, w: 1.4, ds: 0.16 + k * 0.08, gs: 0.1, sp: 0.12 * (k % 2 ? 1 : -1) }).rotation.x = Math.PI / 2
  K.seg(ticks(3.9, 72, 0.12, 0.32), { parent: sun, col: 'g2', a: 0.45 }).rotation.x = Math.PI / 2
  K.pts([0, 0, 0], { parent: sun, glow: true, size: 640, a: 0.55, la: 0.3, s: () => 1, c: () => 0.5, jit: 0 })
  const scan = K.dash([-14, -1.38, 0, 14, -1.38, 0], { parent: g, dash: false, col: 'g1', a: 0.9, w: 2 })
  const M = 300, sp = new Float32Array(M * 3); for (let i = 0; i < M; i++) sp.set([(K.rnd() - 0.5) * 26, -1.35, -26 + K.rnd() * 30], i * 3)
  const dots = K.pts(sp, { parent: g, size: 2.4, a: 0.8, jit: 0, cols: ['g1', 'g3', 'g2'] })
  return (t, dt) => { scan.position.z = -26 + pulse(t, 5) * 30; for (let i = 0; i < M; i++) { let z = sp[i * 3 + 2] + 3 * (dt || 0.016); if (z > 4) z -= 30; sp[i * 3 + 2] = z } dots.geometry.attributes.position.needsUpdate = true; sun.rotation.z = t * 0.05 }
}
S.horizon.cam = { z: 6, cy: 0.4, nofit: true, onfit: (K, w, h) => { K.cam.setViewOffset(w * 1.5, h, 0, 0, w, h); K.cam.updateProjectionMatrix() } }

// 流程頁橫幅：流動的光線
S.flow = (K) => {
  const L = 36, M = 150, lines = []
  for (let l = 0; l < L; l++) { const arr = new Float32Array(M * 3); for (let i = 0; i < M; i++) { arr[i * 3] = -8 + (i / (M - 1)) * 16; arr[i * 3 + 2] = -l * 0.06 } lines.push(K.line(arr, { parent: K.scene, col: l % 3 === 0 ? 'g3' : l % 3 === 1 ? 'g1' : 'g2', a: 0.18 + 0.5 * Math.sin((l / L) * Math.PI) })) }
  const hl = K.dash(new Array(M * 3).fill(0), { parent: K.scene, dash: false, col: 'g1', a: 1, w: 1.8 })
  const f = (x, l, t) => -0.8 + l * 0.045 + 0.9 * Math.sin(x * 0.42 + t * 0.32 + l * 0.08) * (1 - 0.35 * Math.cos(x * 0.22 + l * 0.05)) + 0.22 * Math.sin(x * 1.2 - t * 0.55 + l * 0.19)
  return (t) => {
    lines.forEach((ln, l) => { const a = ln.geometry.attributes.position.array; for (let i = 0; i < M; i++) a[i * 3 + 1] = f(a[i * 3], l, t); ln.geometry.attributes.position.needsUpdate = true })
    const a = lines[18].geometry.attributes.position.array, p = []; for (let i = 0; i < M; i++) p.push(a[i * 3], a[i * 3 + 1], 0.02); K.setDash(hl, p)
  }
}
S.flow.cam = { z: 7, nofit: true }

// ========== 首頁產業情境 ==========
// 製造：產線、檢測閘門與良品判定
S.mfg = (K) => {
  K.extent = 3.6
  const g = K.group(); g.rotation.set(0.52, -0.55, 0)
  K.seg([-3.4, -0.3, -0.45, 3.4, -0.3, -0.45, -3.4, -0.3, 0.45, 3.4, -0.3, 0.45], { parent: g, col: 'g2', a: 0.6 })
  const ties = []; for (let x = -3.4; x <= 3.4; x += 0.3) ties.push(x, -0.3, -0.45, x, -0.3, 0.45); const tl = K.seg(ties, { parent: g, col: 'g2', a: 0.18 })
  K.dash([0, -0.3, -0.62, 0, 1.0, -0.62, 0, 1.0, 0.62, 0, -0.3, 0.62], { parent: g, col: 'g1', a: 0.95, w: 1.8, ds: 0.06, gs: 0.04, sp: 0.4 })
  const beam = K.seg([0, 0, -0.62, 0, 0, 0.62], { parent: g, col: 'g1', a: 0.9 })
  const B = Array.from({ length: 7 }, (_, i) => { const b = box(K, { parent: g, col: 'g2', a: 0.85 }); b.scale.setScalar(0.42); return b })
  const flash = K.line(ring(0.5, 64), { parent: g, col: 'hot', a: 0.9 }); flash.rotation.z = Math.PI / 2
  K.pts(gridPts(-3.4, 3.4, -1.8, 1.8, 0.24, -0.32), { parent: g, size: 1, a: 0.28, la: 0.6, cols: ['g2', 'g2', 'g3'] })
  return (t) => {
    beam.position.y = -0.2 + pulse(t, 1.4) * 1.1; let fl = 0
    B.forEach((b, i) => { const u = (i / 7 + t * 0.07) % 1, x = -3.3 + u * 6.6, lap = Math.floor(i / 7 + t * 0.07), bad = (lap * 3 + i) % 5 === 0; b.position.set(x, -0.08, 0); b.rotation.y = 0; K.recolor(b, x < 0 ? 'g2' : bad ? 'hot' : 'ok'); if (bad && x > 0 && x < 0.9) { fl = 1 - x / 0.9; flash.position.set(x, -0.08, 0) } })
    flash.scale.setScalar(0.6 + (1 - fl) * 0.9); K.fade(flash, fl); tl.position.x = -((t * 0.46) % 0.3)
    g.rotation.y = -0.55 + Math.sin(t * 0.15) * 0.12
  }
}

// 物流：配送路網
S.log = (K) => {
  K.extent = 2.9
  const g = K.group(); g.rotation.x = 0.78
  const H = [V(-2.5, 0, -0.9), V(-1.3, 0, 0.9), V(-0.4, 0, -1.2), V(0.5, 0, 0.5), V(1.5, 0, -0.7), V(2.5, 0, 0.9), V(1.4, 0, 1.5), V(-2.3, 0, 1.6)]
  const E = [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 4], [4, 5], [3, 6], [5, 6], [1, 7], [3, 5]]
  const curves = E.map(([a, b], i) => arc(H[a], H[b], 0.35 + (i % 3) * 0.2))
  curves.forEach((c, i) => dashC(K, c, { parent: g, col: i % 3 === 0 ? 'g3' : 'g1', a: 0.55, w: 1.1, ds: 0.05, gs: 0.06, sp: 0.25 }, 40))
  const pk = K.packets(curves, 2, { parent: g, size: 6, speed: 0.16, vary: true, back: true })
  const rip = H.map((p, i) => { const l = K.line(ring(0.2, 48), { parent: g, col: i === 3 ? 'hot' : 'g1', a: 0.8 }); l.position.copy(p); return l })
  K.pts(P3(H), { parent: g, size: 9, s: () => 1, c: (i) => (i === 3 ? 0 : 0.4), cols: ['hot', 'g1', 'g2'], jit: 0 })
  K.pts(gridPts(-3.2, 3.2, -2, 2.2, 0.2, 0), { parent: g, size: 1, a: 0.3, la: 0.6, cols: ['g2', 'g2', 'g3'] })
  return (t) => { rip.forEach((l, i) => { const q = pulse(t * 0.5, 1, i * 0.13); l.scale.setScalar(1 + q * 2.5); K.fade(l, 1 - q) }); pk.userData.run(t); g.rotation.z = Math.sin(t * 0.12) * 0.06 }
}

// 零售：門市銷售的立體長條城市
S.ret = (K) => {
  K.extent = 2.8
  const g = K.group(); g.rotation.set(0.55, 0.62, 0)
  const bars = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const b = box(K, { parent: g, col: (i + j) % 3 === 0 ? 'g3' : (i + j) % 3 === 1 ? 'g1' : 'g2', a: 0.75 }); b.scale.set(0.42, 1, 0.42); b.position.set((i - 2) * 0.62, 0, (j - 1.5) * 0.62); bars.push({ b, i, j, ph: K.rnd() * TAU }) }
  const caps = new Float32Array(20 * 3), cp = K.pts(caps, { parent: g, size: 4.5, s: () => 1, c: () => 0.1, cols: ['g1', 'g1', 'hot'], jit: 0 })
  const trend = K.dash(new Array(15).fill(0), { parent: g, dash: false, col: 'ok', a: 1, w: 2 })
  K.seg(gridSeg(-1.7, 1.7, -1.4, 1.4, 0.31, 0), { parent: g, col: 'g2', a: 0.16 })
  const pops = new Float32Array(12 * 3), pp = K.pts(pops, { parent: g, size: 5, s: () => 1, c: () => 0, cols: ['ok', 'g1', 'g1'], jit: 0 })
  return (t) => {
    const tr = []
    bars.forEach((o, k) => { const h = 0.25 + 1.1 * (0.5 + 0.5 * Math.sin(t * 0.6 + o.ph)) * (0.6 + o.i * 0.1); o.b.scale.y = h; o.b.position.y = h / 2; caps.set([o.b.position.x, h + 0.04, o.b.position.z], k * 3); if (o.j === 0) tr.push(o.b.position.x, h + 0.35, -1.2) })
    cp.geometry.attributes.position.needsUpdate = true; K.setDash(trend, tr)
    for (let k = 0; k < 12; k++) { const o = bars[(k * 7) % 20], q = pulse(t * 0.5, 1, k / 12); pops.set([o.b.position.x, o.b.scale.y + 0.1 + q * 0.9, o.b.position.z], k * 3) } pp.geometry.attributes.position.needsUpdate = true
    g.rotation.y = 0.62 + Math.sin(t * 0.14) * 0.2
  }
}

// 專業服務：文件掃描與重點標註
S.pro = (K) => {
  K.extent = 2.7
  const g = K.group(); g.rotation.set(-0.15, -0.45, 0)
  for (let d = 2; d >= 0; d--) { const l = K.line(rect(2.1, 2.7), { parent: g, col: d ? 'g2' : 'g1', a: d ? 0.3 : 0.85 }); l.position.set(-0.6 + d * 0.14, d * 0.1, -d * 0.25) }
  const rows = []; for (let i = 0; i < 12; i++) { const y = 1.1 - i * 0.19, w = 1.1 + ((i * 37) % 7) * 0.08; const l = K.seg([-1.5, y, 0.01, -1.5 + w, y, 0.01], { parent: g, col: 'g2', a: 0.55 }); rows.push({ l, y, w, key: i % 4 === 1 }) }
  const scan = K.dash([-1.65, 0, 0.02, 0.45, 0, 0.02], { parent: g, dash: false, col: 'g1', a: 1, w: 2.4 })
  const tags = rows.filter((r) => r.key).map((r, k) => { const tg = K.group(g); tg.position.set(1.35, 0.9 - k * 0.7, 0.3); K.line(rect(0.8, 0.32), { parent: tg, col: 'g1', a: 0.9 }); K.seg([-0.25, 0.04, 0, 0.25, 0.04, 0, -0.25, -0.06, 0, 0.1, -0.06, 0], { parent: tg, col: 'g1', a: 0.7 }); const link = K.dash([-1.5 + r.w, r.y, 0.01, 1.35 - 0.4, 0.9 - k * 0.7, 0.3], { parent: g, col: 'g1', a: 0.7, w: 1, ds: 0.04, gs: 0.04, sp: 0.3 }); return { tg, link, r } })
  return (t) => {
    const q = pulse(t, 6.5), y = 1.25 - q * 2.8; scan.position.y = y; K.fade(scan, q < 0.92 ? 1 : 0)
    rows.forEach((r) => K.recolor(r.l, r.key && y < r.y ? 'g1' : 'g2'))
    tags.forEach(({ tg, link, r }) => { const on = y < r.y ? 1 : 0; K.fade(link, on); tg.children.forEach((c) => K.fade(c, on)); tg.position.x = 1.35 + (1 - on) * 0.3 })
    g.rotation.y = -0.45 + Math.sin(t * 0.15) * 0.15
  }
}

// ========== 首頁卡關（六個問題）==========
// 01 不知道從哪裡開始：四面八方都是路，掃過去卻定不下來
S.pStart = (K) => {
  K.extent = 2.5
  const g = K.group(); g.rotation.x = 0.95
  const br = [], ends = [], segs = []
  const grow = (p, ang, d, spread) => { const len = [0.75, 0.6, 0.5][d], q = V(p.x + Math.cos(ang) * len, 0, p.z + Math.sin(ang) * len); const c = arc(p, q, 0.12); br.push({ c, ang: Math.atan2(q.z, q.x) }); segs.push(...P3(c.getPoints(10)).flatMap((v, i, arr) => (i % 3 === 0 && i + 3 < arr.length ? [arr[i], arr[i + 1], arr[i + 2], arr[i + 3], arr[i + 4], arr[i + 5]] : []))); if (d === 2) { ends.push(q); return } ;[-1, 1].forEach((sg) => grow(q, ang + sg * spread, d + 1, spread * 0.62)) }
  for (let k = 0; k < 6; k++) grow(V(0, 0, 0), (k / 6) * TAU + 0.3, 0, 0.42)
  K.seg(segs, { parent: g, col: 'g2', a: 0.32 })
  const ds = br.map((o) => ({ l: dashC(K, o.c, { parent: g, col: 'g1', a: 1, w: 1.5, ds: 0.05, gs: 0.04, sp: 0.4 }, 12), ang: o.ang }))
  const ep = K.pts(P3(ends), { parent: g, size: 5, s: () => 1, c: (i) => (i % 5) / 5, cols: ['g1', 'g2', 'g3'], jit: 0 })
  K.pts(fib(140, 0.16), { parent: g, size: 2.6, cols: ['hot', 'hot', 'g1'], c: () => 0 })
  const ask = K.line(ring(0.26, 48), { parent: g, col: 'hot', a: 0.95 })
  const sweep = K.dash([0, 0, 0, 2.2, 0, 0], { parent: g, dash: false, col: 'hot', a: 0.55, w: 1.2 })
  K.dash(ring(2.05, 160), { parent: g, col: 'g2', a: 0.35, ds: 0.03, gs: 0.06, sp: 0.05 })
  return (t) => {
    const a = t * 0.9 + Math.sin(t * 0.7) * 1.6; sweep.rotation.y = -a
    const sa = ((a % TAU) + TAU) % TAU
    ds.forEach((o) => { let d = Math.abs((((o.ang + TAU) % TAU) - sa)); d = Math.min(d, TAU - d); K.fade(o.l, Math.max(0, 1 - d * 2.4)) })
    const q = pulse(t, 1.6); ask.scale.setScalar(1 + q * 1.6); K.fade(ask, 1 - q); g.rotation.z = Math.sin(t * 0.2) * 0.06
  }
}

// 02 資料散在各處：孤島之間斷斷續續
S.pScatter = (K) => {
  K.extent = 2.6
  const g = K.group(); g.rotation.x = 0.5; g.scale.setScalar(0.82)
  const C = [V(-1.8, 0, -0.7), V(-0.4, 0.3, 1), V(0.6, -0.2, -1.1), V(1.9, 0.2, 0.4), V(-1.3, -0.2, 1.4)], cols = ['g1', 'g2', 'g3', 'hot', 'g2']
  C.forEach((c, i) => { K.pts(fib(70, 0.28, [c.x, c.y, c.z]), { parent: g, size: 2.3, cols: [cols[i], cols[i], 'g1'], c: () => 0.1 }); const r = K.dash(ring(0.42, 48), { parent: g, col: cols[i], a: 0.6, ds: 0.04, gs: 0.05, sp: 0.15 }); r.position.copy(c) })
  const links = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 2], [1, 3]].map(([a, b], i) => ({ l: dashC(K, arc(C[a], C[b], 0.4), { parent: g, col: 'g2', a: 0.55, w: 1, ds: 0.04, gs: 0.1, sp: 0.2 }, 30), ph: i * 1.7 }))
  return (t) => { links.forEach(({ l, ph }) => K.fade(l, Math.sin(t * 2.3 + ph) > 0.35 ? 0.9 : 0.06)); g.rotation.y = t * 0.08 }
}

// 03 系統各做各的：資料在系統之間被擋下
S.pSilo = (K) => {
  K.extent = 2.6
  const g = K.group(); g.rotation.set(0.5, -0.4, 0)
  const X = [-1.7, 0, 1.7], mods = X.map((x, i) => { const b = box(K, { parent: g, col: ['g1', 'g2', 'g3'][i], a: 0.8 }); b.scale.set(0.95, 0.95, 0.95); b.position.x = x; K.pts(gridPts(-0.3, 0.3, -0.3, 0.3, 0.1, 0).map((v, k) => (k % 3 === 0 ? v + x : v)), { parent: g, size: 1.8, a: 0.8, cols: [['g1', 'g2', 'g3'][i], 'g1', 'g1'], c: () => 0 }); return b })
  const walls = [-0.85, 0.85].map((x) => { const w = K.dash([x, -0.6, -0.6, x, 0.6, -0.6, x, 0.6, 0.6, x, -0.6, 0.6, x, -0.6, -0.6], { parent: g, col: 'hot', a: 0.85, w: 1.4, ds: 0.05, gs: 0.05, sp: 0.2 }); return w })
  const pk = new Float32Array(8 * 3), pp = K.pts(pk, { parent: g, size: 6, s: () => 1, c: () => 0, cols: ['hot', 'g1', 'g1'], jit: 0 })
  return (t) => { for (let k = 0; k < 8; k++) { const side = k % 2, u = Math.abs(Math.sin(t * 1.4 + k * 0.8)), x = side ? 1.25 - u * 0.36 : -1.25 + u * 0.36; pk.set([side ? -x + (k > 3 ? 0 : 0) : x, -0.3 + (k % 4) * 0.2, (k % 3 - 1) * 0.2], k * 3); if (k > 3) pk[k * 3] = side ? 0.42 + u * 0.36 : -0.42 - u * 0.36 } pp.geometry.attributes.position.needsUpdate = true; walls.forEach((w, i) => K.fade(w, 0.5 + 0.5 * Math.abs(Math.sin(t * 2 + i)))); g.rotation.y = -0.4 + Math.sin(t * 0.2) * 0.15; mods[1].rotation.y = 0 }
}

// 04 經驗都在少數人腦中：關鍵人一離開就斷線
S.pKey = (K) => {
  K.extent = 2.4
  const g = K.group(); g.rotation.x = 0.55
  const hub = K.pts(fib(160, 0.26), { parent: g, size: 2.8, cols: ['hot', 'hot', 'g1'], c: () => 0 })
  const ring1 = K.dash(ring(0.42, 48), { parent: g, col: 'hot', a: 0.9, ds: 0.05, gs: 0.04, w: 1.4, sp: 0.3 })
  const N = 11, nodes = Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU, r = 1.5 + (i % 3) * 0.3; return V(Math.cos(a) * r, (i % 2 ? 0.2 : -0.15), Math.sin(a) * r) })
  const links = K.soft(nodes.flatMap((p) => [0, 0, 0, p.x, p.y, p.z]), { parent: g, col: 'g1', a: 0.6, bend: 0.1 })
  const np = K.pts(P3(nodes), { parent: g, size: 7, s: () => 1, c: () => 0.5, jit: 0 })
  const side = K.soft([nodes[0], nodes[3], nodes[3], nodes[7], nodes[7], nodes[0]].flatMap((p) => [p.x, p.y, p.z]), { parent: g, col: 'g2', a: 0.2, bend: 0.08 })
  return (t) => { const q = pulse(t, 7), away = q > 0.55 && q < 0.9 ? 1 : 0, k = 1 - away * 0.88; K.fade(hub, k); K.fade(ring1, k); K.fade(links, k); K.fade(np, 0.35 + k * 0.65); K.fade(side, 1); g.rotation.y = t * 0.1 }
}

// 05 同仁不敢用：只有少數人亮起來
S.pAdopt = (K) => {
  K.extent = 2.5
  const g = K.group(); g.rotation.x = 0.62
  const P = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) P.push(V(-1.9 + i * 0.76, 0, -1.1 + j * 0.74))
  const on = new Set([3, 9, 16])
  const people = P.map((p, k) => { const og = K.group(g); og.position.copy(p); const c = K.pts(fib(40, 0.1, [0, 0.16, 0]), { parent: og, size: 2.4, s: () => 1, cols: on.has(k) ? ['g1', 'g1', 'g3'] : ['g2', 'g2', 'g2'], c: () => 0 }); const r = K.dash(ring(0.22, 36), { parent: og, col: on.has(k) ? 'g1' : 'g2', a: 0.7, ds: 0.03, gs: 0.04, sp: 0.2 }); return { c, r, k } })
  return (t) => { const tryK = Math.floor(t * 0.8) % P.length, q = pulse(t * 0.8, 1); people.forEach(({ c, r, k }) => { const lit = on.has(k) ? 1 : k === tryK ? 0.25 + 0.75 * Math.sin(q * Math.PI) * 0.6 : 0.22; K.fade(c, lit); K.fade(r, lit) }); g.rotation.y = Math.sin(t * 0.2) * 0.2 }
}

// 06 擔心資料外流：護盾的缺口
S.pLeak = (K) => {
  K.extent = 2.5
  const g = K.group(); g.rotation.x = 0.45
  const arcPts = []; for (let i = 0; i <= 150; i++) { const a = 0.42 + (i / 150) * (TAU - 0.84); arcPts.push(Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5) }
  K.dash(arcPts, { parent: g, col: 'g1', a: 0.95, w: 1.8, ds: 0.12, gs: 0.05, sp: 0.15 })
  const inner = []; for (let k = 0; k < 3; k++) inner.push(K.dash(arcPts.map((v, i) => (i % 3 === 1 ? v + (k - 1) * 0.25 : v * (1 - (k + 1) * 0.07))), { parent: g, col: 'g2', a: 0.35, ds: 0.04, gs: 0.06, sp: 0.1 }))
  const M = 160, ps = new Float32Array(M * 3), ph = Array.from({ length: M }, () => K.rnd()), rr = Array.from({ length: M }, () => 0.2 + K.rnd() * 1.05)
  const pp = K.pts(ps, { parent: g, size: 2.6, c: (i) => (i % 8 === 0 ? 0 : 0.7), cols: ['hot', 'g2', 'g1'], jit: 0 })
  const warn = K.line(ring(0.25, 40), { parent: g, col: 'hot', a: 0.9 }); warn.position.set(1.5, 0, 0)
  return (t) => {
    for (let i = 0; i < M; i++) { if (i % 8 === 0) { const q = pulse(t * 0.35, 1, ph[i]), r = 0.3 + q * 2.6; ps.set([r, Math.sin(q * 9 + i) * 0.12, (ph[i] - 0.5) * 0.5 * q], i * 3) } else { const a = t * 0.4 * (1.2 - rr[i] * 0.4) + ph[i] * TAU; ps.set([Math.cos(a) * rr[i], (ph[i] - 0.5) * 0.3, Math.sin(a) * rr[i]], i * 3) } }
    pp.geometry.attributes.position.needsUpdate = true; const q = pulse(t, 1.4); warn.scale.setScalar(1 + q * 1.6); K.fade(warn, 1 - q); g.rotation.y = Math.sin(t * 0.25) * 0.3 - 0.3
  }
}

// ========== 應用情境：依部門 ==========
// 業務：潛在客戶逐層收斂成訂單
S.funnel = (K) => {
  K.extent = 2.4
  const g = K.group(); g.rotation.x = 0.3
  const lv = [2, 1.45, 0.95, 0.5].map((r, i) => K.dash(ring(r, 140, 1.1 - i * 0.7), { parent: g, col: i === 3 ? 'ok' : i % 2 ? 'g2' : 'g1', a: 0.85, w: 1.4, ds: 0.1, gs: 0.06, sp: 0.2 * (i % 2 ? 1 : -1) }))
  K.seg([0, 1, 2, 3].flatMap((i) => [0, 1, 2, 3].flatMap((k) => { const a = (k / 4) * TAU + 0.4, r1 = [2, 1.45, 0.95, 0.5][i], r2 = [2, 1.45, 0.95, 0.5][Math.min(3, i + 1)]; return i < 3 ? [Math.cos(a) * r1, 1.1 - i * 0.7, Math.sin(a) * r1, Math.cos(a) * r2, 1.1 - (i + 1) * 0.7, Math.sin(a) * r2] : [] })), { parent: g, col: 'g2', a: 0.25 })
  const M = 220, ps = new Float32Array(M * 3), ph = Array.from({ length: M }, () => K.rnd()), pp = K.pts(ps, { parent: g, size: 2.8, c: (i) => (i % 9 === 0 ? 0 : 0.6), cols: ['ok', 'g1', 'g3'], jit: 0 })
  return (t) => { for (let i = 0; i < M; i++) { const q = pulse(t * 0.16, 1, ph[i]), y = 1.6 - q * 3.4, r = Math.max(0.12, 2.2 - q * 2.1) * (i % 9 === 0 ? 0.5 : 1), a = ph[i] * TAU * 7 + t * 0.6; ps.set([Math.cos(a) * r * (q < 0.75 || i % 9 === 0 ? 1 : 1 + (q - 0.75) * 6), y, Math.sin(a) * r], i * 3) } pp.geometry.attributes.position.needsUpdate = true; g.rotation.y = t * 0.1; lv[3].scale.setScalar(1 + 0.05 * Math.sin(t * 3)) }
}

// ========== 第四版補充：各頁獨有的場景 ==========
// 關於頁橫幅：城市般的資料柱群，光帶掃過
S.skyline = (K) => {
  const g = K.group(), C = []
  for (let i = 0; i < 30; i++) for (let j = 0; j < 6; j++) C.push({ x: -12 + i * 0.82 + (j % 2) * 0.41, z: -2.5 - j * 1.7, h0: 0.5 + (((i * 7 + j * 13) % 11) / 11) * 2.4, ph: K.rnd() * 6 })
  const n = C.length
  K.seg(gridSeg(-13, 13, -14, 1, 0.82, -1.3), { parent: g, col: 'g2', a: 0.16 })
  const cols = K.seg(new Array(n * 6).fill(0), { parent: g, col: 'g2', a: 0.5 }), ca = cols.geometry.attributes.position
  const tops = new Float32Array(n * 3), tp = K.pts(tops, { parent: g, size: 3, a: 0.95, jit: 0, cols: ['g1', 'g3', 'g1'] })
  const scan = K.dash([-13, 0, -7, 13, 0, -7], { parent: g, dash: false, col: 'g1', a: 0.9, w: 1.6 })
  return (t) => {
    const sx = -13 + pulse(t, 9) * 26
    C.forEach((c, i) => { const h = c.h0 * (0.85 + 0.15 * Math.sin(t * 0.6 + c.ph)) + Math.max(0, 0.6 - Math.abs(c.x - sx) * 0.5); ca.array.set([c.x, -1.3, c.z, c.x, -1.3 + h, c.z], i * 6); tops.set([c.x, -1.3 + h, c.z], i * 3) })
    ca.needsUpdate = true; tp.geometry.attributes.position.needsUpdate = true
    scan.position.y = 0.6 + Math.sin(t * 0.4) * 0.5
  }
}
S.skyline.cam = { z: 6, cy: 0.6, nofit: true, onfit: (K, w, h) => { K.cam.setViewOffset(w * 1.5, h, 0, 0, w, h); K.cam.updateProjectionMatrix() } }

// 情境頁橫幅：旋轉的資料星系
S.weave = (K) => {
  const g = K.group(); g.rotation.x = 1.05; g.position.set(0, -0.2, -2)
  const N = 2400, a = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) { const arm = i % 4, r = 0.25 + Math.pow(K.rnd(), 0.7) * 3.6, th = arm * (TAU / 4) + r * 1.15 + (K.rnd() - 0.5) * 0.5 * (r / 3.6 + 0.3); a.set([Math.cos(th) * r, (K.rnd() - 0.5) * 0.12, Math.sin(th) * r], i * 3) }
  const sp = K.pts(a, { parent: g, size: 1.9, a: 0.85, c: (i) => (i % 4) / 3, cols: ['g1', 'g2', 'g3'] })
  K.pts([0, 0, 0], { parent: g, glow: true, size: 260, a: 0.5, la: 0.3, s: () => 1, c: () => 0.5, jit: 0 })
  const rs = [1.4, 2.4, 3.6].map((r, k) => K.dash(ring(r, 180), { parent: g, col: k % 2 ? 'g3' : 'g1', a: 0.4, w: 1, ds: 0.08 + k * 0.05, gs: 0.1, sp: 0.1 * (k % 2 ? 1 : -1) }))
  return (t) => { sp.rotation.y = t * 0.06; rs.forEach((r, k) => { r.rotation.y = -t * 0.03 * (k + 1) }) }
}
S.weave.cam = { z: 7, cy: 0.3, nofit: true, onfit: (K, w, h) => { K.cam.setViewOffset(w * 1.6, h, 0, 0, w, h); K.cam.updateProjectionMatrix() } }

// 情境探索：客服——訊息泡泡匯入同一個知識核心
S.dCs = (K) => {
  K.extent = 2.5
  const g = K.group(); g.rotation.x = 0.25
  K.pts(fib(520, 0.55), { parent: g, size: 2, a: 0.85, cols: ['g1', 'g2', 'g1'] })
  K.dash(ring(0.78, 90), { parent: g, col: 'g1', a: 0.7, w: 1.2, ds: 0.05, gs: 0.05, sp: 0.25 }).rotation.x = Math.PI / 2
  const B = [], curves = []
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * TAU + 0.3, p = V(Math.cos(a) * 1.95, Math.sin(a) * 1.25, Math.sin(a * 2) * 0.4), bg = K.group(g); bg.position.copy(p)
    const w = 0.62 + (k % 3) * 0.12, h = 0.3, q = [-w / 2, -h / 2, 0, w / 2, -h / 2, 0, w / 2, h / 2, 0, -w / 2, h / 2, 0, -w / 2, -h / 2, 0]
    K.dash(q, { parent: bg, col: k % 3 ? 'g2' : 'g3', a: 0.95, dash: false, w: 1.4, taper: false }); K.seg([-w / 2 + 0.08, -h / 2, 0, -w / 2 + 0.02, -h / 2 - 0.12, 0, -w / 2 + 0.02, -h / 2 - 0.12, 0, -w / 2 + 0.2, -h / 2, 0], { parent: bg, col: k % 3 ? 'g2' : 'g3', a: 0.8 })
    K.pts(gridPts(-w / 2 + 0.1, w / 2 - 0.1, 0, 0, 0.09).map((v, i) => (i % 3 === 1 ? 0.02 : i % 3 === 2 ? 0 : v)), { parent: bg, size: 1.6, a: 0.7, jit: 0 })
    B.push({ bg, ph: k * 0.9 }); curves.push(arc(p, V(0, 0, 0), 0.35))
  }
  curves.forEach((c) => dashC(K, c, { parent: g, col: 'g2', a: 0.45, w: 1, ds: 0.05, gs: 0.06, sp: 0.3 }, 40))
  const pk = K.packets(curves, 2, { parent: g, size: 5, speed: 0.26, vary: true })
  return (t) => { B.forEach(({ bg, ph }) => { bg.position.y += Math.sin(t * 0.9 + ph) * 0.0015; bg.scale.setScalar(1 + 0.04 * Math.sin(t * 1.4 + ph)) }); pk.userData.run(t); g.rotation.y = Math.sin(t * 0.2) * 0.3 }
}

// 情境探索：營運——咬合轉動的齒輪與輸送帶
S.dOps = (K) => {
  K.extent = 2.3
  const g = K.group(); g.rotation.set(0.95, -0.3, 0); g.position.y = 0.25
  const gear = (r, n, x, z, col) => { const og = K.group(g); og.position.set(x, 0, z); K.seg(ticks(r, n * 2, 0.02, 0.22, 2), { parent: og, col, a: 0.95 }); K.dash(ring(r, 120), { parent: og, col, a: 0.95, dash: false, w: 1.5 }); K.dash(ring(r + 0.22, 120), { parent: og, col, a: 0.35, dash: false, w: 1 }); K.dash(ring(r * 0.55, 80), { parent: og, col: 'g2', a: 0.6, ds: 0.04, gs: 0.04, sp: 0.2 }); K.pts(ringPts(r * 0.3, 24), { parent: og, size: 2.4, jit: 0 }); return og }
  const A = gear(1.05, 14, -0.75, 0, 'g1'), Bg = gear(0.68, 9, 1.0, 0.35, 'g3'), Cg = gear(0.5, 7, 0.55, -1.05, 'g2')
  K.seg([-2.6, -0.35, 1.25, 2.6, -0.35, 1.25, -2.6, -0.35, 1.65, 2.6, -0.35, 1.65], { parent: g, col: 'g2', a: 0.45 })
  const M = 12, items = new Float32Array(M * 3), ip = K.pts(items, { parent: g, size: 6, s: () => 1, jit: 0, cols: ['g1', 'ok', 'g3'] })
  K.pts(gridPts(-2.6, 2.6, -1.8, 1.8, 0.24, -0.4), { parent: g, size: 1, a: 0.3, la: 0.6, cols: ['g2', 'g2', 'g3'] })
  return (t) => { A.rotation.y = t * 0.5; Bg.rotation.y = -t * 0.5 * (14 / 9); Cg.rotation.y = -t * 0.5 * (14 / 7); for (let i = 0; i < M; i++) items.set([-2.6 + ((t * 0.35 + i / M) % 1) * 5.2, -0.3, 1.45], i * 3); ip.geometry.attributes.position.needsUpdate = true; g.rotation.y = -0.3 + Math.sin(t * 0.15) * 0.2 }
}

// 情境探索：財務——逐月累積的硬幣柱與趨勢線
S.dFin = (K) => {
  K.extent = 2.5
  const g = K.group(); g.rotation.set(0.42, -0.5, 0)
  const H = [5, 7, 6, 9, 11, 13], stacks = []
  K.seg(gridSeg(-2.4, 2.4, -1.4, 1.4, 0.4, -1), { parent: g, col: 'g2', a: 0.12 })
  H.forEach((n, i) => { const sg = K.group(g); sg.position.set(-2 + i * 0.8, -1, 0); const cs = []; for (let k = 0; k < 14; k++) { const c = K.line(ring(0.3, 40, k * 0.13), { parent: sg, col: k % 4 === 3 ? 'g3' : 'g1', a: 1 }); cs.push(c) } stacks.push({ cs, n }) })
  const trend = K.dash(new Array(18).fill(0), { parent: g, col: 'ok', a: 1, w: 1.8, ds: 0.1, gs: 0.05, sp: 0.4 })
  const dots = new Float32Array(18), dp = K.pts(dots, { parent: g, size: 7, s: () => 1, jit: 0, cols: ['ok', 'g1', 'g1'], c: () => 0 })
  return (t) => {
    const q = Math.min(1, pulse(t, 9) * 2.2), p = []
    stacks.forEach(({ cs, n }, i) => { const k = Math.max(0, Math.min(1, q * 6 - i)), m = Math.round(n * k); cs.forEach((c, j) => K.fade(c, j < m ? 1 : 0)); const y = -1 + m * 0.13 + 0.45; p.push(-2 + i * 0.8, y, 0); dots.set([-2 + i * 0.8, y, 0], i * 3) })
    K.setDash(trend, p); dp.geometry.attributes.position.needsUpdate = true; g.rotation.y = -0.5 + Math.sin(t * 0.17) * 0.22
  }
}

// 情境探索：人資——幾個團隊的人員星群彼此串連
S.dHr = (K) => {
  K.extent = 2.5
  const g = K.group(); g.rotation.x = 0.5
  const T = [V(-1.5, 0, -0.6), V(1.4, 0.2, -0.8), V(-0.6, -0.1, 1.2), V(1.2, -0.2, 1.1)], seg = [], nodes = [], curves = []
  T.forEach((c, k) => { const m = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + k, r = 0.42 + (i % 2) * 0.16; m.push(V(c.x + Math.cos(a) * r, c.y + ((i * 5) % 3 - 1) * 0.12, c.z + Math.sin(a) * r)) } m.forEach((p, i) => { seg.push(c.x, c.y, c.z, p.x, p.y, p.z); if (i) seg.push(m[i - 1].x, m[i - 1].y, m[i - 1].z, p.x, p.y, p.z) }); nodes.push(c, ...m); const r = K.dash(ring(0.78, 80), { parent: g, col: k % 2 ? 'g3' : 'g2', a: 0.5, ds: 0.04, gs: 0.05, sp: 0.2 }); r.position.copy(c) })
  K.soft(seg, { parent: g, col: 'g2', a: 0.55, bend: 0.08, n: 8 })
  const np = K.pts(P3(nodes), { parent: g, size: 6, s: (i) => (i % 7 === 0 ? 1.6 : 1), c: (i) => (i % 7 === 0 ? 0 : 0.6), jit: 0 })
  ;[[0, 1], [1, 3], [3, 2], [2, 0]].forEach(([a, b]) => curves.push(arc(T[a], T[b], 0.7)))
  curves.forEach((c) => dashC(K, c, { parent: g, col: 'g1', a: 0.6, w: 1.2, ds: 0.06, gs: 0.06, sp: 0.3 }, 50))
  const pk = K.packets(curves, 2, { parent: g, size: 5.5, speed: 0.2, back: true })
  return (t) => { pk.userData.run(t); np.scale.setScalar(1 + 0.02 * Math.sin(t * 2)); g.rotation.y = t * 0.08 }
}
