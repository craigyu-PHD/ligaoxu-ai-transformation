#!/usr/bin/env python3
"""把 src/pages/ 的頁面內容套上共用頁首頁尾，輸出到 docs/（GitHub Pages 的發布資料夾）。

用法：python3 -B build.py
- 頁面文字寫成 [[中文||English]]，會轉成可切換語言的標記。
- 圖示寫成 {{i:名稱}}，會把 src/icons/名稱.svg（Lucide，ISC 授權）直接嵌進頁面。
只用 Python 標準函式庫。
"""
import hashlib
import html
import re
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / "src" / "pages"
ICONS = ROOT / "src" / "icons"
OUT = ROOT / "docs"

# 檔名：(導覽名稱中, 英, 頁面標題中, 英, 摘要中)
PAGES = {
    "index": ("首頁", "Home", "理高緒管理顧問｜ERP 與 AI 升級，協助中小企業轉型", "Ligaoxu Management Consulting | ERP and AI upgrades for SMEs", "理高緒管理顧問協助中小企業從經營目標出發，完成轉型健檢、流程盤點、ERP 與系統整合、AI 應用導入、人才培訓與治理。"),
    "services": ("服務項目", "Services", "服務項目｜理高緒管理顧問", "Services | Ligaoxu", "轉型健檢、流程盤點與藍圖、ERP 與系統整合、AI 應用導入、人才培訓與工作坊、AI 治理與風險控管。"),
    "process": ("導入流程", "Process", "導入流程｜理高緒管理顧問", "How we work | Ligaoxu", "五個階段陪中小企業把系統與 AI 導入日常作業：對齊目標、盤點流程與資料、小規模試行、導入與培訓、治理與持續改善。"),
    "scenarios": ("應用情境", "Use cases", "應用情境｜理高緒管理顧問", "Use cases | Ligaoxu", "依產業與部門查看中小企業常見的 AI 應用情境與需要準備的資料。"),
    "assessment": ("準備度自評", "Self-check", "AI 準備度自評｜理高緒管理顧問", "AI readiness self-check | Ligaoxu", "十題自評公司在策略、流程、資料、人才、治理五個面向的準備度，並試算可釋出的工時。"),
    "about": ("關於我們", "About", "關於理高緒｜理高緒管理顧問", "About | Ligaoxu", "理高緒管理顧問有限公司 2008 年設立於臺北市，從經營與財務分析出發，協助中小企業升級系統與導入 AI。"),
    "contact": ("聯絡洽詢", "Contact", "聯絡洽詢｜理高緒管理顧問", "Contact | Ligaoxu", "填寫洽詢需求單，整理成一頁摘要，方便與理高緒顧問討論。"),
}
NAV = ["services", "process", "scenarios", "assessment", "about"]

# 標誌：兩個錯位的圓角方塊，後方是現況（線框），前方是升級後（實心），交疊處是轉型發生的地方。
LOGO = """<svg class="mark" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="mk-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--g1)"/><stop offset=".55" stop-color="var(--g2)"/><stop offset="1" stop-color="var(--g3)"/></linearGradient><linearGradient id="mk-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect class="mk-back" x="4" y="4" width="26" height="26" rx="8" fill="none" stroke="var(--ink)" stroke-width="2.6"/><rect class="mk-front" x="17" y="17" width="27" height="27" rx="8.5" fill="url(#mk-a)"/><rect class="mk-front" x="17" y="17" width="27" height="27" rx="8.5" fill="url(#mk-b)"/><rect class="mk-core" x="17" y="17" width="13" height="13" rx="3.2" fill="var(--bg)" opacity=".92"/><circle class="mk-dot" cx="23.5" cy="23.5" r="2.6" fill="var(--hot)"/></svg>"""


def icon(name: str) -> str:
    f = ICONS / f"{name}.svg"
    if not f.exists():
        raise SystemExit(f"找不到圖示 {name}")
    svg = re.sub(r"<!--.*?-->", "", f.read_text(encoding="utf-8"), flags=re.S).strip()
    svg = re.sub(r"\s+", " ", svg)
    head, body = svg.split(">", 1)  # 只清外層 <svg> 的尺寸與 class，內層圖形的寬高要保留
    svg = re.sub(r'\s(width|height|class)="[^"]*"', "", head) + ">" + body
    return svg.replace("<svg ", '<svg class="ic" aria-hidden="true" ', 1)


def i18n(text: str) -> str:
    """[[中文||English]] → <span data-en="English">中文</span>；{{i:名稱}} → 內嵌圖示"""
    text = re.sub(r"\{\{i:([a-z0-9-]+)\}\}", lambda m: icon(m.group(1)), text)
    text = re.sub(r"<option([^>]*)>\[\[(.*?)\|\|(.*?)\]\]</option>", lambda m: f'<option{m.group(1)} data-en="{html.escape(m.group(3).strip(), quote=True)}">{m.group(2).strip()}</option>', text, flags=re.S)
    return re.sub(r"\[\[(.*?)\|\|(.*?)\]\]", lambda m: f'<span data-en="{html.escape(m.group(2).strip(), quote=True)}">{m.group(1).strip()}</span>', text, flags=re.S)


def t(zh: str, en: str) -> str:
    return f'<span data-en="{html.escape(en, quote=True)}">{zh}</span>'


def layout(name: str, body: str) -> str:
    _, _, title, title_en, desc = PAGES[name]
    href = lambda n: "index.html" if n == "index" else f"{n}.html"
    cur = lambda n: ' aria-current="page"' if n == name else ""
    nav = "".join(f'<a href="{href(n)}"{cur(n)}>{t(PAGES[n][0], PAGES[n][1])}</a>' for n in NAV)
    mnav = "".join(f'<a class="m-link" href="{href(n)}"{cur(n)}><i>{i:02d}</i>{t(PAGES[n][0], PAGES[n][1])}{icon("arrow-up-right")}</a>' for i, n in enumerate(["index"] + NAV + ["contact"]))
    foot = "".join(f'<a href="{href(n)}">{t(PAGES[n][0], PAGES[n][1])}</a>' for n in NAV + ["contact"])
    return f"""<!doctype html>
<html lang="zh-Hant" data-locale="zh" data-theme="dark" data-page="{name}" data-title-en="{html.escape(title_en, quote=True)}" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{html.escape(desc, quote=True)}">
<meta property="og:title" content="{html.escape(title, quote=True)}">
<meta property="og:description" content="{html.escape(desc, quote=True)}">
<meta property="og:image" content="assets/img/svc-erp.jpg">
<meta name="color-scheme" content="dark light">
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
<script>(function(){{var r=document.documentElement;r.classList.remove('no-js');try{{var q=new URLSearchParams(location.search);if(/^(en|zh)$/.test(q.get('lang')))localStorage.setItem('site-locale',q.get('lang'));if(/^(dark|light)$/.test(q.get('theme')))localStorage.setItem('site-theme',q.get('theme'));var l=localStorage.getItem('site-locale'),t=localStorage.getItem('site-theme');if(l==='en'||l==='zh')r.dataset.locale=l;if(t==='dark'||t==='light')r.dataset.theme=t;else if(matchMedia('(prefers-color-scheme: light)').matches)r.dataset.theme='light';}}catch(e){{}}}})()</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Noto+Sans+TC:wght@400;500;700;900&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/site.css">
</head>
<body>
<a class="skip" href="#main">{t("跳到主要內容", "Skip to content")}</a>
<div class="scroll-bar" aria-hidden="true"><i></i></div>
<header class="site-head">
  <div class="head-row">
    <a class="logo" href="index.html" aria-label="理高緒管理顧問 首頁">{LOGO}<span class="logo-text"><b>理高緒</b><small>{t("管理顧問", "Consulting")}</small></span></a>
    <nav class="site-nav" aria-label="主選單">{nav}</nav>
    <div class="site-actions">
      <button class="icon-btn kbd-btn hide-phone" data-act="palette" type="button" aria-label="快速導覽 Quick navigation">{icon("search")}<kbd>⌘K</kbd></button>
      <button class="icon-btn hide-phone" data-act="lang" type="button" aria-label="切換語言 Switch language">EN</button>
      <button class="icon-btn theme-btn hide-phone" data-act="theme" type="button" aria-pressed="false" aria-label="切換明亮或暗黑 Toggle theme">{icon("sun")}{icon("moon")}</button>
      <a class="btn sm only-wide" href="contact.html">{t("聯絡洽詢", "Contact")}{icon("arrow-up-right")}</a>
      <button class="icon-btn menu-btn" data-act="menu" type="button" aria-expanded="false" aria-label="開啟選單 Menu">{icon("menu")}{icon("x")}</button>
    </div>
  </div>
</header>
<div class="mobile-menu" id="mobile-menu">
  {mnav}
  <div class="prefs"><h4>{t("偏好設定", "PREFERENCES")}</h4><div>
    <button class="icon-btn" data-act="lang" type="button">EN</button>
    <button class="icon-btn theme-btn" data-act="theme" type="button" aria-pressed="false">{icon("sun")}{icon("moon")}{t("明亮／暗黑", "Light / Dark")}</button>
    <button class="icon-btn" data-act="palette" type="button">{icon("search")}{t("快速導覽", "Quick nav")}</button>
  </div></div>
</div>
<main id="main">
{i18n(body)}
</main>
<footer class="site-foot">
  <div class="wrap">
    <div class="foot-word" aria-hidden="true">LIGAOXU<span>理高緒</span></div>
    <div class="foot-row">
      <div><h4>{t("理高緒管理顧問有限公司", "Ligaoxu Management Consulting Co., Ltd.")}</h4><p>{t("統一編號 29042063　臺北市士林區", "Business No. 29042063 · Shilin District, Taipei")}</p></div>
      <nav class="foot-links" aria-label="頁尾選單">{foot}</nav>
    </div>
    <div class="legal"><span>© 2026 {t("理高緒管理顧問有限公司", "Ligaoxu Management Consulting Co., Ltd.")}</span><span>{t("本網站為服務說明，實際合作內容以雙方簽訂之文件為準。", "This site describes our services. Actual engagements are governed by signed agreements.")}</span></div>
  </div>
</footer>
<button class="to-top" data-act="top" type="button" aria-label="回到頁首 Back to top"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><circle class="ring" cx="24" cy="24" r="21"/></svg>{icon("arrow-up")}</button>
<dialog class="palette" id="palette" aria-label="快速導覽">
  <div class="pal-in">{icon("search")}<input id="pal-q" type="text" autocomplete="off" spellcheck="false" placeholder="輸入想找的內容，例如：ERP、自評、流程" data-en-placeholder="Type to search, e.g. ERP, self-check, process"><kbd>Esc</kbd></div>
  <div class="pal-list" id="pal-list" role="listbox"></div>
  <div class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd>{t("選擇", "Select")}</span><span><kbd>Enter</kbd>{t("前往", "Go")}</span></div>
</dialog>
<script src="assets/js/data.js"></script>
<script src="assets/js/site.js"></script>
<script src="assets/js/showcase.js"></script>
<script type="importmap">{{"imports":{{"three":"./assets/vendor/three/three.module.min.js","three/addons/":"./assets/vendor/three/addons/","fx-scenes":"./assets/js/fx-scenes.js"}}}}</script>
<script type="module" src="assets/js/fx.js"></script>
</body>
</html>
"""


def bust(page: str) -> str:
    """樣式與程式加上內容雜湊，改版後瀏覽器不會沿用舊檔。"""
    def rep(m):
        f = OUT / m.group(1)
        return f'{m.group(1)}?v={hashlib.sha1(f.read_bytes()).hexdigest()[:8]}"' if f.exists() else m.group(0)
    return re.sub(r'(assets/(?:css|js)/[\w-]+\.(?:css|js))"', rep, page)


def main() -> None:
    for name in PAGES:
        body = (SRC / f"{name}.html").read_text(encoding="utf-8")
        left = re.findall(r"\[\[|\]\]|\{\{", i18n(body))
        if left:
            raise SystemExit(f"{name}.html 有未成對的標記：{left[:3]}")
        (OUT / f"{name}.html").write_text(bust(layout(name, body)), encoding="utf-8")
        print("已產生", f"docs/{name}.html")
    fav = LOGO
    for k, v in {"var(--g1)": "#22d3ee", "var(--g2)": "#3b82f6", "var(--g3)": "#8b5cf6", "var(--ink)": "#8fa3bf", "var(--bg)": "#0b1220", "var(--hot)": "#ffb020"}.items():
        fav = fav.replace(k, v)
    (OUT / "assets" / "img" / "favicon.svg").write_text(fav.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1), encoding="utf-8")
    (OUT / ".nojekyll").write_text("", encoding="utf-8")


if __name__ == "__main__":
    main()
