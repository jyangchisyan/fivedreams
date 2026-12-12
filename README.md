# 五夢網

五夢網的靜態網站專案，以 Vue 3 重新整理歷史網站的入口，同時保留原始頁面與素材。網站提供主題分類、精選內容、歷史檔案、文章搜尋及典藏新選。

GitHub Pages 預定網址：[https://jyangchisyan.github.io/fivedreams/](https://jyangchisyan.github.io/fivedreams/)。實際發布狀態可查看 [GitHub Actions](https://github.com/jyangchisyan/fivedreams/actions)。

## 技術與專案結構

使用 Vue 3、Vue Router 4 和 Vite 5；歷史文章以靜態 HTML 保存，搜尋在瀏覽器的 Web Worker 中執行，不需要後端服務。

```text
├── index.html                # Vue 網站入口與預設 SEO 資訊
├── src/
│   ├── components/           # 共用介面與文章搜尋
│   ├── pages/                # 首頁、分類、精選與歷史檔案頁
│   ├── data/site.js          # 分類、導覽與精選入口資料
│   ├── data/seo.js           # 各路由的標題與描述
│   ├── legacy/               # 部分舊站入口的新版元件與資料
│   ├── router.js             # Vue Router 路由與動態 SEO
│   └── search.worker.js      # 文章搜尋與排序
├── meworksv2a/               # 舊站 HTML、腳本與相關檔案
├── U/                        # 舊站專題頁
├── userfile/                 # 舊站圖片及其他素材
├── scripts/                  # 搜尋索引與 sitemap 產生程式
├── public/                   # 產生的索引、sitemap 與 robots.txt
├── vite.config.js            # 多入口建置、舊站複製及靜態 SEO 頁面
└── .github/workflows/pages.yml # GitHub Pages 發布流程
```

## 本機開發

GitHub Actions 使用 Node.js 20。建議使用相同版本，並在專案根目錄執行：

```bash
npm ci
npm run dev
```

預設開發網址為 [http://localhost:5173/](http://localhost:5173/)。`npm run dev` 會先自動執行 `npm run index`，從舊站文章產生搜尋資料。

常用指令：

| 指令 | 用途 |
| --- | --- |
| `npm run index` | 重新產生搜尋索引、典藏新選、sitemap 和 robots.txt |
| `npm run dev` | 產生索引後啟動開發伺服器 |
| `npm run build` | 產生索引並建置到 `dist/` |
| `npm run preview` | 預覽已建置的 `dist/`，須先執行 build |

## 內容與搜尋

`src/data/site.js` 定義新版網站的分類、精選內容與舊站連結；`src/data/seo.js` 定義主要路由的搜尋引擎標題和描述。調整分類時，也應檢查相關連結及分類頁內容。

`scripts/generate-content-index.mjs` 掃描 `meworksv2a/` 中檔名包含 `newsno=` 的 HTML，擷取有標題與正文的文章，產生：

- `public/content-index.json`：文章全文索引，供搜尋使用。
- `public/recent-content.json`：依文章日期排序的前六筆資料。
- `public/sitemap.xml` 和 `public/robots.txt`：搜尋引擎使用的檔案。

搜尋索引會在使用者開始搜尋時載入，並由 `src/search.worker.js` 依標題、分類、摘要和正文的符合程度排序。索引是從舊站快照擷取的靜態資料；新增或修改文章後，重新執行 `npm run index` 即可更新。

## 建置與部署

`npm run build` 會將新版 Vue 頁面建置到 `dist/`，複製 `meworksv2a/`、`userfile/`、`U/` 和 `_downloads.html` 的舊站檔案，並為主要路由產生含 SEO 資訊的靜態 HTML。部分舊分類頁有獨立的 Vue 入口，其餘舊頁面維持靜態檔案。

部署到子路徑時，可指定下列環境變數：

```bash
SITE_BASE=/fivedreams/ SITE_URL=https://jyangchisyan.github.io/fivedreams npm run build
```

- `SITE_BASE`：網站路徑前綴，預設為 `/`；子路徑應以前後斜線包住。
- `SITE_URL`：用於 sitemap、robots.txt 和建置時 canonical 等網址的完整網站根網址，預設為上述 GitHub Pages 網址，不含結尾斜線。

Vue Router 使用 HTML5 history 模式。主要路由在建置時會產生對應的 `index.html`，並提供 `404.html` 作為回退頁；其他靜態主機也需要適當設定路由回退。若變更正式網址，除了環境變數，也應檢查 `index.html` 的預設 metadata 與結構化資料。

推送至 `main` 或手動觸發時，`.github/workflows/pages.yml` 會安裝套件、建置並部署 `dist/`。首次部署須在 GitHub 儲存庫的 **Settings → Pages → Build and deployment → Source** 選擇 **GitHub Actions**。

## 維護舊站時的注意事項

- 舊站檔名中的 `﹖` 是檔名的一部分，連結通常以 `%EF%B9%96` 表示；修改或搬移時請保留路徑及編碼。
- 舊頁面與素材之間有許多相對連結，調整目錄前應確認相關頁面仍可讀取。
- 開發與預覽伺服器會直接提供部分舊 HTML；正式建置則將舊站檔案複製到 `dist/`，已由 Vite 產生的頁面不會被覆蓋。
- `_downloads.html` 是舊站快照的下載索引，建置時會複製到 `dist/` 根目錄，站內指向它的連結也會依 `SITE_BASE` 加上路徑前綴。
