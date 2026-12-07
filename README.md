# 理高緒管理顧問｜AI 協助中小企業轉型（靜態網站）

理高緒管理顧問有限公司向中小企業介紹 AI 轉型服務用的靜態網站。繁體中文與英文、明亮與暗黑各一套。

## 頁面

| 檔案 | 內容 |
|---|---|
| `docs/index.html` | 首頁 |
| `docs/services.html` | 五項服務 |
| `docs/process.html` | 五階段導入流程、原則、常見問題 |
| `docs/scenarios.html` | 依產業與部門篩選的應用情境 |
| `docs/assessment.html` | AI 準備度自評、工時試算 |
| `docs/about.html` | 公司看法、研究足跡、登記資料 |
| `docs/contact.html` | 洽詢需求單（只在瀏覽器內整理摘要，不傳送資料） |

## 修改方式

1. 文字改 `src/pages/` 內對應的檔案，寫法是 `[[中文||English]]`。
2. 互動內容（流程階段、應用情境、自評題目）改 `docs/assets/js/site.js`。
3. 樣式改 `docs/assets/css/site.css`。
4. 執行 `python3 -B build.py`，重新產生 `docs/` 內的頁面。

網址加上 `?theme=dark` 或 `?theme=light`、`?lang=en` 或 `?lang=zh` 可以直接指定主題與語言。

## 資料來源

- 公司登記資料：經濟部商工登記公示資料。
- 研究足跡：致理科技大學國際貿易系教師產學合作公開資料。
- 中小企業統計：經濟部《2025 年中小企業白皮書》（2024 年統計）。
- 照片：全部為 CC0 授權，見 `圖片授權清單.md`。
