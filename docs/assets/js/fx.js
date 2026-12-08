// 理高緒管理顧問｜即時 3D 動畫引擎（three.js r180，MIT 授權，檔案在 assets/vendor/three/）
// 首頁主視覺用獨立繪圖器（暗黑模式加光暈後製）；其他動畫共用一個繪圖器，算好後複製到各自的畫布。
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { Line2 } from 'three/addons/lines/Line2.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { LineGeometry } from 'three/addons/lines/LineGeometry.js'
import { SCENES } from 'fx-scenes'

const U = window.LGXU || { renderers: [], themers: [], L: (a) => a }
const root = document.documentElement
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const isDark = () => root.dataset.theme !== 'light'
const PAL = {}
const readPal = () => {
  const cs = getComputedStyle(root)
  for (const k of ['g1', 'g2', 'g3', 'hot', 'ok', 'ink', 'muted', 'bg', 'line2']) PAL[k] = new THREE.Color(cs.getPropertyValue('--' + k).trim() || '#7f8ea8')
}
readPal()

// ---------- 共用工具 ----------
export const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
export const TAU = Math.PI * 2
export const circle = (r, n, y = 0, close = true) => { const a = []; for (let i = 0; i <= (close ? n : n - 1); i++) { const t = (i / n) * TAU; a.push(Math.cos(t) * r, y, Math.sin(t) * r) } return a }
export const fib = (n, r, out = [], c = [0, 0, 0]) => { for (let i = 0; i < n; i++) { const y = 1 - ((i + 0.5) / n) * 2, q = Math.sqrt(1 - y * y), a = i * 2.399963; out.push(c[0] + Math.cos(a) * q * r, c[1] + y * r, c[2] + Math.sin(a) * q * r) } return out }
export const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))

const VS = `
uniform float uTime, uSize, uPR, uMix, uWave, uJit;
attribute vec3 aTo; attribute vec4 aD;
varying float vC; varying float vA;
void main() {
  float m = clamp(uMix * 1.5 - aD.w * 0.5, 0.0, 1.0); m = m * m * (3.0 - 2.0 * m);
  vec3 p = mix(position, aTo, m);
  p.y += uWave * (0.2 * sin(p.x * 1.7 + uTime * 1.2) * cos(p.z * 1.5 + uTime * 0.9) + 0.08 * sin(p.x * 4.0 - uTime * 2.0));
  p += uJit * vec3(sin(uTime * 0.9 + aD.z * 6.28), cos(uTime * 0.7 + aD.z * 9.1), sin(uTime * 0.8 + aD.z * 4.3));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vA = 0.62 + 0.38 * sin(uTime * 2.1 + aD.z * 31.0);
  vC = aD.x;
  gl_PointSize = uSize * aD.y * uPR * (8.0 / -mv.z);
}`
const FS = `
uniform vec3 uA, uB, uC; uniform float uAlpha, uSoft, uGlow;
varying float vC; varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float glow = exp(-d * d * 4.0);
  float a = mix(mix(pow(1.0 - d, 1.7), smoothstep(1.0, 0.6, d), uSoft), glow, uGlow);
  vec3 c = vC < 0.5 ? mix(uA, uB, vC * 2.0) : mix(uB, uC, vC * 2.0 - 1.0);
  gl_FragColor = vec4(c, a * mix(vA, 1.0, uGlow) * uAlpha);
  #include <colorspace_fragment>
}`

// 線條兩端漸隱：f 為每個頂點的亮度 0～1；暗色模式乘上亮度，亮色模式往底色混合
const taper = (n, e = 0.16, floor = 0.12) => { const f = new Float32Array(n); for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0.5; let k = Math.min(1, Math.min(u, 1 - u) / e); k = k * k * (3 - 2 * k); f[i] = floor + (1 - floor) * k } return f }
const isClosed = (a) => { const n = a.length; return n >= 9 && Math.abs(a[0] - a[n - 3]) + Math.abs(a[1] - a[n - 2]) + Math.abs(a[2] - a[n - 1]) < 1e-4 }
const tint = (col, f) => { const c = PAL[col], b = PAL.bg, d = isDark(), out = new Float32Array(f.length * 3); for (let i = 0; i < f.length; i++) { const k = f[i]; if (d) { out[i * 3] = c.r * k; out[i * 3 + 1] = c.g * k; out[i * 3 + 2] = c.b * k } else { out[i * 3] = b.r + (c.r - b.r) * k; out[i * 3 + 1] = b.g + (c.g - b.g) * k; out[i * 3 + 2] = b.b + (c.b - b.b) * k } } return out }

// 一個場景的工具箱：點雲、細線、流動虛線、主題配色
export function Kit(o = {}) {
  const scene = new THREE.Scene()
  const cam = new THREE.PerspectiveCamera(o.fov || 35, 1, 0.1, 200)
  cam.position.set(o.cx || 0, o.cy || 0, o.z || 8); cam.lookAt(0, o.ty || 0, 0)
  const pm = [], lm = [], fm = [], dyn = []
  const top = new THREE.Group(); scene.add(top)
  const K = { scene: top, world: scene, cam, pm, lm, fm, dpr: 1, ps: 1, THREE, rnd: rng(o.seed || 7), extent: 2.6 }
  K.group = (parent = top) => { const g = new THREE.Group(); parent.add(g); return g }
  // 依畫布比例縮放與定位：CSS 變數 --fx-cx、--fx-cy、--fx-r 可調整主體位置與大小
  K.fit = (w, h) => {
    if (o.nofit) return o.onfit?.(K, w, h)
    const d = cam.position.length(), vh = 2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), vw = vh * (w / h)
    const cs = K.el ? getComputedStyle(K.el) : null, num = (n, f) => { const v = cs ? parseFloat(cs.getPropertyValue(n)) : NaN; return isNaN(v) ? f : v }
    const cx = num('--fx-cx', 0.5), cy = num('--fx-cy', 0.5), rr = num('--fx-r', 0.47)
    K.ps = num('--fx-ps', 1)
    top.scale.setScalar(Math.min((o.max || 1.15) * num('--fx-z', 1), (Math.min(vw * rr, vh * 0.47) / K.extent) * num('--fx-z', 1)))
    top.position.set((cx - 0.5) * vw, -(cy - 0.5) * vh, 0)
  }
  K.pts = (pos, p = {}) => {
    const arr = pos instanceof Float32Array ? pos : new Float32Array(pos), n = arr.length / 3, g = new THREE.BufferGeometry(), r = K.rnd
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3))
    g.setAttribute('aTo', new THREE.BufferAttribute(p.to || arr, 3))
    const d = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) { d[i * 4] = p.c ? p.c(i, n) : r(); d[i * 4 + 1] = p.s ? p.s(i, n) : 0.55 + r() * 0.9; d[i * 4 + 2] = r(); d[i * 4 + 3] = r() }
    g.setAttribute('aD', new THREE.BufferAttribute(d, 4))
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uSize: { value: p.size || 2.4 }, uPR: { value: 1 }, uMix: { value: 0 }, uWave: { value: p.wave || 0 }, uJit: { value: p.jit ?? 0.015 },
        uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() }, uAlpha: { value: 1 }, uSoft: { value: 0 }, uGlow: { value: p.glow ? 1 : 0 } },
      vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false,
    })
    m.userData = { cols: p.cols || ['g1', 'g2', 'g3'], a: p.a ?? 1, k: 1, la: p.la ?? 1 }
    pm.push(m)
    const pt = new THREE.Points(g, m); pt.frustumCulled = false; (p.parent || scene).add(pt); return pt
  }
  const lineMat = (p) => { const m = new THREE.LineBasicMaterial({ transparent: true, depthWrite: false }); m.userData = { col: p.col || 'g2', a: p.a ?? 0.35, k: 1, la: p.la ?? 1 }; lm.push(m); return m }
  K.seg = (arr, p = {}) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); const l = new THREE.LineSegments(g, lineMat(p)); l.frustumCulled = false; (p.parent || scene).add(l); return l }
  K.soft = (arr, p = {}) => {
    const n = p.n || 14, bend = p.bend ?? 0.12, out = [], f = []
    for (let i = 0; i < arr.length; i += 6) {
      const a = new THREE.Vector3(arr[i], arr[i + 1], arr[i + 2]), b = new THREE.Vector3(arr[i + 3], arr[i + 4], arr[i + 5]), m = a.clone().add(b).multiplyScalar(0.5)
      const len = a.distanceTo(b), side = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3(0, 0, 1)); if (side.lengthSq() < 1e-6) side.set(0, 1, 0)
      m.addScaledVector(side.normalize(), len * bend * (((i / 6) % 2) ? 1 : -1)); m.y += len * bend * 0.4
      const c = new THREE.QuadraticBezierCurve3(a, m, b)
      for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n, q0 = c.getPoint(u0), q1 = c.getPoint(u1); out.push(q0.x, q0.y, q0.z, q1.x, q1.y, q1.z); f.push(0.18 + 0.82 * Math.sin(Math.PI * u0), 0.18 + 0.82 * Math.sin(Math.PI * u1)) }
    }
    const l = K.seg(out, p); l.material.vertexColors = true; l.material.userData.f = new Float32Array(f); l.material.userData.obj = l; return l
  }
  K.line = (arr, p = {}) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); const l = new THREE.Line(g, lineMat(p)); l.frustumCulled = false; (p.parent || scene).add(l); return l }
  K.dash = (arr, p = {}) => {
    const g = new LineGeometry(); g.setPositions(arr)
    const tp = p.taper ?? !isClosed(arr)
    const m = new LineMaterial({ linewidth: 1, dashed: p.dash !== false, dashSize: p.ds || 0.12, gapSize: p.gs || 0.09, transparent: true, depthWrite: false, vertexColors: tp })
    m.userData = { col: p.col || 'g1', a: p.a ?? 0.8, w: p.w || 1.2, sp: p.sp ?? 0.25, k: 1, la: p.la ?? 1, tp, e: p.edge ?? 0.16 }
    fm.push(m)
    const l = new Line2(g, m); m.userData.obj = l; if (tp) m.userData.f = taper(arr.length / 3, m.userData.e)
    l.computeLineDistances(); l.frustumCulled = false; (p.parent || scene).add(l); return l
  }
  const paint = (m) => { const o = m.userData.obj, f = m.userData.f; if (!o || !f) return; m.color.setRGB(1, 1, 1); const c = tint(m.userData.col, f); if (o.isLine2) o.geometry.setColors(c); else o.geometry.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)) }
  K.setDash = (l, arr) => { l.geometry.setPositions(arr); const m = l.material; if (m.userData.tp) { const n = arr.length / 3; if (!m.userData.f || m.userData.f.length !== n) m.userData.f = taper(n, m.userData.e); paint(m) } l.computeLineDistances() }
  // 依路徑移動的光點：curves 為 THREE.Curve 陣列
  K.packets = (curves, per = 3, p = {}) => {
    const n = curves.length * per, pos = new Float32Array(n * 3)
    const pt = K.pts(pos, { size: p.size || 5, a: p.a ?? 1, cols: p.cols || ['g1', 'g1', 'hot'], c: p.c || (() => 0.2), s: () => 1, jit: 0, parent: p.parent })
    const v = new THREE.Vector3(), sp = p.speed || 0.22, off = curves.map(() => K.rnd())
    pt.userData.run = (t) => {
      for (let i = 0; i < n; i++) { const c = (i / per) | 0, u = (t * sp * (p.vary ? 0.7 + off[c] * 0.6 : 1) + off[c] + (i % per) / per) % 1; curves[c].getPoint(p.back && c % 2 ? 1 - u : u, v); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z }
      pt.geometry.attributes.position.needsUpdate = true
    }
    return pt
  }
  K.apply = () => {
    const d = isDark(), blend = d ? THREE.AdditiveBlending : THREE.NormalBlending
    pm.forEach((m) => { const c = m.userData.cols; m.uniforms.uA.value.copy(PAL[c[0]]); m.uniforms.uB.value.copy(PAL[c[1]]); m.uniforms.uC.value.copy(PAL[c[2]]); m.blending = blend; m.uniforms.uSoft.value = d ? 0 : 1; m.userData.op = m.userData.a * (d ? 1 : 0.92 * m.userData.la); m.uniforms.uAlpha.value = m.userData.op * m.userData.k; m.needsUpdate = true })
    lm.forEach((m) => { m.color.copy(PAL[m.userData.col]); paint(m); m.userData.op = Math.min(1, m.userData.a * (d ? 1 : 1.45 * m.userData.la)); m.opacity = m.userData.op * m.userData.k; m.blending = blend; m.needsUpdate = true })
    fm.forEach((m) => { m.color.copy(PAL[m.userData.col]); paint(m); m.userData.op = Math.min(1, m.userData.a * (d ? 1 : 1.2 * m.userData.la)); m.opacity = m.userData.op * m.userData.k; m.blending = blend; m.linewidth = m.userData.w * K.dpr; m.needsUpdate = true })
  }
  // 淡入淡出：k 為 0～1
  K.fade = (obj, k) => { const m = obj.material; m.userData.k = k; if (m.uniforms && m.uniforms.uAlpha) m.uniforms.uAlpha.value = (m.userData.op ?? 1) * k; else m.opacity = (m.userData.op ?? 1) * k; obj.visible = k > 0.002 }
  K.recolor = (obj, key) => { const m = obj.material; if (m.userData.col === key) return; m.userData.col = key; m.color.copy(PAL[key]); paint(m) }
  K.time = (t, dt) => {
    pm.forEach((m) => { m.uniforms.uTime.value = t; m.uniforms.uPR.value = K.dpr * (K.ps || 1) })
    fm.forEach((m) => { m.dashOffset -= dt * m.userData.sp; m.linewidth = m.userData.w * K.dpr })
    dyn.forEach((f) => f(t, dt))
  }
  K.each = (f) => dyn.push(f)
  K.dispose = () => top.traverse((o) => { o.geometry?.dispose(); o.material?.dispose() })
  return K
}

// ---------- 共用繪圖器：其他區塊的動畫 ----------
const Stage = (() => {
  let R = null, dead = false, raf = 0, last = 0, maxW = 1, maxH = 1
  const items = new Map(), live = new Set()
  const dpr = () => Math.min(1.75, devicePixelRatio || 1)
  const gl = () => {
    if (R || dead) return R
    try {
      R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
      R.setPixelRatio(1); R.setClearColor(0x000000, 0); R.setScissorTest(true)
      R.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; cancelAnimationFrame(raf); root.classList.add('no-gl') })
    } catch (e) { dead = true; root.classList.add('no-gl') }
    return R
  }
  const grow = () => {
    maxW = 1; maxH = 1; items.forEach((it) => { maxW = Math.max(maxW, it.w); maxH = Math.max(maxH, it.h) })
    const c = R.domElement; if (c.width < maxW || c.height < maxH) R.setSize(Math.max(c.width, maxW), Math.max(c.height, maxH), false)
  }
  const fit = (it) => {
    const r = it.cv.getBoundingClientRect(); if (!r.width || !r.height) return false
    const d = dpr(); it.w = Math.round(r.width * d); it.h = Math.round(r.height * d)
    if (it.cv.width !== it.w || it.cv.height !== it.h) { it.cv.width = it.w; it.cv.height = it.h }
    it.K.dpr = d; it.K.cam.aspect = r.width / r.height; it.K.cam.updateProjectionMatrix(); it.K.fit?.(r.width, r.height); it.K.apply(); grow(); return true
  }
  const draw = (it, t, dt) => {
    if (!it.w) return
    it.K.time(t, dt); it.tick?.(t, dt)
    R.setViewport(0, 0, it.w, it.h); R.setScissor(0, 0, it.w, it.h); R.clear(); R.render(it.K.world, it.K.cam)
    const H = R.domElement.height; it.ctx.clearRect(0, 0, it.w, it.h); it.ctx.drawImage(R.domElement, 0, H - it.h, it.w, it.h, 0, 0, it.w, it.h)
  }
  const loop = (ms) => {
    raf = 0; if (dead || !live.size || document.hidden) return
    const t = ms / 1000, dt = Math.min(0.05, last ? t - last : 0.016); last = t
    live.forEach((cv) => { const it = items.get(cv); if (it) { it.t += dt; draw(it, it.t, dt) } })
    raf = requestAnimationFrame(loop)
  }
  const kick = () => { if (!raf && !reduce && !dead && live.size && !document.hidden) { last = 0; raf = requestAnimationFrame(loop) } }
  const still = (it) => draw(it, it.t, 0)
  const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? live.add(e.target) : live.delete(e.target))); kick() }, { rootMargin: '80px' })
  const ro = 'ResizeObserver' in window ? new ResizeObserver((es) => es.forEach((e) => { const it = items.get(e.target); if (it && fit(it)) still(it) })) : null
  const build = (cv, name) => {
    const make = SCENES[name]; if (!make) return null
    const K = Kit(make.cam || {}); K.el = cv; const tick = make(K, { el: cv, THREE, rnd: K.rnd, ease, circle, fib, TAU, isDark }) || null
    return { cv, K, tick, t: make.t0 ?? 4 + K.rnd() * 6, w: 0, h: 0, ctx: cv.getContext('2d'), name }
  }
  const add = (cv, name) => {
    if (!gl()) return
    const it = build(cv, name || cv.dataset.fx); if (!it) return
    items.set(cv, it); fit(it); still(it); io.observe(cv); ro?.observe(cv)
  }
  const swap = (cv, name) => {
    const old = items.get(cv); if (!old) return add(cv, name); if (old.name === name) return
    const it = build(cv, name); if (!it) return
    old.K.dispose(); items.set(cv, it); fit(it); still(it)
  }
  const sweep = () => {
    items.forEach((it, cv) => { if (!cv.isConnected) { it.K.dispose(); items.delete(cv); live.delete(cv); io.unobserve(cv); ro?.unobserve(cv) } })
    document.querySelectorAll('canvas[data-fx]').forEach((cv) => { if (!items.has(cv)) add(cv) })
  }
  let mt = 0
  new MutationObserver(() => { clearTimeout(mt); mt = setTimeout(sweep, 40) }).observe(document.body, { childList: true, subtree: true })
  document.addEventListener('visibilitychange', kick)
  addEventListener('resize', () => items.forEach((it) => { if (fit(it)) still(it) }))
  U.themers.push(() => { readPal(); items.forEach((it) => { it.K.apply(); still(it) }) })
  return { add, swap }
})()
window.LGXFX = Stage

// ---------- 首頁主視覺：十頁輪播與 AI 核心 ----------
function shapes(N) {
  const r = rng(11), S = {}
  const make = (f) => { const a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const p = f(i); a[i * 3] = p[0]; a[i * 3 + 1] = p[1]; a[i * 3 + 2] = p[2] } return a }
  const fp = (i, n, R) => { const y = 1 - ((i + 0.5) / n) * 2, q = Math.sqrt(1 - y * y), a = i * 2.399963; return [Math.cos(a) * q * R, y * R, Math.sin(a) * q * R] }
  const rx = (p, a) => [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)]
  const ry = (p, a) => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)]
  const ball = (R) => { const u = r() * TAU, v = Math.acos(2 * r() - 1), w = Math.cbrt(r()) * R; return [w * Math.sin(v) * Math.cos(u), w * Math.cos(v), w * Math.sin(v) * Math.sin(u)] }
  const jit = (p, s) => [p[0] + (r() - 0.5) * s, p[1] + (r() - 0.5) * s, p[2] + (r() - 0.5) * s]
  // 01 AI 核心：外殼、內部、環帶
  S.core = make((i) => { const a = N * 0.66 | 0, b = N * 0.84 | 0; if (i < a) return fp(i, a, 1.42); if (i < b) return ball(1.0); const t = r() * TAU, R = 1.95 + r() * 0.38; return rx([Math.cos(t) * R, (r() - 0.5) * 0.04, Math.sin(t) * R], 0.42) })
  // 02 轉型健檢：緯度環與掃描盤
  S.scan = make((i) => { const a = N * 0.74 | 0; if (i < a) { const k = Math.floor((i / a) * 13), ph = ((k + 1) / 14) * Math.PI, t = r() * TAU; return [Math.cos(t) * 1.5 * Math.sin(ph), 1.5 * Math.cos(ph), Math.sin(t) * 1.5 * Math.sin(ph)] } const t = r() * TAU, R = r() < 0.55 ? 2.0 + r() * 0.2 : Math.sqrt(r()) * 2.0; return [Math.cos(t) * R, 0.32, Math.sin(t) * R] })
  // 03 藍圖：四層網格
  S.plan = make((i) => { const L = i % 4, y = -1.3 + L * 0.86, o = (L - 1.5) * 0.2; if (r() < 0.08) { const cx = [-1.2, 1.2][(r() * 2) | 0], cz = [-1.2, 1.2][(r() * 2) | 0]; return rx([cx + o, -1.3 + r() * 2.6, cz + o], 0.62) } const line = (r() * 14) | 0, v = -1.3 + (line % 7) * (2.6 / 6), u = -1.3 + r() * 2.6; return rx(line < 7 ? [v + o, y, u + o] : [u + o, y, v + o], 0.62) })
  // 04 ERP：模組方塊
  const E = [[0, 1, 1, 1], [0, 1, -1, 1], [0, 1, 1, -1], [0, 1, -1, -1], [1, 0, 1, 1], [1, 0, -1, 1], [1, 0, 1, -1], [1, 0, -1, -1], [2, 0, 1, 1], [2, 0, -1, 1], [2, 0, 1, -1], [2, 0, -1, -1]]
  S.erp = make((i) => { const c = i % 27, e = E[((i / 27) | 0) % 12], cx = ((c % 3) - 1) * 0.98, cy = (((c / 3) | 0) % 3 - 1) * 0.98, cz = (((c / 9) | 0) - 1) * 0.98, h = 0.31, t = (r() * 2 - 1) * h; const p = e[0] === 0 ? [t, e[2] * h, e[3] * h] : e[0] === 1 ? [e[2] * h, t, e[3] * h] : [e[2] * h, e[3] * h, t]; return ry(rx([cx + p[0], cy + p[1], cz + p[2]], 0.52), 0.7) })
  // 05 AI 應用：環結
  S.knot = make((i) => { const u = (i / N) * TAU, q = Math.cos(3 * u) + 2.2, c = [q * Math.cos(2 * u) * 0.62, q * Math.sin(2 * u) * 0.62, -Math.sin(3 * u) * 0.62]; const b = ball(0.2); return [c[0] + b[0], c[1] + b[1], c[2] + b[2]] })
  // 06 培訓：雙螺旋
  S.helix = make((i) => { if (r() < 0.72) { const s = i % 2, y = -2 + r() * 4, a = y * 2.1 + s * Math.PI, R = 0.82; return jit([Math.cos(a) * R, y, Math.sin(a) * R], 0.06) } const k = (r() * 18) | 0, y = -2 + ((k + 0.5) / 18) * 4, a = y * 2.1, t = r() * 2 - 1; return [Math.cos(a) * 0.82 * t, y, Math.sin(a) * 0.82 * t] })
  // 07 治理：多面體護盾與核心
  const ico = new THREE.IcosahedronGeometry(1.95, 0), eg = new THREE.EdgesGeometry(ico).attributes.position.array, ne = eg.length / 6
  S.shield = make((i) => { if (i < N * 0.7) { const e = (r() * ne) | 0, t = r(); return [eg[e * 6] + (eg[e * 6 + 3] - eg[e * 6]) * t, eg[e * 6 + 1] + (eg[e * 6 + 4] - eg[e * 6 + 1]) * t, eg[e * 6 + 2] + (eg[e * 6 + 5] - eg[e * 6 + 2]) * t] } return fp(i, N, 0.62) })
  // 08 營運中心：資料地形
  S.ops = make((i) => { const cols = 96, rows = Math.ceil(N / cols), x = -2.7 + ((i % cols) / (cols - 1)) * 5.4, z = -1.8 + (Math.floor(i / cols) / (rows - 1)) * 3.6, y = 0.34 * Math.sin(x * 1.3) * Math.cos(z * 1.7) + 0.16 * Math.sin(x * 2.9 + z) - 0.2; return rx([x, y, z], 0.6) })
  // 09 五階段：沿路徑上升的五個節點
  const ctr = (k) => [-2.2 + k * 1.1, -1.05 + k * 0.5 + 0.18 * Math.sin(k * 1.7), 0]
  S.stages = make((i) => { if (r() < 0.14) { const k = (r() * 4) | 0, t = r(), a = ctr(k), b = ctr(k + 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0] } const k = (r() * 5) | 0, c = ctr(k), R = 0.2 + k * 0.07; const p = fp((r() * 400) | 0, 400, R); return [c[0] + p[0], c[1] + p[1], c[2] + p[2]] })
  // 10 自評：五個面向的雷達
  const pent = (R, k) => { const a = -Math.PI / 2 + (k / 5) * TAU; return [Math.cos(a) * R, -Math.sin(a) * R] }
  const VAL = [0.88, 0.62, 0.92, 0.55, 0.78]
  S.radar = make((i) => { const q = r(); let p
    if (q < 0.42) { const L = (r() * 4) | 0, R = 0.5 * (L + 1), k = (r() * 5) | 0, t = r(), a = pent(R, k), b = pent(R, k + 1); p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0] }
    else if (q < 0.55) { const k = (r() * 5) | 0, a = pent(2, k), t = r(); p = [a[0] * t, a[1] * t, 0] }
    else { const k = (r() * 5) | 0, a = pent(2 * VAL[k], k), b = pent(2 * VAL[(k + 1) % 5], k + 1); let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v } p = [a[0] * u + b[0] * v, a[1] * u + b[1] * v, (r() - 0.5) * 0.08] }
    return rx(p, -0.22) })
  return S
}

function hero() {
  const host = document.getElementById('hx'); if (!host) return
  const cv = host.querySelector('.hx-gl'), slides = [...host.querySelectorAll('.hx-slide')], dots = [...host.querySelectorAll('.hx-dots button')]
  const labs = [...host.querySelectorAll('.hx-lab')], feed = host.querySelector('.hx-feed'), num = host.querySelector('.hx-num b'), bar = host.querySelector('.hx-bar i'), pauseBtn = host.querySelector('[data-hx="pause"]')
  let R
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }) } catch (e) { root.classList.add('no-gl') }
  const K = Kit({ z: 9, seed: 3 }), scene = K.world, cam = K.cam
  const G = K.group(), N = innerWidth < 760 ? 4200 : 6800, SH = shapes(N), KEYS = slides.map((s) => s.dataset.f)
  const P = K.pts(SH.core.slice(), { parent: G, to: SH.core.slice(), size: N > 5000 ? 2.5 : 2.9, jit: 0.022, c: (i) => (i % 9) / 9 + 0.05 })
  P.material.uniforms.uMix.value = 1
  // 內部光暈
  const halo = K.pts([0, 0, 0], { parent: G, glow: true, size: 210, a: 0.5, la: 0.35, cols: ['g2', 'g1', 'g3'], c: () => 0.5, s: () => 1, jit: 0 })
  // 刻度環與虛線軌道
  const ringG = K.group(G), rings = []
  ;[[2.42, 0.42, 0, 'g1', 0.05, 0.11, 0.1], [2.68, 1.15, 0.5, 'g2', 0.16, 0.07, -0.07], [2.95, 0.2, -0.7, 'g3', 0.03, 0.14, 0.05]].forEach(([r, ax, az, col, ds, gs, sp]) => { const l = K.dash(circle(r, 220), { parent: ringG, col, a: 0.55, la: 0.8, ds, gs, w: 1.1, sp }); l.rotation.set(ax, 0, az); rings.push(l) })
  const tk = []; for (let i = 0; i < 144; i++) { const a = (i / 144) * TAU, l = i % 12 ? 0.07 : 0.18; tk.push(Math.cos(a) * 2.2, 0, Math.sin(a) * 2.2, Math.cos(a) * (2.2 + l), 0, Math.sin(a) * (2.2 + l)) }
  const ticks = K.seg(tk, { parent: ringG, col: 'g1', a: 0.32 }); ticks.rotation.x = 0.42
  // 部門連線與資料封包（第一頁）
  const anchors = labs.map((_, k) => { const a = -Math.PI / 2 + (k / labs.length) * TAU; return new THREE.Vector3(Math.cos(a) * 2.75, -Math.sin(a) * 2.15, 0.35) })
  const curves = anchors.map((a) => { const s = a.clone().normalize().multiplyScalar(1.45), m = s.clone().add(a).multiplyScalar(0.5); m.z += 0.9; return new THREE.QuadraticBezierCurve3(s, m, a) })
  const links = curves.map((c) => K.dash(c.getPoints(48).flatMap((v) => [v.x, v.y, v.z]), { parent: G, col: 'g1', a: 0.7, ds: 0.07, gs: 0.07, w: 1.3, sp: 0.35 }))
  const nodes = K.pts(anchors.flatMap((v) => [v.x, v.y, v.z]), { parent: G, size: 9, s: () => 1, c: () => 0.15, jit: 0 })
  const pk = K.packets(curves, 2, { parent: G, size: 6.5, speed: 0.28, vary: true, back: true })
  const dust = []; { const r = rng(5); for (let i = 0; i < 900; i++) { const u = r() * TAU, v = Math.acos(2 * r() - 1), w = 7 + r() * 9; dust.push(w * Math.sin(v) * Math.cos(u), w * Math.cos(v) * 0.6, w * Math.sin(v) * Math.sin(u) - 4) } }
  const D = K.pts(dust, { size: 1.6, a: 0.55, la: 0.5, jit: 0.05 })
  let composer = null, bloom = null, W = 1, H = 1, vis = true, raf = 0, last = 0, T = 3
  const pipe = () => {
    if (!R) return
    if (isDark()) { if (!composer) { composer = new EffectComposer(R); composer.addPass(new RenderPass(scene, cam)); bloom = new UnrealBloomPass(new THREE.Vector2(W, H), innerWidth < 760 ? 0.5 : 0.95, 0.5, innerWidth < 760 ? 0.16 : 0.08); composer.addPass(bloom); composer.addPass(new OutputPass()) } composer.setPixelRatio(R.getPixelRatio()); composer.setSize(W, H) }
    R.setClearColor(PAL.bg, 1)
  }
  const fit = () => {
    const rc = cv.getBoundingClientRect(); W = Math.max(1, rc.width); H = Math.max(1, rc.height)
    K.dpr = Math.min(1.5, devicePixelRatio || 1)
    if (R) { R.setPixelRatio(K.dpr); R.setSize(W, H, false) }
    cam.aspect = W / H; cam.updateProjectionMatrix()
    const vh = 2 * cam.position.z * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), vw = vh * cam.aspect, cs = getComputedStyle(host)
    const cx = parseFloat(cs.getPropertyValue('--fx-cx')) || 0.5, cy = parseFloat(cs.getPropertyValue('--fx-cy')) || 0.5, rr = parseFloat(cs.getPropertyValue('--fx-r')) || 0.3
    G.position.set((cx - 0.5) * vw, -(cy - 0.5) * vh, 0)
    G.scale.setScalar(Math.min(1.12, Math.min(vw * rr, vh * (parseFloat(cs.getPropertyValue('--fx-rv')) || 0.47)) / 3.05))
    K.apply(); pipe()
  }
  // 輪播
  let cur = 0, mix = 1, el = 0, paused = reduce, hover = false, wave = 0, linkK = 1, act = 0, actT = 0
  const DUR = 7600, n = slides.length, pos = P.geometry.attributes.position, to = P.geometry.attributes.aTo, aD = P.geometry.attributes.aD.array
  const bake = () => { if (mix >= 1) { pos.array.set(to.array); return } const m0 = mix; for (let i = 0; i < N; i++) { let m = Math.min(1, Math.max(0, m0 * 1.5 - aD[i * 4 + 3] * 0.5)); m = m * m * (3 - 2 * m); for (let j = 0; j < 3; j++) { const q = i * 3 + j; pos.array[q] += (to.array[q] - pos.array[q]) * m } } }
  const show = (i) => {
    slides.forEach((s, k) => { const on = k === i; s.classList.toggle('on', on); s.setAttribute('aria-hidden', String(!on)); if ('inert' in s) s.inert = !on })
    dots.forEach((d, k) => { d.classList.toggle('on', k === i); d.setAttribute('aria-current', String(k === i)) })
    if (num) num.textContent = String(i + 1).padStart(2, '0')
    host.dataset.slide = KEYS[i]
  }
  const go = (i) => {
    i = (i + n) % n; if (i === cur) return
    bake(); to.array.set(SH[KEYS[i]] || SH.core); pos.needsUpdate = true; to.needsUpdate = true
    mix = reduce ? 1 : 0; cur = i; el = 0; show(i); if (reduce || !raf) frame(performance.now(), true)
  }
  const setPause = (p) => { paused = p; host.classList.toggle('paused', p); if (pauseBtn) { pauseBtn.setAttribute('aria-pressed', String(p)); pauseBtn.setAttribute('aria-label', p ? U.L('繼續播放', 'Play') : U.L('暫停輪播', 'Pause')) } }
  const feedSet = (k) => { const l = labs[k]; if (!l || !feed) return; labs.forEach((x, j) => x.classList.toggle('on', j === k)); feed.classList.add('swap'); setTimeout(() => { feed.innerHTML = `<b>${l.dataset.name ? l.textContent : l.textContent}</b><span>${U.isEn && U.isEn() ? l.dataset.tipEn : l.dataset.tip}</span>`; feed.classList.remove('swap') }, 220) }
  host.addEventListener('click', (e) => { const b = e.target.closest('[data-hx]'); if (!b) return; const a = b.dataset.hx; if (a === 'next') go(cur + 1); if (a === 'prev') go(cur - 1); if (a === 'pause') setPause(!paused); if (a === 'go') go(Number(b.dataset.i)) })
  host.addEventListener('keydown', (e) => { if (!e.target.closest('.hx-ctrl')) return; if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1) } if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1) } })
  const txt = host.querySelector('.hx-slides')
  txt?.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true })
  txt?.addEventListener('pointerleave', () => { hover = false })
  host.addEventListener('focusin', () => { hover = true }); host.addEventListener('focusout', () => { hover = false })
  let sx = null, sy = 0
  host.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY } })
  host.addEventListener('pointerup', (e) => { if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) go(cur + (dx < 0 ? 1 : -1)) })
  let px = 0, py = 0, tx = 0, ty = 0
  host.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const rc = host.getBoundingClientRect(); tx = ((e.clientX - rc.left) / rc.width - 0.5) * 2; ty = ((e.clientY - rc.top) / rc.height - 0.5) * 2 })
  const v = new THREE.Vector3()
  const place = () => {
    const rc = cv.getBoundingClientRect(), hr = host.getBoundingClientRect()
    labs.forEach((l, k) => { v.copy(anchors[k]); G.localToWorld(v); v.project(cam); l.style.transform = `translate(${((v.x + 1) / 2) * rc.width + rc.left - hr.left}px, ${((1 - v.y) / 2) * rc.height + rc.top - hr.top}px)` })
  }
  function frame(ms, once) {
    raf = 0
    const t = ms / 1000, dt = once ? 0 : Math.min(0.05, last ? t - last : 0.016); last = t; T += dt
    if (!paused && !hover && vis && !once) { el += dt * 1000; if (el >= DUR) go(cur + 1) }
    if (bar) bar.style.transform = `scaleX(${Math.min(1, el / DUR)})`
    if (mix < 1) mix = reduce ? 1 : Math.min(1, mix + dt / 1.9)
    P.material.uniforms.uMix.value = mix
    wave += ((KEYS[cur] === 'ops' ? 1 : 0) - wave) * Math.min(1, dt * 2); P.material.uniforms.uWave.value = wave
    linkK += ((cur === 0 ? 1 : 0) - linkK) * Math.min(1, dt * 3.5)
    actT += dt; if (actT > 2.8 && cur === 0) { actT = 0; act = (act + 1) % labs.length; feedSet(act) }
    links.forEach((l, k) => K.fade(l, linkK * (k === act ? 1 : 0.32))); K.fade(nodes, linkK); K.fade(pk, linkK); host.style.setProperty('--lk', linkK.toFixed(3))
    K.fade(halo, 0.35 + 0.65 * (KEYS[cur] === 'core' || KEYS[cur] === 'shield' ? 1 : 0.4))
    pk.userData.run(T)
    px += (tx - px) * 0.04; py += (ty - py) * 0.04
    G.rotation.y = Math.sin(T * 0.16) * 0.5 + px * 0.28; G.rotation.x = py * 0.14
    rings[0].rotation.y = T * 0.05; rings[1].rotation.y = -T * 0.04; rings[2].rotation.y = T * 0.03; ticks.rotation.y = -T * 0.02
    D.rotation.y = T * 0.008
    K.time(T, dt)
    if (R) { if (isDark() && composer) composer.render(dt); else R.render(scene, cam) }
    place()
    if (!once && vis && !document.hidden && !reduce) raf = requestAnimationFrame(frame)
  }
  const kick = () => { if (!raf && vis && !document.hidden && !reduce) { last = 0; raf = requestAnimationFrame(frame) } }
  new IntersectionObserver((es) => { vis = es[0].isIntersecting; kick() }).observe(host)
  document.addEventListener('visibilitychange', kick)
  if ('ResizeObserver' in window) new ResizeObserver(() => { fit(); frame(performance.now(), true) }).observe(cv)
  U.themers.push(() => { readPal(); fit(); frame(performance.now(), true) })
  U.renderers.push(() => { setPause(paused); feedSet(act) })
  R?.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); R = null; root.classList.add('no-gl') })
  show(0); setPause(paused); fit(); feedSet(0); frame(performance.now(), true); kick()
  host.classList.add('ready')
}

hero()
document.querySelectorAll('canvas[data-fx]').forEach((cv) => Stage.add(cv))
