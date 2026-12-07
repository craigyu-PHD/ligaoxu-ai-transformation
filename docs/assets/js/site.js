// 理高緒管理顧問｜官網互動。不使用外部套件，也不傳送任何資料。
(() => {
  const root = document.documentElement
  const $ = (s, el = document) => el.querySelector(s)
  const $$ = (s, el = document) => [...el.querySelectorAll(s)]
  const store = { get: (k) => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch {} } }
  const locale = () => root.dataset.locale || 'zh'
  const isEn = () => locale() === 'en'
  const L = (zh, en) => (isEn() ? en : zh)
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  const fmt = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ic = (n) => $(`#ico [data-ic="${n}"]`)?.innerHTML || ''
  const D = window.LGX || {}
  const renderers = [], themers = []

  // ---------- 語言與主題 ----------
  function applyLocale(loc) {
    root.dataset.locale = loc
    root.lang = loc === 'en' ? 'en' : 'zh-Hant'
    for (const el of $$('[data-en]')) {
      if (el.dataset.zh === undefined) el.dataset.zh = el.innerHTML
      el.innerHTML = loc === 'en' ? el.dataset.en : el.dataset.zh
    }
    for (const el of $$('[data-en-placeholder]')) {
      if (el.dataset.zhPlaceholder === undefined) el.dataset.zhPlaceholder = el.placeholder
      el.placeholder = loc === 'en' ? el.dataset.enPlaceholder : el.dataset.zhPlaceholder
    }
    for (const el of $$('[data-en-label]')) {
      if (el.dataset.zhLabel === undefined) el.dataset.zhLabel = el.getAttribute('aria-label') || ''
      el.setAttribute('aria-label', loc === 'en' ? el.dataset.enLabel : el.dataset.zhLabel)
    }
    if (root.dataset.titleEn) {
      if (!root.dataset.titleZh) root.dataset.titleZh = document.title
      document.title = loc === 'en' ? root.dataset.titleEn : root.dataset.titleZh
    }
    for (const b of $$('[data-act="lang"]')) b.textContent = loc === 'en' ? '中文' : 'EN'
    for (const el of $$('[data-count-en]')) el.textContent = loc === 'en' ? el.dataset.countEn : el.dataset.count
    renderers.forEach((fn) => fn())
  }
  function applyTheme(t) {
    root.dataset.theme = t
    for (const b of $$('[data-act="theme"]')) b.setAttribute('aria-pressed', String(t === 'dark'))
    themers.forEach((fn) => fn())
  }
  const toggleLang = () => { const n = isEn() ? 'zh' : 'en'; store.set('site-locale', n); applyLocale(n) }
  const toggleTheme = () => { const n = root.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('site-theme', n); applyTheme(n) }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]')
    if (!b) return
    const a = b.dataset.act
    if (a === 'lang') toggleLang()
    if (a === 'theme') toggleTheme()
    if (a === 'menu') toggleMenu()
    if (a === 'palette') { toggleMenu(false); openPal() }
    if (a === 'top') scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  })

  // ---------- 手機選單 ----------
  const menu = $('.mobile-menu')
  function toggleMenu(force) {
    if (!menu) return
    const open = force ?? !menu.classList.contains('open')
    menu.classList.toggle('open', open)
    menu.inert = !open
    $('.menu-btn')?.setAttribute('aria-expanded', String(open))
    document.body.style.overflow = open ? 'hidden' : ''
  }
  if (menu) menu.inert = true
  matchMedia('(min-width: 1081px)').addEventListener('change', (m) => { if (m.matches) toggleMenu(false) })

  // ---------- 捲動：進度、頁首、回頂、時間軸、側邊索引 ----------
  const head = $('.site-head'), toTop = $('.to-top'), tl = $('#tl'), spyLinks = $$('.svc-index a')
  const spyTargets = spyLinks.map((a) => $(a.getAttribute('href')))
  let ticking = false
  function onScroll() {
    ticking = false
    const y = scrollY, max = Math.max(1, root.scrollHeight - innerHeight)
    root.style.setProperty('--p', clamp(y / max, 0, 1).toFixed(4))
    head?.classList.toggle('stuck', y > 30)
    toTop?.classList.toggle('show', y > 700)
    if (tl) {
      const r = tl.getBoundingClientRect(), mid = innerHeight * 0.55
      tl.style.setProperty('--tp', clamp((mid - r.top) / r.height, 0, 1).toFixed(4))
      for (const it of $$('.tl-item', tl)) it.classList.toggle('on', it.getBoundingClientRect().top < mid)
    }
    if (spyLinks.length) {
      let cur = 0
      spyTargets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < innerHeight * 0.4) cur = i })
      spyLinks.forEach((a, i) => a.classList.toggle('on', i === cur))
    }
  }
  const reqScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll) } }
  addEventListener('scroll', reqScroll, { passive: true })
  addEventListener('resize', reqScroll)

  // ---------- 進場與數字跑動 ----------
  function tween(dur, fn, done) {
    if (reduce) { fn(1); done?.(); return }
    const t0 = performance.now()
    const tick = (t) => { const p = Math.min(1, (t - t0) / dur); fn(1 - Math.pow(1 - p, 3)); if (p < 1) requestAnimationFrame(tick); else done?.() }
    requestAnimationFrame(tick)
  }
  function countUp(el) {
    const en = isEn() && el.dataset.countEn
    const to = Number(en ? el.dataset.countEn : el.dataset.count), d = Number((en ? el.dataset.decEn : el.dataset.dec) || 0)
    tween(1400, (p) => { el.textContent = fmt(to * p, d) })
  }
  const SEL = '.reveal, .img-reveal, .flow, .shot'
  let io = null
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((ents) => {
      for (const en of ents) if (en.isIntersecting) { en.target.classList.add('in'); $$('[data-count]', en.target).forEach(countUp); io.unobserve(en.target) }
    }, { rootMargin: '0px 0px -8% 0px' })
    $$(SEL).forEach((el) => io.observe(el))
  } else $$(SEL).forEach((el) => el.classList.add('in'))

  // ---------- 游標光暈與立體傾斜 ----------
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.addEventListener('pointermove', (e) => {
      const s = e.target.closest?.('.spot')
      if (s) { const r = s.getBoundingClientRect(); s.style.setProperty('--mx', e.clientX - r.left + 'px'); s.style.setProperty('--my', e.clientY - r.top + 'px') }
      if (reduce) return
      const t = e.target.closest?.('.tilt')
      if (t) { const r = t.getBoundingClientRect(); t.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 5 + 'deg'); t.style.setProperty('--rx', (0.5 - (e.clientY - r.top) / r.height) * 5 + 'deg') }
    }, { passive: true })
    document.addEventListener('pointerout', (e) => {
      const t = e.target.closest?.('.tilt')
      if (t && !t.contains(e.relatedTarget)) { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg') }
    })
  }

  const hero = $('.hero')
  if (hero && matchMedia('(hover: hover) and (pointer: fine)').matches) hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); hero.style.setProperty('--hx', e.clientX - r.left + 'px'); hero.style.setProperty('--hy', e.clientY - r.top + 'px') }, { passive: true })

  // ---------- 首頁：輪替標語 ----------
  const rot = $$('.rot > span')
  if (rot.length) {
    let i = 0
    rot[0].classList.add('on')
    if (!reduce) setInterval(() => {
      if (document.hidden) return
      const a = rot[i]; i = (i + 1) % rot.length; const b = rot[i]
      a.classList.remove('on'); a.classList.add('off'); b.classList.remove('off'); b.classList.add('on')
      setTimeout(() => a.classList.remove('off'), 800)
    }, 2800)
  }

  // ---------- 首頁：資料中樞（立體粒子球體、電路走線、儀表環） ----------
  const nx = $('#nexus')
  if (nx) {
    const cv = $('canvas', nx), ctx = cv.getContext('2d'), info = $('.nx-info', nx), infoB = $('b', info), infoP = $('p', info)
    const pts = $$('.nx-node', nx).map((el) => ({ el, fx: Number(el.dataset.x), fy: Number(el.dataset.y), x: 0, y: 0, w: 0, h: 0, path: [], len: 0, dir: [0, 0, 1] }))
    const N = 360, sp = [], edges = []
    for (let i = 0; i < N; i++) { const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963; sp.push([Math.cos(a) * r, y, Math.sin(a) * r]) }
    const seenE = new Set()
    sp.forEach((p, i) => {
      sp.map((q, j) => [(p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2, j]).sort((a, b) => a[0] - b[0]).slice(1, 4).forEach(([, j]) => {
        const k = i < j ? i + '-' + j : j + '-' + i
        if (!seenE.has(k)) { seenE.add(k); edges.push([i, j]) }
      })
    })
    const proj = new Float32Array(N * 4)
    let W = 0, H = 0, cx = 0, cy = 0, R = 90, col = {}, dark = true, act = 0, actAt = -1e9, hold = false, run = false, seen = false, swapAt = 0
    const readCol = () => { const cs = getComputedStyle(root), v = (n) => cs.getPropertyValue(n).trim(); col = { g1: v('--g1'), g2: v('--g2'), g3: v('--g3'), ln: v('--line2'), bg: v('--bg') }; dark = root.dataset.theme !== 'light' }
    const layout = () => {
      const r = nx.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1)
      W = r.width; H = r.height; cx = W * 0.5; cy = H * 0.46; R = Math.min(W, H) * 0.2
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      for (const p of pts) {
        p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; p.x = clamp(p.fx * W, p.w / 2 + 2, W - p.w / 2 - 2); p.y = p.fy * H
        p.el.style.transform = `translate(${(p.x - p.w / 2).toFixed(1)}px, ${(p.y - p.h / 2).toFixed(1)}px)`
        const dx = p.x - cx, dy = p.y - cy, a = Math.atan2(dy, dx), E = [cx + Math.cos(a) * R * 1.24, cy + Math.sin(a) * R * 1.24], sx = Math.sign(dx) || 1, sy = Math.sign(dy) || 1
        let S, elbow = null
        if (Math.abs(dx) >= Math.abs(dy)) { S = [p.x - sx * (p.w / 2 + 3), p.y]; const ex = E[0] + sx * Math.abs(S[1] - E[1]); if (sx * (S[0] - ex) > 6) elbow = [ex, S[1]] }
        else { S = [p.x, p.y - sy * (p.h / 2 + 3)]; const ey = E[1] + sy * Math.abs(S[0] - E[0]); if (sy * (S[1] - ey) > 6) elbow = [S[0], ey] }
        p.path = elbow ? [S, elbow, E] : [S, E]
        p.len = p.path.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p.path[i - 1][0], q[1] - p.path[i - 1][1]) : 0), 0)
        const m = Math.hypot(dx, dy, 0.45 * Math.hypot(dx, dy)) || 1
        p.dir = [dx / m, dy / m, (0.45 * Math.hypot(dx, dy)) / m]
      }
      if (!run) frame(0, true)
    }
    const trace = (path) => { ctx.beginPath(); path.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))) }
    function frame(t, once) {
      if (!once && !run) return
      ctx.clearRect(0, 0, W, H)
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'
      // 角落定位框
      ctx.globalAlpha = 0.5; ctx.strokeStyle = col.ln; ctx.lineWidth = 1
      ;[[8, 8, 1, 1], [W - 8, 8, -1, 1], [8, H - 8, 1, -1], [W - 8, H - 8, -1, -1]].forEach(([x, y, a, b]) => { ctx.beginPath(); ctx.moveTo(x + a * 16, y); ctx.lineTo(x, y); ctx.lineTo(x, y + b * 16); ctx.stroke() })
      ctx.globalAlpha = dark ? 0.6 : 0.75; ctx.fillStyle = col.g2; ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, monospace'; ctx.textBaseline = 'top'
      if (W > 420) {
        ctx.textAlign = 'left'; ctx.fillText('LGX / DATA CORE', 18, 16)
        ctx.textAlign = 'right'; ctx.fillText('NODE ' + String(act + 1).padStart(2, '0') + ' / ' + String(pts.length).padStart(2, '0'), W - 18, 16)
      }
      // 核心光暈
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 2.1)
      glow.addColorStop(0, col.g2 + (dark ? '55' : '2e')); glow.addColorStop(0.5, col.g3 + (dark ? '1c' : '10')); glow.addColorStop(1, col.g2 + '00')
      ctx.globalAlpha = 1; ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, R * 2.1, 0, 7); ctx.fill()
      // 粒子球體
      const rot = reduce ? 0.6 : t / 7000, cr = Math.cos(rot), sr = Math.sin(rot), ct = Math.cos(0.38), st = Math.sin(0.38), d = pts[act].dir
      const age = reduce ? 9 : (t - actAt) / 900, front = 1 - age * 2
      for (let i = 0; i < N; i++) {
        const p = sp[i], x = p[0] * cr + p[2] * sr, z0 = -p[0] * sr + p[2] * cr, y = p[1] * ct - z0 * st, z = p[1] * st + z0 * ct, k = 1 / (1 - z * 0.26)
        const dot = x * d[0] + y * d[1] + z * d[2]
        let b = Math.max(0, dot) ** 3 * 0.7
        if (age < 1.3) b += Math.exp(-((dot - front) ** 2) * 16) * 1.2
        proj[i * 4] = cx + x * R * k; proj[i * 4 + 1] = cy + y * R * k; proj[i * 4 + 2] = (z + 1) / 2; proj[i * 4 + 3] = b
      }
      ctx.lineWidth = 0.8
      for (const [i, j] of edges) {
        const dz = (proj[i * 4 + 2] + proj[j * 4 + 2]) / 2, b = (proj[i * 4 + 3] + proj[j * 4 + 3]) / 2
        ctx.globalAlpha = Math.min(1, (0.05 + 0.3 * dz * dz) * (1 + b * 1.6) * (dark ? 1 : 1.5))
        ctx.strokeStyle = b > 0.35 ? col.g1 : col.g2
        ctx.beginPath(); ctx.moveTo(proj[i * 4], proj[i * 4 + 1]); ctx.lineTo(proj[j * 4], proj[j * 4 + 1]); ctx.stroke()
      }
      for (let i = 0; i < N; i++) {
        const dz = proj[i * 4 + 2], b = proj[i * 4 + 3]
        ctx.globalAlpha = Math.min(1, (0.22 + 0.78 * dz) * (dark ? 1 : 0.9) + b * 0.4)
        ctx.fillStyle = b > 0.3 ? col.g1 : i % 5 === 0 ? col.g3 : col.g2
        if (b > 0.5 && dark) { ctx.shadowColor = col.g1; ctx.shadowBlur = 8 }
        ctx.beginPath(); ctx.arc(proj[i * 4], proj[i * 4 + 1], (0.6 + 1.3 * dz) * (1 + b * 0.7), 0, 7); ctx.fill(); ctx.shadowBlur = 0
      }
      // 文字底
      const disc = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.62)
      disc.addColorStop(0, col.bg + 'e6'); disc.addColorStop(0.6, col.bg + '99'); disc.addColorStop(1, col.bg + '00')
      ctx.globalAlpha = 1; ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(cx, cy, R * 0.62, 0, 7); ctx.fill()
      // 儀表環
      const ra = reduce ? 0 : t / 24000
      ctx.strokeStyle = col.g2; ctx.lineWidth = 1
      for (let i = 0; i < 72; i++) {
        const a = ra + (i / 72) * Math.PI * 2, r1 = R * 1.24, r2 = r1 + (i % 6 === 0 ? 8 : 4)
        ctx.globalAlpha = i % 6 === 0 ? 0.85 : 0.38
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.stroke()
      }
      const rb = reduce ? 1 : -t / 5200
      ;[[0, 1.1, col.g1], [2.2, 0.5, col.g3], [3.6, 1.5, col.g2]].forEach(([o, l, c]) => { ctx.strokeStyle = c; ctx.globalAlpha = 0.75; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(cx, cy, R * 1.4, rb + o, rb + o + l); ctx.stroke() })
      // 電路走線與資料封包
      pts.forEach((p, i) => {
        const on = i === act, S = p.path[0], E = p.path[p.path.length - 1]
        ctx.setLineDash([]); ctx.shadowBlur = 0
        ctx.globalAlpha = on ? 0.95 : dark ? 0.42 : 0.55; ctx.strokeStyle = on ? col.g1 : col.g2; ctx.lineWidth = on ? 1.6 : 1
        trace(p.path); ctx.stroke()
        ctx.globalAlpha = on ? 1 : 0.8; ctx.fillStyle = on ? col.g1 : col.g2; ctx.fillRect(S[0] - 2.5, S[1] - 2.5, 5, 5)
        ctx.beginPath(); ctx.arc(E[0], E[1], 3, 0, 7); ctx.fillStyle = col.bg; ctx.globalAlpha = 1; ctx.fill(); ctx.globalAlpha = on ? 1 : 0.8; ctx.stroke()
        if (reduce) return
        const dash = on ? 22 : 12, total = p.len + dash
        ctx.strokeStyle = on ? col.g1 : col.g2; ctx.lineWidth = on ? 2.6 : 1.8; ctx.globalAlpha = 1
        if (dark) { ctx.shadowColor = col.g1; ctx.shadowBlur = on ? 14 : 8 }
        ctx.setLineDash([dash, total])
        ctx.lineDashOffset = dash - ((t / (on ? 5 : 11) + i * 67) % total)
        trace(p.path); ctx.stroke()
        if (on) { ctx.strokeStyle = col.g3; ctx.lineDashOffset = dash - ((t / 7 + 40) % total); trace(p.path.slice().reverse()); ctx.stroke() }
        ctx.setLineDash([]); ctx.shadowBlur = 0
      })
      ctx.globalAlpha = 1
      if (!once) {
        if (!hold && t - swapAt > 3400) { swapAt = t; setAct((act + 1) % pts.length) }
        requestAnimationFrame(frame)
      }
    }
    const fill = () => { const el = pts[act].el; infoB.textContent = el.textContent.trim(); infoP.textContent = isEn() ? el.dataset.tipEn : el.dataset.tip }
    function setAct(i) {
      if (i === act && infoP.textContent) return
      act = i; actAt = performance.now()
      pts.forEach((p, k) => p.el.classList.toggle('on', k === i))
      info.classList.add('swap')
      setTimeout(() => { fill(); info.classList.remove('swap') }, reduce ? 0 : 200)
      if (!run) frame(0, true)
    }
    const start = () => { const want = seen && !document.hidden && !reduce; if (want && !run) { run = true; requestAnimationFrame(frame) } else if (!want) run = false }
    pts.forEach((p, i) => {
      p.el.addEventListener('pointerenter', () => { hold = true; setAct(i) })
      p.el.addEventListener('focus', () => { hold = true; setAct(i) })
      p.el.addEventListener('click', () => { hold = true; setAct(i) })
    })
    nx.addEventListener('pointerleave', () => { hold = false; swapAt = performance.now() })
    nx.addEventListener('focusout', (e) => { if (!nx.contains(e.relatedTarget)) hold = false })
    new IntersectionObserver((es) => { seen = es[0].isIntersecting; start() }).observe(nx)
    document.addEventListener('visibilitychange', start)
    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(nx); else addEventListener('resize', layout)
    document.fonts?.ready.then(layout)
    themers.push(() => { readCol(); if (!run) frame(0, true) })
    renderers.push(() => { fill(); requestAnimationFrame(layout) })
    readCol(); layout(); pts[0].el.classList.add('on')
  }

  // ---------- 首頁：互動展示（ERP 儀表板、AI 助理） ----------
  const demo = $('#demo')
  if (demo) {
    const MODS = {
      order: {
        kpi: [['本月訂單', 'Orders this month', 128, 0, '', '+12%'], ['準時交貨率', 'On-time delivery', 96.4, 1, '%', '+1.8'], ['待出貨', 'Awaiting shipment', 17, 0, '', ['筆', '']]],
        bars: ['近七週訂單量', 'Orders, last 7 weeks', ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7'], [58, 70, 54, 78, 88, 74, 100]],
        rows: ['最新訂單', 'Latest orders', [['客戶 A｜精密零件 600 件', 'Client A · 600 precision parts', '已排程', 'Scheduled'], ['客戶 C｜外殼 1,200 件', 'Client C · 1,200 housings', '待確認', 'Check', 1], ['客戶 D｜組裝件 300 件', 'Client D · 300 assemblies', '已出貨', 'Shipped'], ['客戶 F｜密封圈 5,000 件', 'Client F · 5,000 seals', '生產中', 'In production']]],
        hint: ['客戶 C 的交期與機台保養排程重疊，建議提前一天開工。', 'Client C\'s due date overlaps machine maintenance. Start one day earlier.'],
      },
      stock: {
        kpi: [['庫存品項', 'Stock items', 342, 0, '', ''], ['低於安全量', 'Below safety level', 6, 0, '', ['需留意', 'watch'], 1], ['平均週轉', 'Average turnover', 38, 0, [' 天', ' d'], '-4']],
        bars: ['各類別庫存水位', 'Stock level by category', ['A', 'B', 'C', 'D', 'E', 'F', 'G'], [82, 34, 61, 92, 48, 27, 70]],
        rows: ['補貨提醒', 'Replenishment alerts', [['B-204 軸承座', 'B-204 bearing seat', '9 天後缺貨', '9 days left', 1], ['C-118 密封圈', 'C-118 seal ring', '12 天後缺貨', '12 days left', 1], ['A-077 外殼', 'A-077 housing', '14 天後缺貨', '14 days left', 1], ['D-310 螺絲組', 'D-310 screw set', '庫存充足', 'Sufficient']]],
        hint: ['依近 12 週出貨量，B-204 建議本週下單 800 件。請購單草稿已備妥。', 'Based on 12 weeks of shipments, order 800 units of B-204 this week. A draft requisition is ready.'],
      },
      ar: {
        kpi: [['應收帳款', 'Receivables', 3.86, 2, 'M', 'NT$'], ['逾期帳款', 'Overdue', 2, 0, '', ['筆', 'items'], 1], ['平均收款天數', 'Days to collect', 41, 0, '', '-3']],
        bars: ['近七個月收款', 'Collections, last 7 months', ['5', '6', '7', '8', '9', '10', '11'], [64, 72, 58, 80, 76, 91, 85]],
        rows: ['帳款追蹤', 'Receivables follow-up', [['客戶 B｜NT$ 420,000', 'Client B · NT$ 420,000', '逾期 12 天', '12 days overdue', 1], ['客戶 E｜NT$ 186,000', 'Client E · NT$ 186,000', '逾期 5 天', '5 days overdue', 1], ['客戶 A｜NT$ 760,000', 'Client A · NT$ 760,000', '本週到期', 'Due this week'], ['客戶 D｜NT$ 255,000', 'Client D · NT$ 255,000', '已入帳', 'Received']]],
        hint: ['已依往來紀錄擬好兩封語氣合宜的提醒信，等您確認後寄出。', 'Two suitably worded reminders are drafted from the account history, awaiting your approval.'],
      },
    }
    let mod = 'order'
    const main = $('#demo-main')
    const drawMod = () => {
      const m = MODS[mod], k = isEn() ? 1 : 0, v = (a) => (Array.isArray(a) ? a[k] : a)
      main.innerHTML = `<div class="kpis">${m.kpi.map((x) => `<div class="kpi"><span>${x[k]}</span><b><span data-n="${x[2]}" data-d="${x[3]}">0</span>${v(x[4])}</b><em class="${x[6] ? 'warn' : ''}">${v(x[5])}</em></div>`).join('')}</div>
        <div class="panel2"><div class="box"><h6>${m.bars[k]}<small>${L('範例資料', 'SAMPLE DATA')}</small></h6><div class="bars">${m.bars[3].map((v, i) => `<div><b>${v}</b><i style="--h:${v};--i:${i}"></i><span>${m.bars[2][i]}</span></div>`).join('')}</div></div>
        <div class="box"><h6>${m.rows[k]}</h6><ul class="rows">${m.rows[2].map((r, i) => `<li style="--i:${i}"><span>${r[k]}</span><small class="${r[4] ? 'warn' : ''}">${r[2 + k]}</small></li>`).join('')}</ul></div></div>
        <div class="ai-hint">${ic('sparkles')}<span><b>${L('AI 提醒', 'AI insight')}</b>　${m.hint[k]}</span></div>`
      $$('[data-n]', main).forEach((el) => { const to = Number(el.dataset.n), d = Number(el.dataset.d); tween(900, (p) => { el.textContent = fmt(to * p, d) }) })
    }
    const QA = [
      ['這個月哪些料快缺貨？', 'Which items will run short this month?', '依近 12 週的出貨紀錄，有 3 個料號可能在兩週內低於安全庫存：\n・B-204 軸承座：預估 9 天後\n・C-118 密封圈：預估 12 天後\n・A-077 外殼：預估 14 天後\n建議本週先下 B-204 的採購單。需要我先擬好請購單草稿嗎？', 'From 12 weeks of shipments, 3 items may fall below safety stock within two weeks:\n· B-204 bearing seat: about 9 days\n· C-118 seal ring: about 12 days\n· A-077 housing: about 14 days\nI suggest ordering B-204 this week. Shall I draft the requisition?'],
      ['整理上週的客訴重點', 'Summarise last week\'s complaints', '上週共 14 件客訴，重點有三項：\n1. 交期延遲 6 件，集中在同一條產線\n2. 包裝破損 5 件，都是同一家貨運\n3. 規格不符 3 件，已轉品保確認\n建議先與貨運商檢討包裝方式。', 'There were 14 complaints last week, in three groups:\n1. Late delivery: 6, mostly one production line\n2. Damaged packaging: 5, all one carrier\n3. Spec mismatch: 3, passed to quality assurance\nI suggest reviewing packaging with the carrier first.'],
      ['下週有交期風險的訂單？', 'Orders at risk next week?', '下週出貨的 23 張訂單中，有 2 張需要留意：\n・客戶 C：關鍵料尚未到廠，預估延遲 2 天\n・客戶 F：與機台保養排程重疊\n其餘 21 張進度正常。要我通知業務先與客戶溝通嗎？', 'Of 23 orders shipping next week, 2 need attention:\n· Client C: a key material has not arrived, about 2 days late\n· Client F: overlaps machine maintenance\nThe other 21 are on track. Shall I ask sales to contact the customers?'],
    ]
    const log = $('#chat-log'), asks = $('#asks')
    let busy = false, greeted = false
    const say = (cls, text, typed) => new Promise((res) => {
      const m = document.createElement('div'); m.className = 'msg ' + cls; log.append(m)
      const end = () => { m.textContent = text; log.scrollTop = log.scrollHeight; res() }
      if (!typed || reduce) return end()
      const caret = document.createElement('span'); caret.className = 'caret'
      let i = 0
      const step = () => { i += 2; m.textContent = text.slice(0, i); m.append(caret); log.scrollTop = log.scrollHeight; if (i < text.length) setTimeout(step, 22); else end() }
      setTimeout(step, 350)
    })
    const drawAsks = () => { asks.innerHTML = QA.map((q, i) => `<button type="button" data-q="${i}" ${busy ? 'disabled' : ''}>${esc(q[isEn() ? 1 : 0])}</button>`).join('') }
    const greet = () => { log.innerHTML = ''; say('ai', L('您好，這是示意用的營運助理。請點選下方的問題，看看 AI 接上營運資料之後可以回答什麼。', 'Hello, I am a sample operations assistant. Pick a question below to see what AI can answer once it is connected to your operating data.')); greeted = true }
    asks.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-q]'); if (!b || busy) return
      const q = QA[Number(b.dataset.q)], k = isEn() ? 1 : 0
      busy = true; drawAsks()
      await say('me', q[k]); await say('ai', q[2 + k], true)
      busy = false; drawAsks()
    })
    demo.addEventListener('click', (e) => {
      const t = e.target.closest('[data-tab]'), m = e.target.closest('[data-mod]')
      if (t) {
        $$('[data-tab]', demo).forEach((x) => x.setAttribute('aria-selected', String(x === t)))
        $('#demo-erp').hidden = t.dataset.tab !== 'erp'; $('#demo-ai').hidden = t.dataset.tab !== 'ai'
        if (t.dataset.tab === 'ai' && !greeted) greet(); if (t.dataset.tab === 'erp') drawMod()
      }
      if (m) { auto = false; pickMod(m.dataset.mod) }
      if (t) auto = false
    })
    const pickMod = (k) => { mod = k; $$('[data-mod]', demo).forEach((x) => x.setAttribute('aria-selected', String(x.dataset.mod === k))); drawMod() }
    let auto = !reduce, demoSeen = false
    new IntersectionObserver((es) => { demoSeen = es[0].isIntersecting }, { threshold: 0.4 }).observe(demo)
    demo.addEventListener('pointerenter', () => { auto = false })
    setInterval(() => { if (auto && demoSeen && !document.hidden && !$('#demo-erp').hidden) { const ks = Object.keys(MODS); pickMod(ks[(ks.indexOf(mod) + 1) % ks.length]) } }, 5200)
    renderers.push(() => { drawMod(); drawAsks(); if (greeted && !busy) greet() })
  }

  // ---------- 流程頁：時間軸 ----------
  const tlItems = $('#tl-items')
  if (tlItems && D.STAGES) {
    renderers.push(() => {
      tlItems.innerHTML = D.STAGES.map((s, i) => {
        const [t, d, out, need] = s[isEn() ? 'en' : 'zh']
        return `<article class="tl-item" data-n="${String(i + 1).padStart(2, '0')}"><div><span class="tag hot">${L('階段', 'Stage')} ${i + 1} / ${D.STAGES.length}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></div>
          <div><h4>${L('這個階段的產出', 'WHAT YOU GET')}</h4><ul class="check">${out.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
          <div><h4>${L('企業需要準備', 'WHAT WE NEED')}</h4><ul class="check">${need.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></article>`
      }).join('')
      reqScroll()
    })
  }

  // ---------- 應用情境 ----------
  const caseWrap = $('#cases')
  if (caseWrap && D.CASES) {
    const { IND, DEP, LV, CASES } = D
    const DIC = { sales: 'megaphone', cs: 'headset', ops: 'cog', fin: 'wallet', hr: 'users' }
    const q = new URLSearchParams(location.search)
    let ind = IND[q.get('ind')] ? q.get('ind') : 'all', dep = 'all'
    const match = (c, i, d) => (i === 'all' || c.ind.includes(i)) && (d === 'all' || c.dep === d)
    const draw = () => {
      const k = isEn() ? 1 : 0, lk = isEn() ? 'en' : 'zh'
      $('#f-ind').innerHTML = Object.keys(IND).map((i) => `<button class="chip" type="button" aria-pressed="${i === ind}" data-ind="${i}">${IND[i][k]}<small>${CASES.filter((c) => match(c, i, dep)).length}</small></button>`).join('')
      $('#f-dep').innerHTML = Object.keys(DEP).map((d) => `<button class="chip" type="button" aria-pressed="${d === dep}" data-dep="${d}">${DEP[d][k]}<small>${CASES.filter((c) => match(c, ind, d)).length}</small></button>`).join('')
      const list = CASES.filter((c) => match(c, ind, dep))
      $('#case-count').textContent = L(`符合條件的情境：${list.length} 項`, `${list.length} matching use case${list.length === 1 ? '' : 's'}`)
      caseWrap.innerHTML = list.length ? list.map((c, i) => `<article class="case spot" style="--i:${i}"><div class="case-top"><span class="bi">${ic(DIC[c.dep])}</span><div class="chips"><span class="tag">${DEP[c.dep][k]}</span><span class="tag ${c.lv === 2 ? 'hot' : ''}">${LV[c.lv][k]}</span></div></div><h3>${esc(c[lk][0])}</h3><p>${esc(c[lk][1])}</p><dl><dt>${L('需要的資料', 'DATA NEEDED')}</dt><dd>${esc(c[lk][2])}</dd><dt>${L('適用產業', 'INDUSTRIES')}</dt><dd>${c.ind.map((i) => IND[i][k]).join(L('、', ', '))}</dd></dl></article>`).join('')
        : `<div class="empty">${L('這個組合目前沒有整理好的情境，請換一個條件，或直接與我們討論。', 'No prepared use case for this combination yet. Try another filter or talk to us.')}</div>`
    }
    document.addEventListener('click', (e) => {
      const b = e.target.closest('.chip[data-ind], .chip[data-dep]'); if (!b) return
      if (b.dataset.ind) ind = b.dataset.ind; else dep = b.dataset.dep
      draw()
    })
    renderers.push(draw)
  }

  // ---------- 準備度自評：一次一題，雷達圖 ----------
  const wiz = $('#wiz')
  if (wiz && D.QS) {
    const { QS, DIMS } = D
    const ADVICE = [
      ['先從「轉型健檢」開始，把想解決的經營問題與優先順序定下來。', 'Start with the readiness review to settle the business problem and priorities.', 'services.html#s1'],
      ['建議先做「流程盤點與轉型藍圖」，找出最值得改善的環節。', 'Begin with process mapping and a roadmap to find the steps most worth improving.', 'services.html#s2'],
      ['資料是基礎。建議先評估「ERP 與系統整合」，讓資料集中、彼此相通。', 'Data comes first. Look at ERP and system integration so data is centralised and connected.', 'services.html#s3'],
      ['建議安排「人才培訓與工作坊」，依職務讓同仁實際操作。', 'Plan role-based, hands-on training and workshops for your teams.', 'services.html#s5'],
      ['建議優先建立「AI 使用規範」，先顧好資料與覆核責任。', 'Set an AI usage policy first to protect data and define review duties.', 'services.html#s6'],
    ]
    const ans = {}
    let cur = 0, shown = [0, 0, 0, 0, 0]
    const CX = 150, CY = 140, R = 96
    const pt = (i, v) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return [CX + Math.cos(a) * R * v, CY + Math.sin(a) * R * v] }
    const poly = (vs) => vs.map((v, i) => pt(i, v).map((n) => n.toFixed(1)).join(',')).join(' ')
    const drawRadar = (vs) => {
      const k = isEn() ? 1 : 0
      $('#radar').innerHTML = [1 / 3, 2 / 3, 1].map((s) => `<polygon class="web" points="${poly([s, s, s, s, s])}"/>`).join('') + DIMS.map((_, i) => { const [x, y] = pt(i, 1); return `<line class="axis" x1="${CX}" y1="${CY}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>` }).join('')
        + `<polygon class="area" points="${poly(vs.map((v) => Math.max(0.04, v)))}"/>` + vs.map((v, i) => { const [x, y] = pt(i, Math.max(0.04, v)); return `<circle class="pt" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>` }).join('')
        + DIMS.map((d, i) => { const [x, y] = pt(i, 1.2); return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}">${d[k]}</text>` }).join('')
    }
    const sums = () => DIMS.map((_, d) => QS.reduce((s, q, i) => s + (q[0] === d && ans[i] !== undefined ? ans[i] : 0), 0))
    const level = (pct) => pct < 34 ? ['起步期', 'Getting started', '先把目標與流程看清楚，再談工具，會走得比較穩。', 'Clarify goals and processes before tools. It is the steadier path.'] : pct < 67 ? ['試行期', 'Piloting', '已有基礎，適合挑一個小題目試行，用數字驗證成效。', 'The basics are in place. Pick one small use case and verify it with numbers.'] : ['擴散期', 'Scaling', '條件成熟，可以把有效的做法擴大，並把治理制度補齊。', 'Conditions are mature. Scale what works and complete your governance.']
    const drawRes = (animate) => {
      const en = isEn(), s = sums(), done = Object.keys(ans).length, full = done === QS.length
      const pct = Math.round((s.reduce((a, b) => a + b, 0) / 30) * 100), lv = level(pct), target = s.map((v) => v / 6), from = shown.slice()
      if (animate) tween(700, (p) => { shown = from.map((v, i) => v + (target[i] - v) * p); drawRadar(shown) }); else { shown = target; drawRadar(shown) }
      $('#r-num').textContent = done ? pct : '–'
      $('#r-done').textContent = L(`已回答 ${done} / ${QS.length} 題`, `${done} of ${QS.length} answered`)
      $('#r-title').textContent = full ? L(`目前階段：${lv[0]}`, `Current stage: ${lv[1]}`) : L('作答時，圖形會即時更新', 'The chart updates as you answer')
      $('#r-desc').textContent = full ? (en ? lv[3] : lv[2]) : L('五個面向各兩題，滿分 100。結果只留在您的瀏覽器。', 'Two questions for each of five dimensions, scored out of 100. Results stay in your browser.')
      const low = s.indexOf(Math.min(...s))
      $('#r-advice').hidden = !full
      $('#r-advice').innerHTML = full ? `<b>${L('建議的第一步', 'SUGGESTED FIRST STEP')}</b>${esc(ADVICE[low][en ? 1 : 0])} <a href="${ADVICE[low][2]}">${L('看服務內容', 'See the service')} →</a>` : ''
    }
    const drawQ = () => {
      const en = isEn(), k = en ? 1 : 0, n = QS.length
      const segs = `<div class="segs" aria-hidden="true">${QS.map((_, i) => `<i class="${ans[i] !== undefined ? 'done' : ''} ${i === cur ? 'cur' : ''}"></i>`).join('')}</div>`
      if (cur >= n) {
        const s = sums(), pct = Math.round((s.reduce((a, b) => a + b, 0) / 30) * 100), lv = level(pct)
        wiz.innerHTML = `<div class="wiz-top"><span class="tag hot">${L('作答完成', 'COMPLETE')}</span><span>${n} / ${n}</span></div>${segs}
          <div class="wiz-q"><h2>${L(`您的準備度為 ${pct} 分，屬於「${lv[0]}」`, `Your readiness score is ${pct}: ${lv[1]}`)}</h2>
          <div class="cmp" style="margin:0 0 26px">${DIMS.map((d, i) => `<div><span>${d[k]}</span><i><u style="width:${(s[i] / 6) * 100}%;background:var(--grad)"></u></i><span>${s[i]} / 6</span></div>`).join('')}</div>
          <div class="cta-row no-print"><a class="btn" href="contact.html">${L('與顧問討論結果', 'Discuss the result')}</a><button class="btn ghost" type="button" data-w="print">${L('列印結果', 'Print')}</button><button class="btn ghost" type="button" data-w="reset">${L('重新作答', 'Start over')}</button></div></div>`
        return
      }
      const q = QS[cur]
      wiz.innerHTML = `<div class="wiz-top"><span class="tag hot">${DIMS[q[0]][k]}</span><span>${L('第', 'Q')} ${cur + 1} / ${n}${L(' 題', '')}</span></div>${segs}
        <div class="wiz-q"><h2>${esc(en ? q[2] : q[1])}</h2><div class="opts">${(en ? q[4] : q[3]).map((o, v) => `<button class="opt ${ans[cur] === v ? 'sel' : ''}" type="button" data-v="${v}"><i>${'ABCD'[v]}</i>${esc(o)}</button>`).join('')}</div></div>
        <div class="wiz-nav"><button class="btn ghost sm" type="button" data-w="back" ${cur ? '' : 'disabled style="visibility:hidden"'}>${L('← 上一題', '← Back')}</button><small>${L('選擇最接近現況的答案，也可按鍵盤 1–4', 'Choose the closest answer, or press 1–4')}</small></div>`
    }
    const pick = (v) => {
      if (cur >= QS.length || v < 0 || v > 3) return
      ans[cur] = v; $$('.opt', wiz).forEach((o, i) => o.classList.toggle('sel', i === v)); drawRes(true)
      const at = cur
      setTimeout(() => { if (cur === at) { cur++; drawQ() } }, reduce ? 0 : 340)
    }
    wiz.addEventListener('click', (e) => {
      const o = e.target.closest('.opt'), w = e.target.closest('[data-w]')
      if (o) pick(Number(o.dataset.v))
      if (w?.dataset.w === 'back') { cur = Math.max(0, cur - 1); drawQ() }
      if (w?.dataset.w === 'print') window.print()
      if (w?.dataset.w === 'reset') { for (const k of Object.keys(ans)) delete ans[k]; cur = 0; drawQ(); drawRes(true) }
    })
    document.addEventListener('keydown', (e) => {
      if (/^[1-4]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') && wiz.getBoundingClientRect().top < innerHeight && wiz.getBoundingClientRect().bottom > 0) pick(Number(e.key) - 1)
    })
    renderers.push(() => { drawQ(); drawRes(false) })
  }

  // ---------- 工時試算 ----------
  const calc = $('#calc')
  if (calc) {
    const draw = () => {
      const h = Math.max(0, Number($('#c-hours').value) || 0), p = Math.max(0, Number($('#c-people').value) || 0), r = Number($('#c-rate').value)
      const all = h * p * 52 / 12, out = all * (r / 100)
      $('#c-rate-out').textContent = r + '%'
      $('#c-out').textContent = fmt(out, 0)
      $('#c-days').textContent = L(`約等於每月 ${fmt(out / 8, 1)} 個工作天`, `About ${fmt(out / 8, 1)} working days a month`)
      $('#c-now').textContent = fmt(all, 0) + ' h'; $('#c-after').textContent = fmt(all - out, 0) + ' h'
      $('#c-bar').style.width = 100 - r + '%'
    }
    calc.addEventListener('input', draw); renderers.push(draw)
  }

  // ---------- 洽詢需求單：即時摘要 ----------
  const form = $('#inquiry')
  if (form) {
    const HINT = { diag: ['例如：想知道公司適不適合導入 AI、該從哪個部門開始。', 'e.g. We want to know whether AI suits us and which team should start.'], erp: ['例如：進銷存與會計各用一套系統，資料要人工重複輸入。', 'e.g. Stock and accounting run on separate systems, so data is typed twice.'], ai: ['例如：想改善報價流程，目前從詢價到報價平均要三天。', 'e.g. We want to improve quoting; it takes three days from enquiry to quote.'], train: ['例如：業務與客服共 20 人，希望學會用 AI 寫提案與回覆客戶。', 'e.g. 20 sales and service staff should learn to draft proposals and replies with AI.'] }
    const KIND = { diag: ['轉型健檢', 'Readiness review'], erp: ['ERP 與系統整合', 'ERP & integration'], ai: ['AI 應用導入', 'AI adoption'], train: ['培訓與治理', 'Training & governance'] }
    const rows = () => { const k = isEn() ? 1 : 0, f = form; return [[L('洽詢項目', 'Topic'), KIND[f.kind.value][k]], [L('公司名稱', 'Company'), f.company.value], [L('產業', 'Industry'), f.industry.value], [L('員工人數', 'Headcount'), f.size.value], [L('聯絡人', 'Contact'), f.person.value], [L('電話', 'Phone'), f.phone.value], [L('電子郵件', 'Email'), f.email.value], [L('需求說明', 'Needs'), f.need.value]] }
    const draw = () => {
      form.need.placeholder = L(...HINT[form.kind.value])
      $('#sheet-dl').innerHTML = rows().map((r) => { const v = String(r[1]).trim(); return `<dt>${r[0]}</dt><dd class="${v ? '' : 'nil'}">${v ? esc(v) : '—'}</dd>` }).join('')
    }
    const valid = () => {
      const f = form, err = $('#f-err')
      if (!f.company.value.trim() || !f.person.value.trim() || !f.need.value.trim()) { err.textContent = L('請先填寫公司名稱、聯絡人與需求說明。', 'Please fill in company, contact person and your needs first.'); return false }
      if (!f.agree.checked) { err.textContent = L('請先勾選同意事項。', 'Please tick the consent box first.'); return false }
      err.textContent = ''; return true
    }
    form.addEventListener('input', draw); form.addEventListener('change', draw)
    form.addEventListener('submit', (e) => e.preventDefault())
    $('#copy').addEventListener('click', async (e) => {
      if (!valid()) return
      const text = `${L('理高緒管理顧問｜洽詢需求單', 'Ligaoxu Management Consulting | Enquiry sheet')}\n${new Date().toLocaleDateString(isEn() ? 'en-GB' : 'zh-TW')}\n\n` + rows().filter((r) => String(r[1]).trim()).map((r) => `${r[0]}：${String(r[1]).trim()}`).join('\n')
      const lab = $('span', e.currentTarget)
      try { await navigator.clipboard.writeText(text); lab.textContent = L('已複製', 'Copied') } catch { lab.textContent = L('請手動選取複製', 'Please copy manually') }
      setTimeout(() => { lab.textContent = L('複製摘要', 'Copy summary') }, 2200)
    })
    $('#print').addEventListener('click', () => { if (valid()) window.print() })
    renderers.push(draw)
  }

  // ---------- 快速導覽 ----------
  const pal = $('#palette'), palQ = $('#pal-q'), palList = $('#pal-list')
  const PAL = [
    ['index.html', '首頁', 'Home', 'home', 0], ['services.html', '服務項目', 'Services', 'service', 0],
    ['services.html#s3', 'ERP 與系統整合', 'ERP & system integration', 'erp 系統 進銷存 整合', 1], ['services.html#s4', 'AI 應用導入', 'AI adoption', 'ai 人工智慧 導入', 1],
    ['index.html#demo', '互動展示：ERP 儀表板與 AI 助理', 'Live demo: ERP dashboard & AI assistant', 'demo 展示 儀表板', 1],
    ['process.html', '導入流程', 'How we work', 'process 階段', 0], ['process.html#faq', '常見問題', 'FAQ', 'faq 問題', 1],
    ['scenarios.html', '應用情境', 'Use cases', 'case 情境 產業', 0], ['assessment.html', '準備度自評', 'Readiness self-check', '自評 測驗 quiz', 0],
    ['assessment.html#calc-sec', '工時試算', 'Time estimate', '試算 calculator 工時', 1], ['about.html', '關於我們', 'About', 'about 公司', 0], ['contact.html', '聯絡洽詢', 'Contact', 'contact 聯絡 洽詢', 0],
    ['@theme', '切換明亮／暗黑', 'Toggle light / dark', 'theme 主題 dark light 明亮 暗黑', 2], ['@lang', '切換為 English', '切換為中文', 'language 語言 english 中文', 2],
  ]
  let palSel = 0, palHits = []
  const drawPal = () => {
    const q = palQ.value.trim().toLowerCase(), k = isEn() ? 2 : 1, T = [L('頁面', 'PAGE'), L('區塊', 'SECTION'), L('指令', 'ACTION')]
    palHits = PAL.filter((p) => !q || (p[1] + p[2] + p[3]).toLowerCase().includes(q))
    palSel = clamp(palSel, 0, Math.max(0, palHits.length - 1))
    palList.innerHTML = palHits.length ? palHits.map((p, i) => `<button class="pal-item" type="button" role="option" aria-selected="${i === palSel}" data-i="${i}"><b>${esc(p[k])}</b><small>${T[p[4]]}</small></button>`).join('') : `<div class="pal-empty">${L('找不到符合的項目', 'No matching item')}</div>`
    $('[aria-selected="true"]', palList)?.scrollIntoView({ block: 'nearest' })
  }
  const runPal = (p) => { if (!p) return; pal.close(); if (p[0] === '@theme') toggleTheme(); else if (p[0] === '@lang') toggleLang(); else location.href = p[0] }
  function openPal() { if (!pal?.showModal || pal.open) return; palQ.value = ''; palSel = 0; drawPal(); pal.showModal(); palQ.focus() }
  if (pal) {
    palQ.addEventListener('input', () => { palSel = 0; drawPal() })
    palQ.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); palSel = (palSel + (e.key === 'ArrowDown' ? 1 : -1) + palHits.length) % Math.max(1, palHits.length); drawPal() }
      if (e.key === 'Enter') { e.preventDefault(); runPal(palHits[palSel]) }
    })
    palList.addEventListener('click', (e) => { const b = e.target.closest('.pal-item'); if (b) runPal(palHits[Number(b.dataset.i)]) })
    palList.addEventListener('pointermove', (e) => { const b = e.target.closest('.pal-item'); if (b && Number(b.dataset.i) !== palSel) { palSel = Number(b.dataset.i); $$('.pal-item', palList).forEach((x, i) => x.setAttribute('aria-selected', String(i === palSel))) } })
    pal.addEventListener('click', (e) => { if (e.target === pal) pal.close() })
    if (!/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) $$('.kbd-btn kbd').forEach((k) => { k.textContent = 'Ctrl K' })
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') toggleMenu(false)
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')
    if ((e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); openPal() }
  })

  applyTheme(root.dataset.theme || 'dark')
  applyLocale(locale())
  onScroll()
})()
