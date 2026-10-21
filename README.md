# UNiNUS Greenhouse Rollup Card

專為 Home Assistant 溫室 Cover 設計的獨立 Lovelace 卡片。可在同一卡片放入任意數量與順序的側簾、天窗及遮陽設備，直接使用標準 MQTT `cover.*`，也可搭配 [UNiNUS Greenhouse Rollup Integration](https://github.com/ivanlee1007/uninus-greenhouse-rollup) 將舊版雙 Switch 包裝成具有位置估算與互鎖能力的 Cover。

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/) [![CI](https://github.com/ivanlee1007/uninus-greenhouse-rollup-card/actions/workflows/ci.yml/badge.svg)](https://github.com/ivanlee1007/uninus-greenhouse-rollup-card/actions/workflows/ci.yml)

![UNiNUS Greenhouse Rollup Card 四面捲揚預覽](assets/preview.png)

## 特色

- 同一卡片可使用原生 MQTT Cover 或 Integration 產生的 Cover。
- 原生 Cover 沒有 `current_position` 時明確顯示「位置未提供」，不會把 `open` 誤判為 `100%`。
- 依 `supported_features` 顯示開啟、停止與關閉按鈕。
- 顯示 Integration Cover 的估算位置、校正狀態、命令狀態與底層計時狀態。
- 可選顯示「全開／全停／全關」全域控制，一次操作卡片內所有可控制 Cover。
- 可用 `group` 將項目分組，並選擇顯示各組獨立的開／停／關控制。
- 三個全域控制使用一致的操作色，方向由圖示與文字區分，不再混用開啟、捲動與靜止狀態色。
- 項目總數不限，可在視覺化編輯器新增、刪除、排序及修改名稱、種類、群組、方向與 Entity。
- 可在設定 UI 選擇**每列項目數量** 1～4 欄或「自適應」；固定值維持指定欄數，自適應則依 Card 自身寬度安排 1～4 欄。
- `items_per_row: auto` 先扣除外框邊線、左右留白與欄間距：兩欄允許每張小卡至少 **190 CSS px**，三／四欄維持每張至少 **220 CSS px**，最多 4 欄。現場約 423.5px 的卡片可排兩欄，每張約 194.75px；三／四欄門檻及固定欄數語意不變。所有寬度皆指卡片自身 CSS 寬度，不是螢幕截圖像素。
- 視力友善的響應式字體、方向 icon、狀態與控制尺寸會隨 Card 寬度及實際欄數同步調整，並保留可讀下限。
- 保留位置 Entity／Motion Entity 顯示模式，方便既有 Dashboard 逐步移轉。

## HACS 安裝

1. HACS → Frontend → 右上角選單 → Custom repositories。
2. Repository：`https://github.com/ivanlee1007/uninus-greenhouse-rollup-card`
3. Type：**Dashboard**。
4. 安裝 `UNiNUS Greenhouse Rollup Card`。
5. 重新整理瀏覽器。

HACS 會安裝 `uninus-greenhouse-rollup-card.js` 並自動加入 Lovelace 資源，不需要手動到「設定 → 儀表板 → 資源」新增 JavaScript Module。

> 從原本整合內建的卡片升級時，請先刪除舊的手動資源 `/uninus-greenhouse-rollup/uninus-greenhouse-rollup-card.js?...`，避免同一個 custom element 被載入兩次。

## 卡片設定

新增卡片時搜尋 **UNiNUS Greenhouse Rollup Card**，並使用視覺化設定；也可使用 YAML：

```yaml
type: custom:uninus-greenhouse-rollup-card
title: 溫室側簾捲揚
items_per_row: auto
show_global_controls: true
show_group_controls: true
items:
  - id: east-wall
    name: 東側
    kind: rollup
    direction: E
    group: 側簾
    entity_mode: cover_entity
    cover_entity: cover.east_greenhouse_rollup
  - id: roof-1
    name: 一號天窗
    kind: skylight
    direction: UP
    group: 屋頂
    entity_mode: cover_entity
    cover_entity: cover.roof_1
```

每個項目設定 `cover_entity` 且**沒有關聯環控控制器**時，原生 Cover 與 Integration Cover 都使用標準 `cover.open_cover`、`cover.stop_cover`、`cover.close_cover` services。`kind` 可為 `rollup`、`skylight` 或 `shade`；可選的 `direction`、`label`、`icon` 及 `group` 控制顯示與分組。`items` 沒有數量上限，`items_per_row` 只限制每列為 1～4 欄。

舊版 `faces:` 設定仍可直接載入，卡片會依東、南、西、北順序遷移；視覺化編輯器下一次儲存時只會輸出新版 `items:`。

### 設施捲動模式

在視覺化設定的每個 Cover 項目中，使用「捲動模式」選擇「上下」或「左右」。同一卡片可混用兩種模式，與 `kind`、方位 `direction` 及控制服務無關。

```yaml
items:
  - id: wall
    name: 側簾
    cover_entity: cover.wall
    scroll_mode: vertical
  - id: shade
    name: 遮陽
    cover_entity: cover.shade
    scroll_mode: horizontal
```

- `vertical`（上下，預設）：開啟向上收起，關閉向下展開。
- `horizontal`（左右）：開啟向右收起，關閉向左展開；使用直立捲軸，刻度由左側 0 到右側 100，單體控制圖示同步改成左右箭頭。
- 未設定或設定無效值時使用上下模式，舊版 `faces` 設定也保持相容。
- 百分比仍由 Entity 回報；位置未知時顯示「位置未知」與 `—`，不將示意圖當成真實位置。
- 兩種模式皆沿用全域 `animation` 設定與系統「減少動態效果」偏好。

### 百分比顯示模式

每個設施可在視覺化設定的「百分比顯示模式」選擇：

- `normal`（開啟率，預設）：讀取同一個 Cover 的 `current_position`；全關 **0%**，全開 **100%**。
- `reversed`（覆蓋率）：優先讀取同一個 Cover 的 `coverage_position`；全關 **100%**，全開 **0%**。這是原本「反向」模式，既有 YAML 值不變。

新版 UNiNUS Integration 在原本的 `cover.*` 同時提供 `current_position` 與自訂 attribute `coverage_position`，由同一份位置估算推導；不新增 Sensor，也不建立第二套位置計時或儲存。卡片在覆蓋率模式直接使用 `coverage_position`，不再次反轉。

```yaml
items:
  - id: shade
    name: 遮陽
    cover_entity: cover.shade
    scroll_mode: horizontal
    percentage_mode: reversed
```

同一卡片可混用兩種百分比模式；上下、左右捲動皆適用。動畫內百分比、資訊區百分比、刻度及輔助閱讀標籤同步變更。資訊列左側只顯示「全開／全閉／部分開啟」等位置狀態，不重複列出百分比；右側原本的百分比位置顯示完整指標，例如「覆蓋率 0%」或「開啟率 100%」。支援自動停機的 Cover 會將此指標放在右側開關下方；動畫內的百分比保留不變。

此設定不修改 HA 的 `current_position`、動畫實際開合方向、開／停／關服務或 Integration 校正／自動停機。HA 原生詳細資訊仍顯示標準開啟位置，自訂覆蓋率可在同一個 Cover 的 attributes 查詢。

相容規則：只有在 Entity **完全沒有** `coverage_position` 時（舊版 Integration、原生 Cover 或舊位置 Entity 模式），卡片才以開啟率推導覆蓋率；若該 attribute 已存在但為 `null`、非數值或超出 0～100，覆蓋率顯示未知，不偷偷回退計算。Cover 不可用或開啟位置未知時，兩種模式都不顯示數字。

副標 Entity 與其他 Entity 選擇器只以 `value-changed` 儲存選取／清除結果，避免新版 HA 搜尋框的原生 `change` 事件提早重建編輯器而丟失選取。副標仍允許 `device_tracker` 等任意 Entity domain。

### 每列項目數量

視覺化設定可選固定 `1～4` 欄，或選擇「自適應（依卡片寬度）」。YAML 使用：

```yaml
items_per_row: auto
```

自適應只讀取 Card 容器本身的寬度，不依賴整個瀏覽器或裝置螢幕寬度，因此同一個 Dashboard 中不同欄位的 Card 可以各自正確排列：

| Card 寬度（整數 CSS px） | 每列項目數量 |
|---|---:|
| `< 414px` | 1 |
| `414–724px` | 2 |
| `725–960px` | 3 |
| `≥ 961px` | 4 |

手機直向或其他窄卡會採單欄配置，單體及全域控制按鈕的觸控高度至少為 `44px`。手機橫向或較寬的 Dashboard 區塊可依實際 Card 寬度增加欄數。

既有 `items_per_row: 1`～`4` 會固定產生 1～4 欄，不會因寬度自動改變；未設定時預設仍為固定 2 欄，避免升級後改變現有版面。

### 視力友善字體與 icon 縮放

Card 會依容器寬度及目前實際欄數，套用有最小值與最大值的字體、方向 icon、狀態文字、位置資訊及控制按鈕尺寸。寬卡或較少欄數會放大；較多欄數會適度縮小，但不會無限制縮到難以閱讀。

| 每列欄數 | 捲揚名稱下限 | 方向 icon | 單體按鈕字體 | 單體按鈕高度 |
|---:|---:|---:|---:|---:|
| 1 欄 | 16px | 40px | 13px | 44px |
| 2 欄 | 14px | 34px | 12px | 38px |
| 3 欄 | 13px | 30px | 11px | 36px |
| 4 欄 | 12px | 28px | 11px | 34px |

Card 主標題會在 `18～24px` 間調整；副標題、狀態、估算位置、比例標示與全域控制也使用各自的可讀尺寸範圍。手機單欄仍維持至少 `44px` 的觸控目標。

高度會隨內容自然延展，不會因卡片變高或變矮而縮小字體；這可避免以自身高度反覆調整字體造成 ResizeObserver resize loop，也避免在矮卡中隱藏或截斷重要狀態。

### 行程結束自動停機

支援的 UNiNUS 雙 Switch Cover 會在既有兩行資訊列中顯示：左側為位置與命令／校正資訊，右側第一行為「自動停機」開關，第二行保留百分比。沒有增加常駐資訊列；原生 MQTT Cover 和舊版位置 Entity 保持原有外觀。

右上角原本的 `GREENHOUSE VENTILATION` 會替換為可點擊的彙總標籤，區分全啟用、全停用、部分啟用與狀態不完整。點擊只展開本卡片內的「全部啟用／全部停用」，不重複列出個別設施。未啟用全域控制按鈕也能使用此設定入口。

- 需要 Integration **v3.1.0 或更新版本**提供 `uninus_greenhouse_rollup.set_auto_stop_at_travel_end`；若尚未更新 Integration，開關會停用並提示服務不可用。
- 寫入 Integration 的持久化設定，不是卡片 YAML；介面等待 Cover 屬性讀回才結束 pending，不假裝已成功。
- 運轉中、底層 Switch 仍通電、控制命令未完成或狀態不完整時，不允許修改。估算到 0／100% 不代表繼電器已斷電。
- 停用會先要求確認。修改成功後從下一次 Cover 全開／全關命令生效；卡片不計時、不直接操作底層 Switch。
- 批次操作僅使用本卡片設定的適用 Cover，重複 Entity 去重；失敗或讀回逾時會顯示明確提示。
- 左側次要資訊維持單行省略，可透過 tooltip 或點擊詳細資料查看。

### 選用：環控控制器關聯與目標開啟率

既有卡片不必修改。`climate_entity` 留空時維持原本 Cover 開／停／關行為；加入關聯不會自行切換成自動模式，也不會建立第二套 Cover 或位置估算器。

1. 先在獨立的 **UNiNUS Greenhouse Climate** 後端整合設定中建立控制器，選定 Cover、環境 Sensor、環境門檻及安全規則。這些設定不放在卡片編輯器。
2. 在卡片的標準 Cover 項目中，選擇「環控控制器 Sensor（選填）」；該 Sensor 的 `cover_entity_id` 必須完全等於該項目的 `cover_entity`。
3. 可選擇顯示目標位置及環控操作入口。卡片只儲存關聯、顯示設定及每次請求使用的保持秒數，編輯或取消 Dashboard 設定不會呼叫後端服務。

```yaml
type: custom:uninus-greenhouse-rollup-card
climate_hold_seconds: 1800
show_target_controls: true
show_climate_controls: true
items:
  - id: roof-1
    name: 一號天窗
    cover_entity: cover.roof_1
    climate_entity: sensor.roof_1_climate
```

| 設定 | 預設 | 用途 |
|---|---|---|
| 項目 `climate_entity` | 空白 | 選用後端控制器 `sensor.*`，不是一般溫溼度 Sensor |
| `climate_hold_seconds` | `1800` | `1～86400` 整數秒；隨手動請求傳給後端，無效值回到預設 |
| `show_target_controls` | `false` | 顯示開啟率 `0／50／100%` 預設目標 |
| `show_climate_controls` | `false` | 顯示影子／暫停／自動及解除手動保持操作 |

**控制語意與安全邊界：**

- 有關聯時，「開啟／關閉」分別請求控制器位置 `100／0`，不是直接開關 Cover；影子模式同樣可送出預覽請求，不會由卡片偷偷切換成自動模式。
- `50%` 等中間位置需要 Cover 的 `SET_POSITION`（`supported_features` 位元 `4`）及已知位置；估算位置未校正／未知時停用中間位置，但保留原本端點開／關按鈕。無關聯的中間位置使用 `cover.set_cover_position`。
- 所有目標都是**物理開啟率**：`0` 全閉、`100` 全開；`percentage_mode: reversed` 只改變覆蓋率顯示，不反轉送出的目標。
- 關聯的「停止」先嘗試 `set_mode: paused`，然後呼叫 `cover.stop_cover`。即使非管理員或暫停遭拒，仍嘗試實體停止並顯示部分失敗；控制器遺失／格式錯誤時也不阻擋這個停止嘗試。暫停未確認代表環控可能仍會再次控制，請在後端確認模式與設備狀態。
- 同一個 Cover 去重；同一卡片內（包含其他群組）若同一 Cover 有互相衝突的控制器，或同時存在有／無關聯的別名，拒絕方向請求，不能藉由其他列／群組繞過控制器。混合批次保留可執行目標，並逐項顯示失敗的 Cover；無關聯的 Cover 仍沿用原本批次服務。
- 控制器缺少、不可用、schema 不符、Cover 不匹配、服務缺少或後端拒絕時，**不回退直接開關 Cover**。後端權限檢查是最終依據；卡片的管理員判斷不是授權機制。
- `set_mode` 僅提供給管理員；點選「自動…」必須先確認「可能立即驅動設備」警告。解除手動保持只呼叫 `clear_manual_hold`，不暗中切換模式；目前為自動模式時也會先警告。請依 Sensor 讀回確認結果。
- 小型狀態列顯示後端模式、請求位置、有效目標、原因代碼、安全阻擋及 `manual_until`。請求成功不等於設備到位；不樂觀改寫這些欄位或 Cover 位置。`blocked` 是後端權威警告，不由前端自行解除。
- 手動保持期限、自動控制、安全計時、位置估算均由後端／裝置負責；**卡片沒有環控安全計時器**。原有「行程結束自動停機」開關仍是繼電器行程保護，並未改為環境自動化開關。

**後端相依介面（schema 1；需另行安裝支援此介面的環控整合）：**

控制器 Sensor 需提供 attributes：`controller_schema: 1`、`cover_entity_id`、`mode`（`shadow | automatic | paused`）、`requested_position`（數字或 `null`）、`effective_target_position`（數字或 `null`）、`reason_codes`（字串陣列）、`manual_until`（含時區 ISO 時間或 `null`）、`blocked`（布林）。卡片不根據 Sensor 名稱推斷 Cover 歸屬。

| 服務 | 卡片送出的 data |
|---|---|
| `uninus_greenhouse_climate.request_position` | `{entity_id: sensor_id, position: 0..100 整數, hold_seconds: 1..86400 整數}` |
| `uninus_greenhouse_climate.set_mode` | `{entity_id: sensor_id, mode: shadow/automatic/paused}`，管理員限定 |
| `uninus_greenhouse_climate.clear_manual_hold` | `{entity_id: sensor_id}` |

`tests/fixtures/climate-wire-acceptance.json` 提供可供後端 bridge 測試重用的離線輸入與精確 payload；`tests/climate-wire.test.js` 以實際出貨 bundle 驗證。這些是合成狀態測試，不是正式 HA／實體馬達驗收紀錄。

### 全域控制

在視覺化設定的「版面與外觀」中啟用「顯示『全開／全停／全關』全域控制」，或在 YAML 設定：

```yaml
show_global_controls: true
```

- `全開`：對卡片內支援開啟的 Cover 呼叫 `cover.open_cover`。
- `全停`：對卡片內支援停止的 Cover 呼叫 `cover.stop_cover`。
- `全關`：對卡片內支援關閉的 Cover 呼叫 `cover.close_cover`。
- 上述直接 Cover 服務適用於**沒有環控關聯**的項目；有關聯的目標依前述控制器請求／暫停後停止規則執行，並顯示部分失敗，不繞過環控。
- 全域操作只控制目前這張卡片 `items` 中已設定、可用且支援該動作的 `cover.*`；不會搜尋或控制卡片之外的 Cover。
- 重複設定的相同 Entity 只會呼叫一次；不可用、未設定、唯讀或不支援該動作的 Entity 會略過。
- `show_global_controls` 預設為 `false`，升級既有卡片不會自行改變版面。
- `show_group_controls: true` 會為每個非空白 `group` 顯示獨立控制；同組重複 Entity 只控制一次。
- `全開／全停／全關` 共用目前背景氛圍的高對比 UI 操作色；捲軸色只保留給捲軸與開啟場景，不再拿亮黃色顯示淺色背景上的小字或圖示。
- pending 與 disabled 仍以按鈕狀態呈現；disabled 控制使用 `opacity: .52`，保持停用辨識，同時避免在淺色背景上淡到看不見。

### 背景氛圍

四種既有的 `theme` YAML 值保持向後相容，另新增 `uninus`；五種背景共用低彩度、霧面農業控制台風格：

| YAML 值 | 視覺化設定名稱 | 氛圍 |
|---|---|---|
| `dark` | 深夜石墨 | 中性深灰、低眩光 |
| `light` | 雲霧白 | 柔和亮面；功能性 UI 使用高對比深青綠 `#155f55` |
| `greenhouse` | 森林深綠 | 克制的溫室綠、避免大片高飽和色 |
| `sand` | 暖陶米 | 低彩度暖米色；功能性 UI 使用高對比深陶棕 `#6d4a0c` |
| `uninus` | Uninus | 參考 [UNiNUS 公司官網](https://www.uninus.com.tw/)：珊瑚橘 `#ff8754` 光暈、科技藍 `#3074c1` 品牌層次，以及高對比 UI 藍 `#285f9e` |

五種氛圍共用相同的層次、表面透明度與局部光暈語言；切換主題只改變環境色調，不改變按鈕的操作語意。雲霧白、暖陶米與 Uninus 的方向 icon、百分比、右上角系統標示、運轉 badge、按鈕描邊與全域圖示均改用主題專屬高對比色；小字 token 會由自動化測試檢查至少 `4.5:1`。

```yaml
theme: uninus
```

### 新版：原生 MQTT Cover

新版智慧開關已由韌體／MQTT 處理方向並註冊標準 `cover.*` 時，卡片直接選擇該 Entity；不需要安裝後端 Integration。位置、運轉方向、availability 與控制能力皆以裝置實際回報為準。

### 舊版：雙 Switch Adapter

舊版裝置只有互斥的開啟與關閉 Switch 時，先安裝 [UNiNUS Greenhouse Rollup Integration](https://github.com/ivanlee1007/uninus-greenhouse-rollup)，為每一組捲揚建立標準 Cover，再於卡片選擇 Integration 產生的 `cover.*`。

Integration Cover 會額外提供：

- 估算位置與端點校正狀態；
- 實際位置積分中的開啟／關閉動畫；
- 「開啟命令中」或「關閉命令中」；
- 到端點後「已全開／已全關」，以及底層 switch 尚在計時的提示。

### 舊版 Entity 顯示模式

將 `entity_mode` 設為 `position_entity` 時，可延續舊版設定：

```yaml
type: custom:uninus-greenhouse-rollup-card
items:
  - id: east
    name: 東側
    kind: rollup
    direction: E
    entity_mode: position_entity
    entity: input_number.up_lift_position_e
    motion_entity: binary_sensor.rollup_e_moving
    max_entity: input_number.rollup_e_maximum
    max_value: 120
```

此模式只顯示狀態，不提供 Integration 的位置保存、互鎖與開停關控制。

## 開發

```bash
npm ci --ignore-scripts
npm test
npm run build
npm run check
npx playwright install chromium webkit
npm run test:browser
```

使用 Node.js 22 或更新版本執行測試與建置；瀏覽器測試使用 Playwright Chromium，只啟動 `127.0.0.1` 合成 HA 測試頁，不會連線正式 HA 或操作馬達。建置輸出為 `uninus-greenhouse-rollup-card.js`。CI 會執行 JavaScript 測試、bundle 建置、語法檢查、HACS validation 與版本一致性檢查。

捲動回歸測試可單獨執行 `node scripts/verify-scroll-stability.mjs`（先執行 `npm run build`）。它會在 WebKit 與 Chromium 檢查手機／桌面寬度、整頁／Shadow DOM 內的捲動容器，以及有／無鍵盤焦點時的連續 HA 更新；原始碼與發佈 bundle 都必須保持捲動位置、更新狀態，且每次點擊只發送一次事件或服務呼叫。卡片更新保留既有 DOM，避免 WebKit 在整棵 Shadow DOM 被替換時重設捲動位置；焦點恢復使用 `preventScroll`。這些是引擎自動測試，不等同 iPhone 實機驗證。

## License

MIT
