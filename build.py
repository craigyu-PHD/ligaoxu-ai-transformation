#!/usr/bin/env python3
"""把 src/pages/ 的頁面內容套上共用頁首頁尾，輸出到 docs/（GitHub Pages 的發布資料夾）。

用法：python3 -B build.py
頁面文字寫成 [[中文||English]]，會轉成可切換語言的標記。只用 Python 標準函式庫。
"""
import html
import re
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / "src" / "pages"
OUT = ROOT / "docs"

# 檔名：(導覽名稱中, 英, 頁面標題中, 英, 摘要中)
PAGES = {
    "index": ("首頁", "Home", "理高緒管理顧問｜協助中小企業 AI 轉型", "Ligaoxu Management Consulting | AI transformation for SMEs", "理高緒管理顧問協助中小企業從經營目標出發，完成 AI 轉型健檢、流程盤點、工具導入、人才培訓與治理。"),
    "services": ("服務項目", "Services", "AI 轉型服務項目｜理高緒管理顧問", "AI transformation services | Ligaoxu", "AI 轉型健檢、流程盤點與轉型藍圖、工具選型與導入、人才培訓與工作坊、AI 治理與風險控管。"),
    "process": ("導入流程", "Process", "AI 導入流程｜理高緒管理顧問", "How we work | Ligaoxu", "五個階段陪中小企業把 AI 導入日常作業：對齊目標、盤點流程與資料、小規模試行、導入與培訓、治理與持續改善。"),
    "scenarios": ("應用情境", "Use cases", "AI 應用情境｜理高緒管理顧問", "AI use cases | Ligaoxu", "依產業與部門查看中小企業常見的 AI 應用情境與需要準備的資料。"),
    "assessment": ("準備度自評", "Self-check", "AI 準備度自評｜理高緒管理顧問", "AI readiness self-check | Ligaoxu", "十題自評公司在策略、流程、資料、人才、治理五個面向的 AI 準備度，並試算可釋出的工時。"),
    "about": ("關於我們", "About", "關於理高緒｜理高緒管理顧問", "About | Ligaoxu", "理高緒管理顧問有限公司 2008 年設立於臺北市，從經營與財務分析出發，協助中小企業 AI 轉型。"),
    "contact": ("聯絡洽詢", "Contact", "聯絡洽詢｜理高緒管理顧問", "Contact | Ligaoxu", "填寫 AI 轉型洽詢需求單，整理成一頁摘要，方便與理高緒顧問討論。"),
}
NAV = ["services", "process", "scenarios", "assessment", "about"]

LOGO = """<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--brand)"/><stop offset="1" stop-color="var(--accent2)"/></linearGradient></defs><rect x="2" y="2" width="44" height="44" rx="12" fill="url(#lg1)"/><path d="M12 33c6 0 6-7 12-7s6-9 12-9" fill="none" stroke="var(--bg)" stroke-width="3.4" stroke-linecap="round"/><circle cx="36" cy="17" r="4.2" fill="var(--accent)" stroke="var(--bg)" stroke-width="1.6"/><circle cx="12" cy="33" r="2.6" fill="var(--bg)"/></svg>"""
SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'
MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'


def i18n(text: str) -> str:
    """[[中文||English]] → <span data-en="English">中文</span>"""
    text = re.sub(r"<option([^>]*)>\[\[(.*?)\|\|(.*?)\]\]</option>", lambda m: f'<option{m.group(1)} data-en="{html.escape(m.group(3).strip(), quote=True)}">{m.group(2).strip()}</option>', text, flags=re.S)
    return re.sub(r"\[\[(.*?)\|\|(.*?)\]\]", lambda m: f'<span data-en="{html.escape(m.group(2).strip(), quote=True)}">{m.group(1).strip()}</span>', text, flags=re.S)


def t(zh: str, en: str) -> str:
    return f'<span data-en="{html.escape(en, quote=True)}">{zh}</span>'


def layout(name: str, body: str) -> str:
    nav_zh, nav_en, title, title_en, desc = PAGES[name]
    href = lambda n: "index.html" if n == "index" else f"{n}.html"
    cur = lambda n: ' aria-current="page"' if n == name else ""
    nav = "".join(f'<a href="{href(n)}"{cur(n)}>{t(PAGES[n][0], PAGES[n][1])}</a>' for n in NAV)
    mnav = "".join(f'<a class="m-link" href="{href(n)}"{cur(n)}>{t(PAGES[n][0], PAGES[n][1])}<span aria-hidden="true">→</span></a>' for n in ["index"] + NAV + ["contact"])
    foot = "".join(f'<a href="{href(n)}">{t(PAGES[n][0], PAGES[n][1])}</a>' for n in NAV + ["contact"])
    return f"""<!doctype html>
<html lang="zh-Hant" data-locale="zh" data-theme="light" data-title-en="{html.escape(title_en, quote=True)}" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{html.escape(desc, quote=True)}">
<meta property="og:title" content="{html.escape(title, quote=True)}">
<meta property="og:description" content="{html.escape(desc, quote=True)}">
<meta property="og:image" content="assets/img/hero-team.jpg">
<meta name="theme-color" content="#f7f5f0">
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
<script>(function(){{var r=document.documentElement;r.classList.remove('no-js');try{{var q=new URLSearchParams(location.search);if(/^(en|zh)$/.test(q.get('lang')))localStorage.setItem('site-locale',q.get('lang'));if(/^(dark|light)$/.test(q.get('theme')))localStorage.setItem('site-theme',q.get('theme'));var l=localStorage.getItem('site-locale'),t=localStorage.getItem('site-theme');if(l==='en'||l==='zh')r.dataset.locale=l;if(t==='dark'||t==='light')r.dataset.theme=t;else if(matchMedia('(prefers-color-scheme: dark)').matches)r.dataset.theme='dark';}}catch(e){{}}}})()</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700&family=Noto+Serif+TC:wght@700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/site.css">
</head>
<body>
<a class="skip" href="#main">{t("跳到主要內容", "Skip to content")}</a>
<header class="site-head">
  <div class="wrap head-row">
    <a class="logo" href="index.html" aria-label="理高緒管理顧問 首頁">{LOGO}<span class="logo-text"><b>理高緒</b><small>{t("管理顧問", "Management Consulting")}</small></span></a>
    <nav class="site-nav" aria-label="主選單">{nav}</nav>
    <div class="site-actions">
      <button class="icon-btn hide-phone" data-act="lang" type="button" aria-label="切換語言 Switch language">EN</button>
      <button class="icon-btn hide-phone" data-act="theme" type="button" aria-pressed="false" aria-label="切換明亮或暗黑 Toggle theme">{SUN}</button>
      <a class="btn sm only-wide" href="contact.html">{t("聯絡洽詢", "Contact")}</a>
      <button class="icon-btn menu-btn" data-act="menu" type="button" aria-expanded="false" aria-label="開啟選單 Menu">{MENU}</button>
    </div>
  </div>
</header>
<div class="mobile-menu" id="mobile-menu">
  {mnav}
  <div class="prefs"><h4>{t("偏好設定", "PREFERENCES")}</h4><div>
    <button class="icon-btn" data-act="lang" type="button">EN</button>
    <button class="icon-btn" data-act="theme" type="button" aria-pressed="false">{SUN}&nbsp;{t("明亮／暗黑", "Light / Dark")}</button>
  </div></div>
</div>
<main id="main">
{i18n(body)}
</main>
<footer class="site-foot">
  <div class="wrap">
    <div class="foot-row">
      <div><h4>{t("理高緒管理顧問有限公司", "Ligaoxu Management Consulting Co., Ltd.")}</h4><p>{t("統一編號 29042063　臺北市士林區", "Business No. 29042063 · Shilin District, Taipei")}</p></div>
      <nav class="foot-links" aria-label="頁尾選單">{foot}</nav>
    </div>
    <div class="legal"><span>© 2026 {t("理高緒管理顧問有限公司", "Ligaoxu Management Consulting Co., Ltd.")}</span><span>{t("本網站為服務說明，實際合作內容以雙方簽訂之文件為準。", "This site describes our services. Actual engagements are governed by signed agreements.")}</span></div>
  </div>
</footer>
<script src="assets/js/site.js"></script>
</body>
</html>
"""


def main() -> None:
    for name in PAGES:
        body = (SRC / f"{name}.html").read_text(encoding="utf-8")
        left = re.findall(r"\[\[|\]\]", i18n(body))
        if left:
            raise SystemExit(f"{name}.html 有未成對的 [[ ]] 標記")
        (OUT / f"{name}.html").write_text(layout(name, body), encoding="utf-8")
        print("已產生", f"docs/{name}.html")
    (OUT / "assets" / "img" / "favicon.svg").write_text(LOGO.replace("var(--brand)", "#0f3d5e").replace("var(--accent2)", "#0c7566").replace("var(--accent)", "#e0752f").replace("var(--bg)", "#ffffff").replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '), encoding="utf-8")
    (OUT / ".nojekyll").write_text("", encoding="utf-8")


if __name__ == "__main__":
    main()
