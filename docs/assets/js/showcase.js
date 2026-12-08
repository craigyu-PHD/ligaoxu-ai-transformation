// 理高緒管理顧問｜首頁展示：營運中心自動演示、導入階段。所有數字皆為範例資料。
(() => {
  const U = window.LGXU
  if (!U) return
  const { $, $$, L, isEn, esc, fmt, tween, reduce, renderers } = U
  const D = window.LGX || {}
  const k = () => (isEn() ? 1 : 0)
  const C = { c: 'var(--g1)', b: 'var(--g2)', v: 'var(--g3)', h: 'var(--hot)', o: 'var(--ok)' }

  // ---------- 圖表元件 ----------
  const pts = (vals, w, h, pad = 6) => { const mx = Math.max(...vals), mn = Math.min(...vals), r = mx - mn || 1; return vals.map((v, i) => [(i / (vals.length - 1)) * w, h - pad - ((v - mn) / r) * (h - pad * 2)]) }
  const smooth = (p) => p.reduce((s, q, i) => { if (!i) return `M${q[0].toFixed(1)} ${q[1].toFixed(1)}`; const a = p[i - 1], mx = (a[0] + q[0]) / 2; return s + ` C${mx.toFixed(1)} ${a[1].toFixed(1)} ${mx.toFixed(1)} ${q[1].toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}` }, '')
  const spark = (vals, col = C.c) => { const p = pts(vals, 96, 30, 4); return `<svg class="spark" viewBox="0 0 96 30" preserveAspectRatio="none" aria-hidden="true"><path d="${smooth(p)}" pathLength="1" class="draw" style="stroke:${col}"/></svg>` }
  let gid = 0
  const area = (a, b, labels) => {
    const W = 600, H = 210, all = a.concat(b || []), mx = Math.max(...all) * 1.08, mn = Math.min(...all) * 0.86
    const P = (vals) => vals.map((v, i) => [(i / (vals.length - 1)) * W, H - 22 - ((v - mn) / (mx - mn)) * (H - 40)])
    const pa = P(a), id = 'ga' + ++gid, last = pa[pa.length - 1]
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--g2)" stop-opacity=".42"/><stop offset="1" stop-color="var(--g2)" stop-opacity="0"/></linearGradient></defs>
      ${[0, 1, 2, 3].map((i) => `<line class="grid" x1="0" x2="${W}" y1="${14 + i * 58}" y2="${14 + i * 58}"/>`).join('')}
      <path class="fillin" d="${smooth(pa)} L${W} ${H - 22} L0 ${H - 22} Z" fill="url(#${id})"/>
      ${b ? `<path class="target" d="${smooth(P(b))}"/>` : ''}
      <path class="draw main" d="${smooth(pa)}" pathLength="1"/>
      <circle class="ping" cx="${last[0] - 3}" cy="${last[1]}" r="5"/><circle class="dot" cx="${last[0] - 3}" cy="${last[1]}" r="4"/>
      ${labels.map((t, i) => `<text x="${(i / (labels.length - 1)) * (W - 24) + 12}" y="${H - 4}" text-anchor="middle">${t}</text>`).join('')}</svg>`
  }
  const donut = (parts, center, sub) => {
    const tot = parts.reduce((s, p) => s + p[0], 0); let acc = 0
    return `<div class="donut"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="trk" cx="60" cy="60" r="46"/>${parts.map((p, i) => { const v = (p[0] / tot) * 100, s = `<circle class="seg" cx="60" cy="60" r="46" pathLength="100" style="stroke:${p[1]};stroke-dasharray:${(v - 1.2).toFixed(2)} 100;stroke-dashoffset:${(-acc).toFixed(2)};--i:${i}"/>`; acc += v; return s }).join('')}</svg><div class="dc"><b>${center}</b><small>${sub}</small></div>
      <ul>${parts.map((p) => `<li><i style="background:${p[1]}"></i>${p[2]}<b>${p[0]}</b></li>`).join('')}</ul></div>`
  }
  const gauge = (val, label, col, suffix = '%') => `<div class="gauge"><svg viewBox="0 0 120 70" aria-hidden="true"><path class="trk" d="M10 62 A50 50 0 0 1 110 62"/><path class="seg" d="M10 62 A50 50 0 0 1 110 62" pathLength="100" style="stroke:${col};stroke-dasharray:${val} 100"/>${Array.from({ length: 11 }, (_, i) => { const a = Math.PI - (i / 10) * Math.PI; return `<line class="tk" x1="${(60 + Math.cos(a) * 40).toFixed(1)}" y1="${(62 - Math.sin(a) * 40).toFixed(1)}" x2="${(60 + Math.cos(a) * 36).toFixed(1)}" y2="${(62 - Math.sin(a) * 36).toFixed(1)}"/>` }).join('')}<line class="needle" x1="60" y1="62" x2="60" y2="24" style="--r:${(-90 + val * 1.8).toFixed(1)}deg"/><circle class="hub" cx="60" cy="62" r="4"/></svg><b><span data-n="${val}" data-d="${val % 1 ? 1 : 0}">0</span>${suffix}</b><small>${label}</small></div>`
  const rbar = (items, center, sub) => `<div class="rbar"><div class="rb-v"><svg viewBox="0 0 120 120" aria-hidden="true">${items.map((x, i) => { const r = 54 - i * 7; return `<circle class="trk" cx="60" cy="60" r="${r}" pathLength="100"/><circle class="seg" cx="60" cy="60" r="${r}" pathLength="100" style="stroke:${x[2]};--v:${(x[1] * 0.75).toFixed(1)};--i:${i}"/>` }).join('')}</svg><div class="dc"><b>${center}</b><small>${sub}</small></div></div><ul>${items.map((x) => `<li><i style="background:${x[2]}"></i>${x[0]}<b>${x[1]}</b></li>`).join('')}</ul></div>`
  const polar = (items, center) => {
    const mx = Math.max(...items.map((x) => x[0])), n = items.length
    const seg = (x, i) => { const r = 14 + 40 * Math.sqrt(x[0] / mx), a0 = -Math.PI / 2 + (i / n) * 2 * Math.PI + 0.03, a1 = -Math.PI / 2 + ((i + 1) / n) * 2 * Math.PI - 0.03; const p = (a) => `${(60 + Math.cos(a) * r).toFixed(1)} ${(60 + Math.sin(a) * r).toFixed(1)}`; return `<path class="pa" d="M60 60 L${p(a0)} A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${p(a1)} Z" style="fill:${x[1]};--i:${i}"/>` }
    return `<div class="donut polar"><svg viewBox="0 0 120 120" aria-hidden="true">${[18, 34, 50].map((r) => `<circle class="pg" cx="60" cy="60" r="${r}"/>`).join('')}${items.map(seg).join('')}<circle class="pc" cx="60" cy="60" r="12"/></svg><div class="dc"><b>${center}</b></div><ul>${items.map((x) => `<li><i style="background:${x[1]}"></i>${x[2]}<b>${x[0]}%</b></li>`).join('')}</ul></div>`
  }
  const radar = (axes, a, b) => {
    const n = axes.length, pt = (v, i) => { const t = -Math.PI / 2 + (i / n) * 2 * Math.PI; return [60 + Math.cos(t) * 44 * v, 60 + Math.sin(t) * 44 * v] }
    const poly = (vals) => vals.map((v, i) => pt(v / 100, i).map((q) => q.toFixed(1)).join(' ')).join(' ')
    return `<div class="radar"><svg viewBox="0 0 120 120" aria-hidden="true">${[0.25, 0.5, 0.75, 1].map((k) => `<polygon class="rg" points="${poly(axes.map(() => k * 100))}"/>`).join('')}${axes.map((_, i) => { const q = pt(1, i); return `<line class="rg" x1="60" y1="60" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}"/>` }).join('')}<polygon class="rb" points="${poly(b)}"/><polygon class="ra" points="${poly(a)}"/>${a.map((v, i) => { const q = pt(v / 100, i); return `<circle class="rd" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="2.4" style="--i:${i}"/>` }).join('')}</svg>${axes.map((t, i) => { const q = pt(1.24, i); return `<span style="left:${(q[0] / 1.2).toFixed(1)}%;top:${(q[1] / 1.2).toFixed(1)}%">${t}</span>` }).join('')}</div>`
  }
  const heat = (rows, cols, seed) => { let s = seed, out = ''; for (let r = 0; r < rows.length; r++) { out += `<span class="hl">${rows[r]}</span>`; for (let c = 0; c < cols; c++) { s = (s * 9301 + 49297) % 233280; const o = 0.12 + 0.88 * Math.pow(s / 233280, 1.4); out += `<i style="--o:${o.toFixed(2)};--i:${r * cols + c}"></i>` } } return `<div class="heat" style="--cols:${cols}">${out}</div>` }
  const count = (el) => $$('[data-n]', el).forEach((n) => { const to = Number(n.dataset.n), d = Number(n.dataset.d || 0); tween(1000, (p) => { n.textContent = fmt(to * p, d) }) })
  const kpis = (list) => `<div class="okpis">${list.map((x, i) => `<div class="okpi" style="--i:${i}"><span>${x[k()]}</span><b>${x[6] || ''}<span data-n="${x[2]}" data-d="${x[3]}">0</span>${x[4] || ''}</b><em class="${x[7] ? 'warn' : ''}">${Array.isArray(x[5]) ? x[5][k()] : x[5]}</em>${spark(x[8], x[7] ? C.h : i % 2 ? C.v : C.c)}</div>`).join('')}</div>`
  const box = (title, body, cls = '', tag) => `<div class="obox ${cls}"><h6>${title}<small>${tag || L('範例資料', 'SAMPLE')}</small></h6>${body}</div>`

  // ---------- 營運中心 ----------
  const oc = $('#oc')
  if (oc) {
    const side = $('#oc-side'), main = $('#oc-main'), autoBtn = $('#oc-auto')
    let cur = 0, auto = !reduce, seen = false, token = 0, timers = []
    const T = (fn, ms) => { const id = setTimeout(fn, reduce ? 0 : ms); timers.push(id); return id }
    const wait = (ms, tk) => new Promise((res, rej) => { if (reduce) return res(); T(() => (tk === token ? res() : rej(new Error('x'))), ms) })
    const type = async (el, text, tk, speed = 26) => { if (reduce) { el.textContent = text; return } for (let i = 1; i <= text.length; i++) { if (tk !== token) throw new Error('x'); el.textContent = text.slice(0, i); await wait(speed, tk) } }
    const I = {
      grid: '<path d="M3 3h7v7H3zM14 3h7v4h-7zM14 11h7v10h-7zM3 14h7v7H3z"/>', gantt: '<path d="M4 6h9M8 12h12M4 18h7"/>', boxes: '<path d="M3 8l9-5 9 5-9 5-9-5zM3 8v8l9 5 9-5V8M12 13v8"/>',
      coin: '<path d="M4 19V5M4 19h16M8 15v-4M12 15V8M16 15v-6"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>', doc: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>', flow: '<path d="M4 4h6v5H4zM14 15h6v5h-6zM7 9v4a2 2 0 0 0 2 2h5"/>',
    }
    const svg = (n) => `<svg class="oi" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`

    const S = [
      { id: 'overview', n: ['營運總覽', 'Overview'], i: 'grid', dur: 9000, draw(el) {
        const feed = [['09:42', '訂單 SO-1287 已排入 3 號機', 'Order SO-1287 scheduled on machine 3', C.c], ['09:44', 'B-204 低於安全庫存，請購草稿已建立', 'B-204 below safety stock. Draft requisition created', C.h], ['09:47', '客戶 E 貨款入帳 NT$ 186,000', 'Payment received from Client E: NT$ 186,000', C.o], ['09:51', 'AI 已整理昨日生產日報', 'AI compiled yesterday\'s production digest', C.v], ['09:55', '客戶 C 交期風險已通知業務', 'Sales notified of delivery risk for Client C', C.h]]
        el.innerHTML = kpis([['本月營收', 'Revenue this month', 12.8, 1, 'M', '+8.2%', 'NT$ ', 0, [6, 7, 6.5, 8, 9, 8.6, 10, 11, 12.8]], ['本月訂單', 'Orders this month', 128, 0, '', '+12%', '', 0, [58, 70, 54, 78, 88, 74, 100, 128]], ['準時交貨率', 'On-time delivery', 96.4, 1, '%', '+1.8', '', 0, [92, 93, 91, 94, 95, 94.6, 96.4]], ['待處理異常', 'Open exceptions', 3, 0, '', ['需留意', 'watch'], '', 1, [7, 6, 6, 5, 4, 5, 3]]])
          + `<div class="ogrid g-21">${box(L('營收與目標｜近 12 週', 'Revenue vs target · 12 weeks'), area([62, 66, 61, 70, 74, 71, 78, 83, 80, 88, 92, 98], [60, 63, 66, 69, 72, 75, 78, 81, 84, 87, 90, 93], ['W1', 'W3', 'W5', 'W7', 'W9', 'W11']) + `<div class="lg"><span><i style="background:var(--g2)"></i>${L('實際', 'Actual')}</span><span><i class="dash"></i>${L('目標', 'Target')}</span></div>`)}
            ${box(L('訂單狀態', 'Order status'), donut([[46, C.b, L('生產中', 'In production')], [58, C.c, L('已出貨', 'Shipped')], [17, C.v, L('待出貨', 'To ship')], [7, C.h, L('待確認', 'To confirm')]], '128', L('張訂單', 'orders')))}</div>
          <div class="ogrid g-21">${box(L('機台稼動｜近 14 日', 'Machine utilisation · 14 days'), heat(['M1', 'M2', 'M3', 'M4', 'M5'], 14, 7) + `<div class="lg"><span>${L('低', 'Low')}</span><span class="ramp"></span><span>${L('高', 'High')}</span></div>`)}
            ${box(L('即時動態', 'Live feed'), '<ul class="feed" id="oc-feed"></ul>', '', '<i class="live"></i>LIVE')}</div>`
        const ul = $('#oc-feed', el)
        feed.forEach((f, i) => T(() => { const li = document.createElement('li'); li.innerHTML = `<i style="background:${f[3]}"></i><time>${f[0]}</time><span>${f[1 + k()]}</span>`; ul.prepend(li); while (ul.children.length > 4) ul.lastChild.remove() }, 500 + i * 1500))
      } },
      { id: 'production', n: ['生產排程', 'Production'], i: 'gantt', dur: 9000, draw(el) {
        const days = isEn() ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['一', '二', '三', '四', '五', '六', '日']
        const jobs = [['M1', [[0, 34, 'SO-1281', C.b], [37, 30, 'SO-1284', C.c], [70, 22, 'SO-1290', C.v]]], ['M2', [[4, 46, 'SO-1279', C.c], [54, 38, 'SO-1286', C.b]]], ['M3', [[0, 22, 'SO-1283', C.v], [25, 16, L('保養', 'Service'), C.h, 1], [43, 44, 'SO-1287', C.b]]], ['M4', [[10, 52, 'SO-1282', C.b], [66, 28, 'SO-1289', C.c]]], ['M5', [[0, 28, 'SO-1280', C.c], [32, 50, 'SO-1288', C.v]]]]
        el.innerHTML = `<div class="ogrid g-31">${box(L('本週機台排程', 'Machine schedule · this week'), `<div class="gantt"><div class="gh"><span></span>${days.map((d) => `<span>${d}</span>`).join('')}</div>${jobs.map((r, ri) => `<div class="gr"><b>${r[0]}</b><div class="gt">${r[1].map((j, ji) => `<i class="${j[4] ? 'warn' : ''}" style="left:${j[0]}%;width:${j[1]}%;--c:${j[3]};--i:${ri * 2 + ji}">${j[2]}</i>`).join('')}</div></div>`).join('')}<div class="now"><span>${L('現在', 'NOW')}</span></div></div>`)}
          <div class="ostack">${box(L('今日產線指標', 'Line metrics today'), `<div class="gauges">${gauge(78, 'OEE', C.b)}${gauge(98.2, L('良率', 'Yield'), C.o)}${gauge(82, L('稼動率', 'Utilisation'), C.v)}</div>`)}
          <div class="oai"><span class="ai-dot"></span><p><b>${L('AI 排程建議', 'AI scheduling note')}</b>${L('M3 的保養與 SO-1287 相鄰，若 SO-1287 提前半天開工，可多留一天緩衝。', 'Service on M3 sits next to SO-1287. Starting SO-1287 half a day earlier keeps one day of buffer.')}</p><button type="button" class="obtn" tabindex="-1">${L('套用建議', 'Apply')}</button></div></div></div>
          <div class="ogrid g-11">${box(L('各站產能負載', 'Load by station'), rbar([[L('加工', 'Machining'), 88, C.c], [L('組裝', 'Assembly'), 64, C.b], [L('包裝', 'Packing'), 51, C.v], [L('備料', 'Prep'), 42, C.o], [L('表面處理', 'Finishing'), 36, C.h]], '56%', L('平均負載', 'avg. load')))}
            ${box(L('今日每小時產出｜實際與計畫', 'Hourly output today · actual vs plan'), area([38, 52, 61, 58, 66, 72, 69, 78], [50, 55, 60, 62, 64, 66, 68, 70], ['08', '10', '12', '14', '16']) + `<div class="lg"><span><i style="background:var(--g2)"></i>${L('實際', 'Actual')}</span><span><i class="dash"></i>${L('計畫', 'Plan')}</span></div>`)}</div>`
        T(() => { const b = $('.obtn', el); if (b) { b.classList.add('done'); b.textContent = L('已套用', 'Applied') } }, 5200)
      } },
      { id: 'inventory', n: ['庫存預測', 'Inventory'], i: 'boxes', dur: 9000, draw(el) {
        const items = [['B-204', L('軸承座', 'Bearing seat'), 22, 40, 1], ['C-118', L('密封圈', 'Seal ring'), 31, 40, 1], ['A-077', L('外殼', 'Housing'), 44, 40], ['D-310', L('螺絲組', 'Screw set'), 86, 30], ['E-052', L('墊片', 'Gasket'), 67, 35], ['F-221', L('連接器', 'Connector'), 58, 30]]
        const fc = [100, 92, 85, 77, 70, 62, 55, 47, 40, 33, 26, 20, 14, 8], W = 600, H = 190, P = fc.map((v, i) => [(i / 13) * W, H - 20 - (v / 100) * (H - 36)]), sy = H - 20 - 0.4 * (H - 36)
        el.innerHTML = `<div class="ogrid g-11">${box(L('庫存水位與安全量', 'Stock level vs safety stock'), `<div class="lv">${items.map((x, i) => `<div style="--i:${i}"><span><b>${x[0]}</b>${x[1]}</span><div><i class="${x[4] ? 'warn' : ''}" style="--w:${x[2]}%"></i><u style="left:${x[3]}%"></u></div><em class="${x[4] ? 'warn' : ''}">${x[2]}%</em></div>`).join('')}</div>`)}
          ${box(L('B-204 庫存預測｜未來 14 日', 'B-204 forecast · next 14 days'), `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${[0, 1, 2].map((i) => `<line class="grid" x1="0" x2="${W}" y1="${16 + i * 56}" y2="${16 + i * 56}"/>`).join('')}<rect class="risk" x="${P[8][0]}" y="10" width="${W - P[8][0]}" height="${H - 30}"/><line class="safe" x1="0" x2="${W}" y1="${sy}" y2="${sy}"/><text x="6" y="${sy - 6}">${L('安全庫存', 'Safety stock')}</text><path class="draw main" pathLength="1" d="${smooth(P.slice(0, 9))}"/><path class="draw fore" pathLength="1" d="${smooth(P.slice(8))}"/><circle class="ping hot" cx="${P[8][0]}" cy="${P[8][1]}" r="5"/><circle class="dot hot" cx="${P[8][0]}" cy="${P[8][1]}" r="4"/><text x="${P[8][0] + 10}" y="${P[8][1] - 10}" class="tx-hot">${L('預估第 9 天低於安全量', 'Below safety stock on day 9')}</text></svg>
            <div class="oai"><span class="ai-dot"></span><p><b>${L('AI 補貨建議', 'AI replenishment')}</b>${L('依近 12 週出貨量，建議本週請購 800 件。', 'Based on 12 weeks of shipments, order 800 units this week.')}</p><button type="button" class="obtn" tabindex="-1">${L('建立請購單', 'Create requisition')}</button></div>`)}</div>
          ${box(L('補貨提醒', 'Replenishment alerts'), `<table class="otab"><thead><tr><th>${L('料號', 'Item')}</th><th>${L('現有量', 'On hand')}</th><th>${L('日均用量', 'Daily use')}</th><th>${L('預估缺貨', 'Runs short')}</th><th>${L('狀態', 'Status')}</th></tr></thead><tbody>${[['B-204 ' + L('軸承座', 'bearing seat'), 440, 49, L('9 天後', 'in 9 days'), L('請購草稿', 'Draft'), 1], ['C-118 ' + L('密封圈', 'seal ring'), 1860, 155, L('12 天後', 'in 12 days'), L('待確認', 'To confirm'), 1], ['A-077 ' + L('外殼', 'housing'), 980, 70, L('14 天後', 'in 14 days'), L('觀察中', 'Watching')], ['D-310 ' + L('螺絲組', 'screw set'), 12400, 210, '—', L('充足', 'Sufficient')]].map((r, i) => `<tr style="--i:${i}"><td>${r[0]}</td><td>${fmt(r[1])}</td><td>${r[2]}</td><td>${r[3]}</td><td><small class="${r[5] ? 'warn' : ''}">${r[4]}</small></td></tr>`).join('')}</tbody></table>`)}`
        T(() => { const b = $('.obtn', el); if (b) { b.classList.add('done'); b.textContent = L('草稿已建立', 'Draft created') } }, 5000)
      } },
      { id: 'finance', n: ['財務現金流', 'Finance'], i: 'coin', dur: 9000, draw(el) {
        const cf = [[64, 52], [72, 60], [58, 63], [80, 61], [76, 58], [91, 66]], mo = ['6', '7', '8', '9', '10', '11'].map((m) => (isEn() ? 'M' + m : m + ' 月'))
        el.innerHTML = kpis([['應收帳款', 'Receivables', 3.86, 2, 'M', ['本月', 'this month'], 'NT$ ', 0, [3.2, 3.4, 3.1, 3.6, 3.9, 3.86]], ['平均收款天數', 'Days to collect', 41, 0, '', '-3', '', 0, [48, 47, 45, 44, 43, 41]], ['逾期帳款', 'Overdue', 2, 0, '', ['筆', 'items'], '', 1, [5, 4, 4, 3, 3, 2]], ['毛利率', 'Gross margin', 27.4, 1, '%', '+0.6', '', 0, [25, 25.6, 26, 26.4, 26.8, 27.4]]])
          + `<div class="ogrid g-21">${box(L('現金流入與流出｜近 6 個月', 'Cash in and out · 6 months'), `<div class="cf">${cf.map((c, i) => `<div style="--i:${i}"><div><i class="in" style="--h:${c[0]}"></i><i class="out" style="--h:${c[1]}"></i></div><span>${mo[i]}</span></div>`).join('')}</div><div class="lg"><span><i style="background:var(--g1)"></i>${L('流入', 'In')}</span><span><i style="background:var(--g3)"></i>${L('流出', 'Out')}</span></div>`)}
            ${box(L('應收帳齡', 'Receivables ageing'), polar([[62, C.c, L('未到期', 'Not due')], [22, C.b, L('1–30 天', '1–30 days')], [11, C.v, L('31–60 天', '31–60 days')], [5, C.h, L('60 天以上', '60+ days')]], 'NT$'))}</div>
          <div class="ogrid g-21">
          ${box(L('帳款追蹤', 'Receivables follow-up'), `<table class="otab"><thead><tr><th>${L('客戶', 'Client')}</th><th>${L('金額', 'Amount')}</th><th>${L('到期', 'Due')}</th><th>${L('AI 處理', 'AI action')}</th></tr></thead><tbody>${[[L('客戶 B', 'Client B'), 'NT$ 420,000', L('逾期 12 天', '12 days overdue'), L('提醒信已擬好', 'Reminder drafted'), 1], [L('客戶 E', 'Client E'), 'NT$ 186,000', L('逾期 5 天', '5 days overdue'), L('提醒信已擬好', 'Reminder drafted'), 1], [L('客戶 A', 'Client A'), 'NT$ 760,000', L('本週到期', 'Due this week'), L('已排提醒', 'Reminder scheduled')], [L('客戶 D', 'Client D'), 'NT$ 255,000', L('已入帳', 'Received'), L('已沖帳', 'Reconciled')]].map((r, i) => `<tr style="--i:${i}"><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td><small class="${r[4] ? 'warn' : ''}">${r[3]}</small></td></tr>`).join('')}</tbody></table>`)}
            ${box(L('財務體質｜今年與去年', 'Financial health · this year vs last'), radar([L('獲利', 'Profit'), L('現金', 'Cash'), L('收款', 'Collection'), L('周轉', 'Turnover'), L('負債', 'Leverage')], [82, 74, 68, 77, 86], [70, 62, 55, 66, 80]) + `<div class="lg"><span><i style="background:var(--g1)"></i>${L('今年', 'This year')}</span><span><i style="background:var(--g3)"></i>${L('去年', 'Last year')}</span></div>`)}</div>`
      } },
      { id: 'assistant', n: ['AI 助理', 'AI assistant'], i: 'chat', dur: 0, draw(el, tk) {
        const QA = [
          { q: ['這個月哪些料快缺貨？', 'Which items will run short this month?'], steps: [['讀取庫存主檔 342 筆', 'Read 342 stock records'], ['比對近 12 週出貨紀錄', 'Compared 12 weeks of shipments'], ['計算安全庫存缺口', 'Calculated safety-stock gaps']], a: ['有 3 個料號可能在兩週內低於安全庫存，B-204 最急，建議本週先下單。', 'Three items may fall below safety stock within two weeks. B-204 is the most urgent and should be ordered this week.'], rows: [['B-204', L('軸承座', 'Bearing seat'), 9, 22], ['C-118', L('密封圈', 'Seal ring'), 12, 31], ['A-077', L('外殼', 'Housing'), 14, 44]], unit: ['天後', ' days'], act: ['建立請購單草稿', 'Draft requisition'], done: ['請購單草稿已建立，等待採購主管確認', 'Draft requisition created. Awaiting purchasing approval'] },
          { q: ['下週有交期風險的訂單？', 'Which orders are at risk next week?'], steps: [['讀取下週出貨訂單 23 張', 'Read 23 orders shipping next week'], ['核對備料與機台排程', 'Checked materials and machine schedule'], ['標出風險訂單', 'Flagged orders at risk']], a: ['23 張訂單中有 2 張需要留意，其餘 21 張進度正常。', 'Two of 23 orders need attention. The other 21 are on track.'], rows: [['SO-1287', L('客戶 C｜關鍵料未到', 'Client C · key material late'), 2, 70], ['SO-1290', L('客戶 F｜與保養重疊', 'Client F · overlaps service'), 1, 40]], unit: ['天延遲', ' days late'], act: ['通知業務', 'Notify sales'], done: ['已通知負責業務，並附上建議的客戶說明', 'Sales notified, with a suggested note for the customer'] },
          { q: ['整理上週的客訴重點', 'Summarise last week\'s complaints'], steps: [['讀取客服紀錄 14 件', 'Read 14 service records'], ['依原因分類', 'Grouped by cause'], ['找出重複發生的問題', 'Found recurring issues']], a: ['上週 14 件客訴集中在三類，包裝破損都來自同一家貨運，建議先檢討包裝方式。', 'Last week\'s 14 complaints fall into three groups. All damaged-packaging cases came from one carrier, so review packaging first.'], rows: [[L('交期延遲', 'Late delivery'), L('集中在同一條產線', 'Mostly one line'), 6, 43], [L('包裝破損', 'Damaged packaging'), L('同一家貨運', 'One carrier'), 5, 36], [L('規格不符', 'Spec mismatch'), L('已轉品保', 'Sent to QA'), 3, 21]], unit: ['件', ''], act: ['建立改善事項', 'Create action item'], done: ['改善事項已建立，並指派給物流窗口', 'Action item created and assigned to logistics'] },
        ]
        el.innerHTML = `<div class="as"><div class="as-chat"><div class="as-log" id="as-log"></div><div class="as-in"><span id="as-type"></span><i class="caret"></i><b class="send" id="as-send">↑</b></div><div class="as-q" id="as-q">${QA.map((x, i) => `<button type="button" data-q="${i}">${esc(x.q[k()])}</button>`).join('')}</div></div>
          <aside class="as-side"><h6>${L('AI 的處理過程', 'What the AI is doing')}<small><i class="live"></i>LIVE</small></h6><ol class="as-steps" id="as-steps"></ol><div id="as-card"></div></aside></div>`
        const log = $('#as-log', el), inp = $('#as-type', el), steps = $('#as-steps', el), card = $('#as-card', el), send = $('#as-send', el)
        const bubble = (cls, html) => { const m = document.createElement('div'); m.className = 'msg ' + cls; m.innerHTML = html; log.append(m); log.scrollTop = log.scrollHeight; return m }
        let qi = 0
        const hello = () => bubble('ai', esc(L('您好，我已接上訂單、庫存與客服資料（範例）。可以直接問我營運上的問題。', 'Hello. I am connected to sample order, stock and service data. Ask me anything about operations.')))
        hello()
        const run = async (i) => {
          const x = QA[i], z = k()
          $$('[data-q]', el).forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.q) === i)))
          steps.innerHTML = ''; card.innerHTML = ''
          await type(inp, x.q[z], tk, 55); await wait(350, tk)
          send.classList.add('go'); await wait(220, tk); send.classList.remove('go'); inp.textContent = ''
          bubble('me', esc(x.q[z])); await wait(400, tk)
          const think = bubble('ai think', '<i></i><i></i><i></i>')
          for (const s of x.steps) { const li = document.createElement('li'); li.textContent = s[z]; steps.append(li); await wait(750, tk); li.classList.add('ok') }
          think.remove()
          const m = bubble('ai', '<span></span>'); await type(m.firstChild, x.a[z], tk, 20)
          log.scrollTop = log.scrollHeight
          card.innerHTML = `<div class="as-card"><ul>${x.rows.map((r, n) => `<li style="--i:${n}"><span><b>${r[0]}</b>${r[1]}</span><i style="--w:${r[3]}%"></i><em>${r[2]}${x.unit[z]}</em></li>`).join('')}</ul><button type="button" class="obtn" tabindex="-1">${x.act[z]}</button></div>`
          await wait(1900, tk)
          const b = $('.obtn', card); b.classList.add('press'); await wait(260, tk); b.classList.remove('press'); b.classList.add('done'); b.textContent = '✓ ' + x.act[z]
          bubble('sys', esc(x.done[z])); await wait(3000, tk)
        }
        const loop = async () => { try { for (;;) { await run(qi); qi = (qi + 1) % QA.length; if (auto) { next(); return } log.innerHTML = ''; hello() } } catch {} }
        el.onclick = (e) => { const b = e.target.closest('[data-q]'); if (!b) return; stopAuto(); token++; tk = token; timers.forEach(clearTimeout); timers = []; qi = Number(b.dataset.q); log.innerHTML = ''; inp.textContent = ''; hello(); loop() }
        if (reduce) { run(0).catch(() => {}) } else loop()
      } },
      { id: 'docai', n: ['單據辨識', 'Document AI'], i: 'doc', dur: 0, draw(el, tk) {
        const F = [[L('客戶', 'Client'), L('客戶 C（範例）', 'Client C (sample)'), 99, 0], [L('品項', 'Item'), L('外殼 A-077', 'Housing A-077'), 98, 2], [L('數量', 'Quantity'), '1,200', 99, 3], [L('交期', 'Due date'), '12/22', 96, 6], [L('金額', 'Amount'), 'NT$ 318,000', 97, 9]]
        const LN = [[8, 25, 44], [8, 30, 30], [8, 42, 52], [70, 42, 22], [8, 50, 40], [70, 50, 16], [8, 60, 28], [8, 68, 60], [8, 73, 46], [62, 84, 30]]
        el.innerHTML = `<div class="dx"><div class="dx-doc"><div class="paper"><b>${L('採購單', 'PURCHASE ORDER')}</b><small>PO-2026-1207 · ${L('範例文件', 'sample document')}</small>${LN.map((l) => `<i style="left:${l[0]}%;top:${l[1]}%;width:${l[2]}%"></i>`).join('')}${F.map((f, i) => { const l = LN[f[3]]; return `<u data-f="${i}" style="left:${l[0] - 3}%;top:${l[1] - 2.6}%;width:${l[2] + 6}%"></u>` }).join('')}<span class="beam"></span></div></div>
          <div class="dx-form"><h6>${L('自動帶入訂單欄位', 'Fields filled automatically')}<small>${L('範例資料', 'SAMPLE')}</small></h6>${F.map((f, i) => `<label data-r="${i}"><span>${f[0]}</span><b></b><em>${f[2]}%</em></label>`).join('')}<div class="dx-done" id="dx-done"><span class="ai-dot ok"></span><p><b>${L('訂單草稿 SO-1291 已建立', 'Draft order SO-1291 created')}</b>${L('已比對客戶主檔與庫存，等待業務確認後送出。', 'Checked against the client record and stock. Awaiting sales confirmation.')}</p></div></div></div>`
        ;(async () => { try {
          await wait(900, tk)
          for (let i = 0; i < F.length; i++) { $(`[data-f="${i}"]`, el).classList.add('on'); const r = $(`[data-r="${i}"]`, el); r.classList.add('on'); await type($('b', r), F[i][1], tk, 34); r.classList.add('ok'); await wait(260, tk) }
          await wait(300, tk); $('#dx-done', el).classList.add('on'); $('.paper', el).classList.add('done'); await wait(3600, tk); if (auto) next()
        } catch {} })()
      } },
      { id: 'workflow', n: ['流程自動化', 'Automation'], i: 'flow', dur: 0, draw(el, tk) {
        const N = [['mail', 10, 40, L('收到客戶來信', 'Customer email arrives'), C.c], ['ai', 30, 40, L('AI 判讀來信類型', 'AI classifies the email'), C.b], ['quote', 50, 14, L('產生報價初稿', 'Draft a quotation'), C.v], ['case', 50, 66, L('建立客服案件', 'Open a service case'), C.v], ['human', 70, 14, L('主管覆核', 'Manager review'), C.h], ['erp', 70, 66, L('寫入 ERP', 'Write to ERP'), C.b], ['notify', 90, 40, L('通知業務', 'Notify sales'), C.o]]
        const E = [['mail', 'ai'], ['ai', 'quote'], ['ai', 'case'], ['quote', 'human'], ['case', 'erp'], ['human', 'notify'], ['erp', 'notify']]
        const pos = Object.fromEntries(N.map((n) => [n[0], n]))
        const LOG = [['mail', '收到來信：「請報 A-077 外殼 1,200 件」', 'Email received: "Please quote 1,200 A-077 housings"'], ['ai', 'AI 判讀為「詢價」，信心 97%', 'AI classifies as "enquiry", confidence 97%'], ['quote', '依價格表與庫存產生報價初稿', 'Quotation drafted from price list and stock'], ['human', '等待主管覆核……已核准', 'Awaiting manager review… approved'], ['notify', '報價已交給業務，並回寫客戶紀錄', 'Quotation handed to sales and logged on the client record']]
        el.innerHTML = `<div class="wf"><div class="wf-map"><svg viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true">${E.map((e) => { const a = pos[e[0]], b = pos[e[1]], mx = (a[1] + b[1]) / 2; return `<path data-e="${e[0]}-${e[1]}" pathLength="1" d="M${a[1]} ${a[2]} C${mx} ${a[2]} ${mx} ${b[2]} ${b[1]} ${b[2]}"/>` }).join('')}</svg>${N.map((n) => `<div class="wn" data-w="${n[0]}" style="left:${n[1]}%;top:${n[2] / 0.8}%;--c:${n[4]}"><i></i><span>${n[3]}</span></div>`).join('')}<p class="wf-tag">${L('由人把關的節點以橘色標示', 'Steps reviewed by a person are shown in orange')}</p></div>
          <div class="wf-log"><h6>${L('執行紀錄', 'Run log')}<small><i class="live"></i>LIVE</small></h6><ul id="wf-ul"></ul></div></div>`
        const ul = $('#wf-ul', el)
        ;(async () => { try {
          await wait(600, tk); let prev = null
          for (let i = 0; i < LOG.length; i++) {
            const id = LOG[i][0]
            if (prev) { $(`[data-e="${prev}-${id}"]`, el)?.classList.add('on'); await wait(650, tk) }
            const n = $(`[data-w="${id}"]`, el); n.classList.add('on')
            const li = document.createElement('li'); li.innerHTML = `<time>10:0${i + 2}</time><span>${LOG[i][1 + k()]}</span>`; ul.append(li)
            await wait(id === 'human' ? 1700 : 900, tk); n.classList.add('ok'); prev = id
          }
          await wait(3200, tk); if (auto) next()
        } catch {} })()
      } },
    ]

    const show = (i) => {
      cur = (i + S.length) % S.length; token++; timers.forEach(clearTimeout); timers = []
      const s = S[cur]
      $$('button', side).forEach((b, n) => { b.setAttribute('aria-selected', String(n === cur)); b.style.setProperty('--dur', (s.dur || 16000) + 'ms') })
      main.onclick = null; main.className = 'oc-main s-' + s.id; main.innerHTML = ''
      s.draw(main, token); count(main)
      const b = side.children[cur]; if (b && side.scrollWidth > side.clientWidth) side.scrollTo({ left: b.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' })
      if (s.dur && auto) T(() => { if (auto) next() }, s.dur)
    }
    const next = () => { if (!seen || document.hidden) { T(next, 900); return } show(cur + 1) }
    const setAuto = (v) => { auto = v && !reduce; oc.classList.toggle('auto', auto); autoBtn.setAttribute('aria-pressed', String(auto)); autoBtn.querySelector('span').textContent = auto ? L('自動演示中', 'Auto demo on') : L('自動演示', 'Auto demo') }
    const stopAuto = () => { if (auto) setAuto(false) }
    const drawSide = () => { side.innerHTML = S.map((s, i) => `<button type="button" role="tab" data-s="${i}" aria-selected="${i === cur}">${svg(s.i)}<span>${s.n[k()]}</span><i class="bar"></i></button>`).join('') }
    side.addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (!b) return; stopAuto(); show(Number(b.dataset.s)) })
    autoBtn.addEventListener('click', () => { setAuto(!auto); show(cur) })
    let started = false
    new IntersectionObserver((es) => { seen = es[0].isIntersecting; if (seen && !started) { started = true; show(0) } }, { threshold: 0.25 }).observe(oc)
    renderers.push(() => { drawSide(); setAuto(auto); if (started) show(cur) })
    drawSide(); setAuto(auto)
    if (reduce) { started = true; show(0) }
  }

  // ---------- 導入五階段：一張動畫說一個階段 ----------
  const st = $('#stages'), sl = $('#stg-list')
  if (st && sl && D.STAGES) {
    const FX = ['target', 'mapping', 'pilot', 'scale', 'loop'], cv = $('.stg-vis canvas', st), no = $('#stg-no')
    let cur = 0, hold = false, seen = false, tm = 0
    const short = (d) => d.split(/(?<=[。.])\s*/)[0]
    const draw = () => {
      sl.innerHTML = D.STAGES.map((s, i) => { const x = s[isEn() ? 'en' : 'zh']; return `<button type="button" class="stg-tab${i === cur ? ' on' : ''}" data-i="${i}" aria-expanded="${i === cur}"><span class="sb" aria-hidden="true"></span><small>${L('階段', 'STAGE')} ${i + 1}</small><b>${esc(x[0])}</b><span class="sx"><span class="sxi"><span class="sd">${esc(short(x[1]))}</span><span class="chips">${x[2].map((o) => `<span class="tag">${esc(o)}</span>`).join('')}</span></span></span></button>` }).join('')
    }
    const tick = () => { if (seen && !document.hidden && !hold) pick(cur + 1); else tm = setTimeout(tick, 900) }
    function pick(i) {
      cur = (i + D.STAGES.length) % D.STAGES.length
      $$('.stg-tab', sl).forEach((el, n) => { el.classList.toggle('on', n === cur); el.setAttribute('aria-expanded', String(n === cur)) })
      if (no) no.textContent = String(cur + 1).padStart(2, '0')
      if (window.LGXFX) window.LGXFX.swap(cv, FX[cur]); else cv.dataset.fx = FX[cur]
      st.classList.remove('run'); void st.offsetWidth; st.classList.add('run')
      clearTimeout(tm); if (!hold && !reduce) tm = setTimeout(tick, 6400)
    }
    sl.addEventListener('click', (e) => { const b = e.target.closest('.stg-tab'); if (b) { hold = true; st.classList.add('hold'); pick(Number(b.dataset.i)) } })
    new IntersectionObserver((es) => { seen = es[0].isIntersecting }, { threshold: 0.3 }).observe(st)
    renderers.push(() => { draw(); pick(cur) }); draw(); pick(0)
  }
})()
