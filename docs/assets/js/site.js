// 理高緒管理顧問｜AI 轉型官網：語言、主題、選單與各頁互動。不使用任何外部套件，也不傳送任何資料。
(() => {
  const root = document.documentElement
  const $ = (s, el = document) => el.querySelector(s)
  const $$ = (s, el = document) => [...el.querySelectorAll(s)]
  const store = { get: (k) => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch {} } }
  const locale = () => root.dataset.locale || 'zh'
  const L = (zh, en) => (locale() === 'en' ? en : zh)
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  const renderers = []

  // ---------- 語言 ----------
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
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]')
    if (!b) return
    if (b.dataset.act === 'lang') { const n = locale() === 'en' ? 'zh' : 'en'; store.set('site-locale', n); applyLocale(n) }
    if (b.dataset.act === 'theme') { const n = root.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('site-theme', n); applyTheme(n) }
    if (b.dataset.act === 'menu') toggleMenu()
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
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggleMenu(false) })
  matchMedia('(min-width: 1021px)').addEventListener('change', (m) => { if (m.matches) toggleMenu(false) })

  // ---------- 進場與數字跑動 ----------
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const fmt = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
  function countUp(el) {
    const en = locale() === 'en' && el.dataset.countEn
    const to = Number(en ? el.dataset.countEn : el.dataset.count), d = Number((en ? el.dataset.decEn : el.dataset.dec) || 0)
    if (reduce) { el.textContent = fmt(to, d); return }
    const t0 = performance.now(), dur = 1300
    const tick = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = fmt(to * (1 - Math.pow(1 - p, 3)), d); if (p < 1) requestAnimationFrame(tick) }
    requestAnimationFrame(tick)
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((ents) => {
      for (const en of ents) if (en.isIntersecting) { en.target.classList.add('in'); $$('[data-count]', en.target).forEach(countUp); io.unobserve(en.target) }
    }, { rootMargin: '0px 0px -8% 0px' })
    $$('.reveal').forEach((el) => io.observe(el))
  } else $$('.reveal').forEach((el) => el.classList.add('in'))

  // ---------- 流程頁：五階段 ----------
  const STAGES = [
    { zh: ['對齊目標', '先談經營目標，再談 AI。由經營者與主管一起確認：這一年最想改善的是成本、交期、營收，還是人力吃緊。', ['經營者與部門主管訪談', 'AI 轉型健檢報告', '優先改善的三個題目'], ['一位能做決定的窗口', '近一年的營運概況', '各部門最花時間的工作']],
      en: ['Align on goals', 'Business goals first, AI second. Owners and managers agree on what matters most this year: cost, lead time, revenue or staffing pressure.', ['Interviews with owners and managers', 'AI readiness report', 'Top three priorities'], ['One contact who can make decisions', 'An overview of the past year', 'The most time-consuming tasks per team']] },
    { zh: ['盤點流程與資料', '把選定的題目拆成一步一步的作業，看清楚每一步由誰做、花多久、資料放在哪裡，找出最適合交給 AI 協助的環節。', ['現行作業流程圖', '資料盤點表', '可交給 AI 的環節清單'], ['實際作業的同仁參與', '目前使用的表單與報表', '系統帳號的唯讀權限']],
      en: ['Map processes and data', 'We break each priority into steps: who does it, how long it takes and where the data lives, then mark the steps AI can assist.', ['Current process maps', 'Data inventory', 'List of AI-suitable steps'], ['Time from the people who do the work', 'Forms and reports in use', 'Read-only access to systems']] },
    { zh: ['選題與小規模試行', '挑一個範圍小、看得到結果的題目先做。試行前先約定用什麼數字判斷有沒有效，試行後一起檢視。', ['試行計畫與成效指標', '可操作的試行版本', '試行檢討報告'], ['一個願意先試的部門', '試行期間的固定討論時間', '願意照實回報使用狀況']],
      en: ['Pick and pilot', 'Start with one small, visible use case. We agree on the success metric before the pilot and review the numbers together afterwards.', ['Pilot plan and success metrics', 'A working pilot', 'Pilot review report'], ['One team willing to go first', 'A fixed weekly check-in', 'Honest feedback on usage']] },
    { zh: ['導入與培訓', '試行有效的做法才擴大到其他部門。同步寫成作業手冊，並依職務安排實作訓練，讓同仁真的會用。', ['正式作業流程與手冊', '依職務設計的實作課程', '內部種子人員名單'], ['各部門安排受訓時間', '主管帶頭使用', '指定內部種子人員']],
      en: ['Roll out and train', 'Only what worked in the pilot is scaled. We document it as standard procedure and run hands-on training by role.', ['Standard procedures and handbook', 'Role-based hands-on training', 'Internal champions'], ['Training time for each team', 'Managers leading by example', 'Named internal champions']] },
    { zh: ['治理與持續改善', '訂出公司自己的 AI 使用規範，明確哪些資料不能輸入、產出由誰覆核，並定期回頭檢視成效與新的機會。', ['AI 使用規範', '資料與權限管理原則', '定期檢視機制'], ['管理階層核定規範', '指定規範的負責人', '固定的檢視會議']],
      en: ['Govern and improve', 'We set your own AI usage policy: what data must never be entered, who reviews outputs, and a regular review of results and new opportunities.', ['AI usage policy', 'Data and access principles', 'Regular review routine'], ['Management sign-off', 'A policy owner', 'A recurring review meeting']] },
  ]
  const stepWrap = $('#steps')
  if (stepWrap) {
    let cur = 0
    const draw = () => {
      stepWrap.innerHTML = STAGES.map((s, i) => `<button class="step-btn" role="tab" aria-selected="${i === cur}" data-i="${i}"><span>${L('階段', 'STAGE')} ${String(i + 1).padStart(2, '0')}</span><b>${esc(s[locale() === 'en' ? 'en' : 'zh'][0])}</b></button>`).join('')
      const [t, d, out, need] = STAGES[cur][locale() === 'en' ? 'en' : 'zh']
      $('#step-bar').style.width = ((cur + 1) / STAGES.length) * 100 + '%'
      $('#step-panel').innerHTML = `<div><span class="tag">${L('階段', 'Stage')} ${cur + 1} / ${STAGES.length}</span><h3 style="margin-top:10px">${esc(t)}</h3><p>${esc(d)}</p></div>
        <div><h4>${L('這個階段的產出', 'WHAT YOU GET')}</h4><ul class="check">${out.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
        <div><h4>${L('企業需要準備', 'WHAT WE NEED FROM YOU')}</h4><ul class="check">${need.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`
    }
    stepWrap.addEventListener('click', (e) => { const b = e.target.closest('.step-btn'); if (b) { cur = Number(b.dataset.i); draw() } })
    stepWrap.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      cur = (cur + (e.key === 'ArrowRight' ? 1 : -1) + STAGES.length) % STAGES.length; draw(); $$('.step-btn', stepWrap)[cur].focus()
    })
    renderers.push(draw); draw()
  }

  // ---------- 應用情境 ----------
  const IND = { all: ['全部產業', 'All industries'], mfg: ['製造業', 'Manufacturing'], log: ['批發與物流', 'Wholesale & logistics'], ret: ['零售與餐飲', 'Retail & food'], pro: ['專業服務', 'Professional services'] }
  const DEP = { all: ['全部部門', 'All teams'], sales: ['業務行銷', 'Sales & marketing'], cs: ['客服', 'Customer service'], ops: ['營運生產', 'Operations'], fin: ['財務會計', 'Finance'], hr: ['人資行政', 'HR & admin'] }
  const LV = { 1: ['入門', 'Starter'], 2: ['進階', 'Advanced'] }
  const CASES = [
    { ind: ['mfg', 'log', 'ret', 'pro'], dep: 'sales', lv: 1, zh: ['報價單與提案初稿', '依客戶需求與過往報價，先產生報價說明與提案初稿，業務再調整與確認。', '過往報價單、產品規格與價格表'], en: ['Quotation and proposal drafts', 'Draft quotations and proposals from the customer brief and past quotes; sales staff review and finalise.', 'Past quotations, product specs and price lists'] },
    { ind: ['ret', 'pro', 'log'], dep: 'sales', lv: 1, zh: ['行銷文案與社群貼文', '依品牌語氣產生多個版本的文案，節省發想與改寫時間；發布前由人審稿。', '品牌語氣範例、產品資料、過往貼文'], en: ['Marketing copy and social posts', 'Generate several on-brand versions to cut drafting time; a person approves before publishing.', 'Tone-of-voice samples, product facts, past posts'] },
    { ind: ['mfg', 'log'], dep: 'sales', lv: 2, zh: ['客戶往來紀錄整理', '把信件、訊息與拜訪紀錄整理成每位客戶的重點摘要與待辦，交接不漏事。', '信件與通訊紀錄、客戶名單'], en: ['Customer history summaries', 'Turn emails, messages and visit notes into a per-customer summary and to-do list so handovers lose nothing.', 'Emails and message logs, customer list'] },
    { ind: ['ret', 'log', 'pro', 'mfg'], dep: 'cs', lv: 1, zh: ['常見問題自動回覆', '把產品說明、退換貨與出貨規則整理成問答，客服人員一鍵取得建議回覆。', '常見問題、產品手冊、服務規則'], en: ['Suggested replies for common questions', 'Product, return and shipping rules become a Q&A base that gives agents a suggested reply in one click.', 'FAQs, product manuals, service rules'] },
    { ind: ['ret', 'pro'], dep: 'cs', lv: 2, zh: ['客訴分類與回覆草稿', '自動判斷來信類別與急迫程度，附上回覆草稿與需要轉交的部門。', '歷史客訴紀錄、處理原則'], en: ['Complaint triage and reply drafts', 'Classify incoming messages by type and urgency, with a draft reply and the team to route to.', 'Past complaints, handling guidelines'] },
    { ind: ['mfg'], dep: 'ops', lv: 2, zh: ['生產日報與異常摘要', '把各站回報與機台紀錄彙整成每日摘要，標出與平常不同的數字，讓主管先看重點。', '生產回報表、機台或品檢紀錄'], en: ['Daily production and exception digest', 'Combine station reports and machine logs into a daily digest that flags unusual figures first.', 'Production reports, machine or inspection logs'] },
    { ind: ['mfg'], dep: 'ops', lv: 1, zh: ['作業標準書與教材整理', '把老師傅的口述與零散文件整理成有步驟、有圖說的作業標準書與新人教材。', '現有文件、作業照片或錄音'], en: ['Work instructions and training material', 'Turn veteran know-how and scattered documents into step-by-step instructions and onboarding material.', 'Existing documents, photos or recordings'] },
    { ind: ['log', 'ret'], dep: 'ops', lv: 2, zh: ['庫存與補貨提醒', '依銷售與進貨紀錄，提醒可能缺貨或滯銷的品項，並附上判斷依據供採購參考。', '進銷存紀錄、交期資料'], en: ['Stock and replenishment alerts', 'Flag items likely to run short or sit unsold based on sales and purchase records, with the reasoning shown.', 'Sales, purchase and stock records, lead times'] },
    { ind: ['log'], dep: 'ops', lv: 1, zh: ['出貨單據核對', '比對訂單、揀貨單與出貨單的品項與數量，先找出不一致的地方再由人確認。', '訂單、揀貨單、出貨單'], en: ['Shipping document checks', 'Compare orders, picking lists and delivery notes and surface mismatches for a person to confirm.', 'Orders, picking lists, delivery notes'] },
    { ind: ['mfg', 'log', 'ret', 'pro'], dep: 'fin', lv: 1, zh: ['單據資料擷取與登打', '從發票、收據與對帳單擷取欄位，減少人工登打；金額與科目由會計人員覆核。', '發票、收據、對帳單影像'], en: ['Document data capture', 'Extract fields from invoices, receipts and statements to reduce typing; accountants review amounts and accounts.', 'Images of invoices, receipts and statements'] },
    { ind: ['mfg', 'log', 'ret', 'pro'], dep: 'fin', lv: 2, zh: ['財務報表解讀與經營摘要', '把每月報表轉成白話的經營摘要：哪些數字變了、可能的原因、需要注意的風險。', '月報表、預算、應收應付明細'], en: ['Plain-language management summary', 'Translate monthly statements into a management summary: what changed, likely reasons and risks to watch.', 'Monthly statements, budget, receivables and payables'] },
    { ind: ['mfg', 'log', 'pro'], dep: 'fin', lv: 2, zh: ['應收帳款追蹤提醒', '依帳齡與往來狀況排出催收優先順序，並產生語氣合宜的提醒信草稿。', '應收帳款明細、客戶往來紀錄'], en: ['Receivables follow-up', 'Prioritise collection by ageing and history, with a suitably worded reminder draft.', 'Receivables ledger, customer history'] },
    { ind: ['mfg', 'log', 'ret', 'pro'], dep: 'hr', lv: 1, zh: ['會議紀錄與待辦整理', '會議錄音轉成重點紀錄、決議與負責人，會後即可發送。', '會議錄音或逐字稿'], en: ['Meeting notes and action items', 'Turn recordings into key points, decisions and owners, ready to send after the meeting.', 'Meeting recordings or transcripts'] },
    { ind: ['mfg', 'log', 'ret', 'pro'], dep: 'hr', lv: 1, zh: ['公司規章與內部問答', '把規章、請假與報帳規則整理成同仁可以直接發問的內部助理，減少重複詢問。', '公司規章、表單與流程說明'], en: ['Internal policy assistant', 'Staff ask questions about rules, leave and expenses directly, reducing repeated enquiries.', 'Company policies, forms and procedures'] },
    { ind: ['pro'], dep: 'ops', lv: 2, zh: ['文件審閱與重點比對', '針對合約、標案或報告，先標出重點條款與版本差異，專業人員再做判斷。', '合約或文件範本、審閱重點清單'], en: ['Document review and comparison', 'Highlight key clauses and version differences in contracts, tenders or reports before a professional decides.', 'Document templates, review checklist'] },
    { ind: ['ret'], dep: 'ops', lv: 1, zh: ['門市排班與營運摘要', '依來客與銷售紀錄整理每週營運摘要，作為排班與備料的參考。', '銷售紀錄、排班表'], en: ['Store rota and weekly digest', 'Summarise weekly traffic and sales as a reference for staffing and preparation.', 'Sales records, rota'] },
  ]
  const caseWrap = $('#cases')
  if (caseWrap) {
    const q = new URLSearchParams(location.search)
    let ind = IND[q.get('ind')] ? q.get('ind') : 'all', dep = 'all'
    const match = (c, i, d) => (i === 'all' || c.ind.includes(i)) && (d === 'all' || c.dep === d)
    const draw = () => {
      const k = locale() === 'en' ? 1 : 0, lk = locale() === 'en' ? 'en' : 'zh'
      $('#f-ind').innerHTML = Object.keys(IND).map((i) => `<button class="chip" aria-pressed="${i === ind}" data-ind="${i}">${IND[i][k]}<small>${CASES.filter((c) => match(c, i, dep)).length}</small></button>`).join('')
      $('#f-dep').innerHTML = Object.keys(DEP).map((d) => `<button class="chip" aria-pressed="${d === dep}" data-dep="${d}">${DEP[d][k]}<small>${CASES.filter((c) => match(c, ind, d)).length}</small></button>`).join('')
      const list = CASES.filter((c) => match(c, ind, dep))
      $('#case-count').textContent = L(`符合條件的情境：${list.length} 項`, `${list.length} matching use case${list.length === 1 ? '' : 's'}`)
      caseWrap.innerHTML = list.length ? list.map((c) => `<article class="card case hover"><div class="tags"><span class="tag">${DEP[c.dep][k]}</span><span class="tag">${LV[c.lv][k]}</span></div><h3>${esc(c[lk][0])}</h3><p>${esc(c[lk][1])}</p><dl><dt>${L('需要的資料', 'DATA NEEDED')}</dt><dd>${esc(c[lk][2])}</dd><dt>${L('適用產業', 'INDUSTRIES')}</dt><dd>${c.ind.map((i) => IND[i][k]).join(L('、', ', '))}</dd></dl></article>`).join('')
        : `<div class="empty" style="grid-column:1/-1">${L('這個組合目前沒有整理好的情境，請換一個條件，或直接與我們討論。', 'No prepared use case for this combination yet. Try another filter or talk to us.')}</div>`
    }
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ind],[data-dep]'); if (!b || !b.classList.contains('chip')) return
      if (b.dataset.ind) ind = b.dataset.ind; else dep = b.dataset.dep
      draw()
    })
    renderers.push(draw); draw()
  }

  // ---------- AI 準備度自評 ----------
  const DIMS = [['策略', 'Strategy'], ['流程', 'Process'], ['資料', 'Data'], ['人才', 'People'], ['治理', 'Governance']]
  const QS = [
    [0, '經營者對導入 AI 想解決的問題有多明確？', 'How clear is leadership about the problem AI should solve?', ['還沒有想法', '有方向但說不清楚', '已有一兩個明確題目', '已排出優先順序與目標數字'], ['No idea yet', 'A direction, but vague', 'One or two clear use cases', 'Prioritised with target numbers']],
    [0, '公司是否有人負責推動數位或 AI 相關事務？', 'Is someone responsible for digital or AI initiatives?', ['沒有', '有人兼著做，沒有授權', '有指定負責人', '有負責人、預算與定期檢視'], ['No one', 'Someone part-time, no mandate', 'A named owner', 'Owner, budget and regular reviews']],
    [1, '主要作業流程是否已寫成文件？', 'Are core processes documented?', ['都靠口頭與經驗', '少數流程有文件', '多數流程有文件', '有文件且定期更新'], ['Word of mouth only', 'A few are documented', 'Most are documented', 'Documented and kept current']],
    [1, '是否清楚哪些工作最重複、最花時間？', 'Do you know which tasks are most repetitive and time-consuming?', ['不清楚', '大概知道', '列得出清單', '有清單且量過時間'], ['Not really', 'Roughly', 'We have a list', 'Listed and timed']],
    [2, '營運資料（訂單、庫存、客戶）主要放在哪裡？', 'Where does operating data (orders, stock, customers) live?', ['紙本或個人電腦', '各自的試算表', '系統內但彼此不通', '集中管理且可匯出'], ['Paper or personal PCs', 'Separate spreadsheets', 'In systems that do not connect', 'Centralised and exportable']],
    [2, '資料的正確性與完整性如何？', 'How accurate and complete is your data?', ['常常對不起來', '需要人工大量整理', '大致可用', '有固定的檢查與修正方式'], ['Often inconsistent', 'Needs heavy manual clean-up', 'Mostly usable', 'Checked and corrected routinely']],
    [3, '同仁目前使用 AI 工具的情況？', 'How do staff use AI tools today?', ['幾乎沒有人用', '少數人自己摸索', '部分部門固定使用', '多數人會用且互相分享做法'], ['Hardly anyone', 'A few experimenting alone', 'Some teams use it regularly', 'Most use it and share practices']],
    [3, '公司是否提供 AI 相關訓練？', 'Does the company provide AI training?', ['沒有', '偶爾分享文章或影片', '辦過課程', '依職務有持續的實作訓練'], ['None', 'Occasional articles or videos', 'We have run courses', 'Ongoing hands-on training by role']],
    [4, '是否規定哪些資料不能輸入外部 AI 工具？', 'Are there rules on what data must not go into external AI tools?', ['沒有討論過', '口頭提醒', '有書面規定', '有規定、宣導且定期檢視'], ['Never discussed', 'Verbal reminders', 'Written rules', 'Rules, briefings and regular reviews']],
    [4, 'AI 產出的內容在對外使用前是否有人覆核？', 'Is AI output reviewed by a person before external use?', ['沒有', '看個人習慣', '重要文件會覆核', '有明確的覆核責任與紀錄'], ['No', 'Depends on the individual', 'Important documents are reviewed', 'Clear review duty and records']],
  ]
  const ADVICE = [
    ['先從「AI 轉型健檢」開始，把想解決的經營問題與優先順序定下來。', 'Start with the AI readiness review to settle the business problem and priorities.', 'services.html#svc-1'],
    ['建議先做「流程盤點與轉型藍圖」，找出最值得交給 AI 協助的環節。', 'Begin with process mapping and a roadmap to find the steps most worth assisting with AI.', 'services.html#svc-2'],
    ['資料是基礎。建議在藍圖階段先做資料盤點，再選擇工具。', 'Data comes first. Take stock of your data in the roadmap stage before choosing tools.', 'services.html#svc-2'],
    ['建議安排「人才培訓與工作坊」，依職務讓同仁實際操作。', 'Plan role-based, hands-on training and workshops for your teams.', 'services.html#svc-4'],
    ['建議優先建立「AI 使用規範」，先顧好資料與覆核責任。', 'Set an AI usage policy first to protect data and define review duties.', 'services.html#svc-5'],
  ]
  const quiz = $('#quiz')
  if (quiz) {
    const ans = {}
    const C = 2 * Math.PI * 82
    const drawQ = () => {
      const en = locale() === 'en'
      $('#qs').innerHTML = QS.map((q, i) => `<div class="q"><fieldset><span class="tag dim">${DIMS[q[0]][en ? 1 : 0]}</span><legend>${i + 1}. ${esc(en ? q[2] : q[1])}</legend><div class="opts">${(en ? q[4] : q[3]).map((o, v) => `<label><input type="radio" name="q${i}" value="${v}" ${ans[i] === v ? 'checked' : ''}><span>${esc(o)}</span></label>`).join('')}</div></fieldset></div>`).join('')
      drawR()
    }
    const drawR = () => {
      const en = locale() === 'en', done = Object.keys(ans).length
      const sums = DIMS.map((_, d) => QS.reduce((s, q, i) => s + (q[0] === d && ans[i] !== undefined ? ans[i] : 0), 0))
      const total = sums.reduce((a, b) => a + b, 0), pct = Math.round((total / 30) * 100)
      $('#g-val').style.strokeDasharray = C
      $('#g-val').style.strokeDashoffset = C * (1 - pct / 100)
      $('#g-num').textContent = done ? pct : '–'
      $('#g-done').textContent = L(`已回答 ${done} / ${QS.length} 題`, `${done} of ${QS.length} answered`)
      const full = done === QS.length
      const lv = pct < 34 ? ['起步期', 'Getting started', '先把目標與流程看清楚，再談工具，會走得比較穩。', 'Clarify goals and processes before tools. It is the steadier path.'] : pct < 67 ? ['試行期', 'Piloting', '已有基礎，適合挑一個小題目試行，用數字驗證成效。', 'The basics are in place. Pick one small use case and verify it with numbers.'] : ['擴散期', 'Scaling', '條件成熟，可以把有效的做法擴大，並把治理制度補齊。', 'Conditions are mature. Scale what works and complete your governance.']
      $('#r-title').textContent = full ? L(`目前階段：${lv[0]}`, `Current stage: ${lv[1]}`) : L('完成作答後顯示結果', 'Answer all questions to see your result')
      $('#r-desc').textContent = full ? (en ? lv[3] : lv[2]) : L('每題選一個最接近現況的答案，結果只留在您的瀏覽器，不會傳送出去。', 'Choose the closest answer for each question. Results stay in your browser and are never sent anywhere.')
      $('#r-dims').innerHTML = DIMS.map((d, i) => `<div><span>${d[en ? 1 : 0]}</span><i><u style="width:${(sums[i] / 6) * 100}%"></u></i><span>${sums[i]}/6</span></div>`).join('')
      const low = sums.indexOf(Math.min(...sums))
      $('#r-advice').innerHTML = full ? `<b>${L('建議的第一步', 'Suggested first step')}</b><br>${esc(ADVICE[low][en ? 1 : 0])} <a href="${ADVICE[low][2]}">${L('看服務內容', 'See the service')} →</a>` : L('五個面向各兩題，滿分 100。', 'Two questions for each of five dimensions, scored out of 100.')
      $('#r-actions').hidden = !full
    }
    quiz.addEventListener('change', (e) => { const m = /^q(\d+)$/.exec(e.target.name || ''); if (m) { ans[Number(m[1])] = Number(e.target.value); drawR() } })
    $('#r-reset').addEventListener('click', () => { for (const k of Object.keys(ans)) delete ans[k]; drawQ(); $('#qs').scrollIntoView({ block: 'start' }) })
    $('#r-print').addEventListener('click', () => window.print())
    renderers.push(drawQ); drawQ()
  }

  // ---------- 工時試算 ----------
  const calc = $('#calc')
  if (calc) {
    const draw = () => {
      const h = Math.max(0, Number($('#c-hours').value) || 0), p = Math.max(0, Number($('#c-people').value) || 0), r = Number($('#c-rate').value)
      const out = h * p * (r / 100) * 52 / 12
      $('#c-rate-out').textContent = r + '%'
      $('#c-out').textContent = fmt(out, 0)
      $('#c-days').textContent = L(`約等於每月 ${fmt(out / 8, 1)} 個工作天`, `About ${fmt(out / 8, 1)} working days a month`)
    }
    calc.addEventListener('input', draw); renderers.push(draw); draw()
  }

  // ---------- 洽詢需求單 ----------
  const form = $('#inquiry')
  if (form) {
    const HINT = { diag: ['例如：想知道公司適不適合導入 AI、該從哪個部門開始。', 'e.g. We want to know whether AI suits us and which team should start.'], plan: ['例如：想改善報價流程，目前從詢價到報價平均要三天。', 'e.g. We want to improve quoting; it takes three days from enquiry to quote.'], train: ['例如：業務與客服共 20 人，希望學會用 AI 寫提案與回覆客戶。', 'e.g. 20 sales and service staff should learn to draft proposals and replies with AI.'], other: ['請簡單描述您的狀況與想討論的事。', 'Briefly describe your situation and what you would like to discuss.'] }
    const KIND = { diag: ['AI 轉型健檢', 'AI readiness review'], plan: ['流程盤點與導入', 'Process mapping & rollout'], train: ['培訓與工作坊', 'Training & workshops'], other: ['其他合作', 'Other'] }
    const hint = () => { const k = form.kind.value || 'diag'; form.need.placeholder = L(...HINT[k]) }
    form.addEventListener('change', (e) => { if (e.target.name === 'kind') hint() })
    form.addEventListener('submit', (e) => {
      e.preventDefault()
      const f = form, err = $('#f-err')
      if (!f.company.value.trim() || !f.person.value.trim() || !f.need.value.trim()) { err.textContent = L('請填寫公司名稱、聯絡人與需求說明。', 'Please fill in company, contact person and your needs.'); return }
      if (!f.agree.checked) { err.textContent = L('請先勾選同意事項。', 'Please tick the consent box first.'); return }
      err.textContent = ''
      const k = locale() === 'en' ? 1 : 0
      const rows = [[L('洽詢類別', 'Type'), KIND[f.kind.value][k]], [L('公司名稱', 'Company'), f.company.value], [L('產業', 'Industry'), f.industry.value], [L('員工人數', 'Headcount'), f.size.value], [L('聯絡人', 'Contact'), f.person.value], [L('電話', 'Phone'), f.phone.value], [L('電子郵件', 'Email'), f.email.value], [L('需求說明', 'Needs'), f.need.value]]
      $('#summary').textContent = `${L('理高緒管理顧問｜AI 轉型洽詢需求單', 'Ligaoxu Management Consulting | AI transformation enquiry')}\n${new Date().toLocaleDateString(locale() === 'en' ? 'en-GB' : 'zh-TW')}\n\n` + rows.filter((r) => String(r[1]).trim()).map((r) => `${r[0]}：${String(r[1]).trim()}`).join('\n')
      $('#done').hidden = false
      $('#done').scrollIntoView({ block: 'center' })
    })
    $('#copy').addEventListener('click', async (e) => {
      try { await navigator.clipboard.writeText($('#summary').textContent); e.target.textContent = L('已複製', 'Copied') } catch { e.target.textContent = L('請手動選取文字複製', 'Please select and copy manually') }
    })
    $('#print').addEventListener('click', () => window.print())
    renderers.push(hint)
  }

  applyTheme(root.dataset.theme || 'light')
  applyLocale(locale())
})()
