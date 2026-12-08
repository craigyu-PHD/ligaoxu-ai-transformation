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
      const lastIt = tl.querySelector('.tl-item:last-child'), end = lastIt ? Math.max(0, r.bottom - lastIt.getBoundingClientRect().top - 42) : 0
      tl.style.setProperty('--tl-end', end + 'px')
      tl.style.setProperty('--tp', clamp((mid - r.top) / Math.max(1, r.height - end), 0, 1).toFixed(4))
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
  if (tl && 'ResizeObserver' in window) new ResizeObserver(reqScroll).observe(tl)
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
  window.LGXU = { $, $$, L, isEn, esc, fmt, tween, reduce, renderers, themers }
  const SEL = '.reveal, .img-reveal, .shot'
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

  // ---------- 流程頁：時間軸 ----------
  const tlItems = $('#tl-items')
  if (tlItems && D.STAGES) {
    renderers.push(() => {
      const FX = ['target', 'mapping', 'pilot', 'scale', 'loop']
      tlItems.innerHTML = D.STAGES.map((s, i) => {
        const [t, d, out, need] = s[isEn() ? 'en' : 'zh']
        return `<article class="tl-item" data-n="${String(i + 1).padStart(2, '0')}"><div class="tl-vis"><canvas class="fx" data-fx="${FX[i]}" aria-hidden="true"></canvas><span>${L('階段', 'STAGE')} ${i + 1} / ${D.STAGES.length}</span></div>
          <div class="tl-body"><h3>${esc(t)}</h3><p>${esc(d)}</p><details class="tl-more"><summary>${L('看細節：產出與需要準備的事', 'Details: deliverables and what we need')}</summary><div class="tl-cols">
          <div><h4>${L('這個階段的產出', 'WHAT YOU GET')}</h4><ul class="check">${out.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
          <div><h4>${L('企業需要準備', 'WHAT WE NEED')}</h4><ul class="check">${need.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div></details></div></article>`
      }).join('')
      reqScroll()
    })
  }

  // ---------- 應用情境 ----------
  const caseWrap = $('#cases')
  if (caseWrap && D.CASES) {
    const { IND, DEP, LV, CASES } = D
    const SCN = { sales: 'funnel', cs: 'dCs', ops: 'dOps', fin: 'dFin', hr: 'dHr' }
    const cv = $('#cx-cv'), cap = $('#cx-cap')
    const q = new URLSearchParams(location.search)
    let ind = IND[q.get('ind')] ? q.get('ind') : 'all', dep = 'all', act = 0, list = []
    const match = (c, i, d) => (i === 'all' || c.ind.includes(i)) && (d === 'all' || c.dep === d)
    const focus = (i) => {
      act = i
      $$('.case', caseWrap).forEach((el, j) => { el.classList.toggle('on', j === i); el.querySelector('.case-h').setAttribute('aria-expanded', String(j === i)) })
      const c = list[i]; if (!c) { cap.innerHTML = ''; return }
      const k = isEn() ? 1 : 0, lk = isEn() ? 'en' : 'zh'
      cap.innerHTML = `<small>${DEP[c.dep][k]} · ${LV[c.lv][k]}</small><b>${esc(c[lk][0])}</b><span>${String(i + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}</span>`
      if (window.LGXFX) window.LGXFX.swap(cv, SCN[c.dep]); else cv.dataset.fx = SCN[c.dep]
    }
    const draw = () => {
      const k = isEn() ? 1 : 0, lk = isEn() ? 'en' : 'zh'
      $('#f-ind').innerHTML = Object.keys(IND).map((i) => `<button class="chip" type="button" aria-pressed="${i === ind}" data-ind="${i}">${IND[i][k]}<small>${CASES.filter((c) => match(c, i, dep)).length}</small></button>`).join('')
      $('#f-dep').innerHTML = Object.keys(DEP).map((d) => `<button class="chip" type="button" aria-pressed="${d === dep}" data-dep="${d}">${DEP[d][k]}<small>${CASES.filter((c) => match(c, ind, d)).length}</small></button>`).join('')
      list = CASES.filter((c) => match(c, ind, dep))
      $('#case-count').textContent = L(`符合條件的情境：${list.length} 項`, `${list.length} matching use case${list.length === 1 ? '' : 's'}`)
      caseWrap.closest('.cx').classList.toggle('none', !list.length)
      caseWrap.innerHTML = list.length ? list.map((c, i) => `<article class="case" style="--i:${i}"><button class="case-h" type="button" aria-expanded="false" data-i="${i}"><span class="cn">${String(i + 1).padStart(2, '0')}</span><b>${esc(c[lk][0])}</b><span class="tag">${DEP[c.dep][k]}</span><span class="tag ${c.lv === 2 ? 'hot' : ''}">${LV[c.lv][k]}</span></button><div class="sx"><div class="sxi"><p>${esc(c[lk][1])}</p><dl><dt>${L('需要的資料', 'DATA NEEDED')}</dt><dd>${esc(c[lk][2])}</dd><dt>${L('適用產業', 'INDUSTRIES')}</dt><dd>${c.ind.map((i) => IND[i][k]).join(L('、', ', '))}</dd></dl></div></div></article>`).join('')
        : `<div class="empty">${L('這個組合目前沒有整理好的情境，請換一個條件，或直接與我們討論。', 'No prepared use case for this combination yet. Try another filter or talk to us.')}</div>`
      focus(Math.min(act, Math.max(0, list.length - 1)))
    }
    document.addEventListener('click', (e) => {
      const h = e.target.closest('.case-h'); if (h) { focus(+h.dataset.i); return }
      const b = e.target.closest('.chip[data-ind], .chip[data-dep]'); if (!b) return
      if (b.dataset.ind) ind = b.dataset.ind; else dep = b.dataset.dep
      act = 0; draw()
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
