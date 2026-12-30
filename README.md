# 超商大夜班 3D：台北街頭活網模擬器

以台灣 24 小時便利商店與台北忠孝東路四段夜間街景為舞台的第一人稱 3D 互動網頁模擬遊戲（期末專題作品），採用 **Three.js + Vite** 開發，並附帶 **Blender 4.x Python (`bpy`) PBR 建模匯出管線**。

## 技術架構
- **前端引擎**：Three.js (`^0.182.0`)、Vite (`^8.0.0`) ES Modules
- **寫實渲染**：`ACESFilmicToneMapping`、2048px 動態陰影貼圖、HDRI 環境反光、1024p/2048p 程式化與 PNG 貼圖（含磁磚／天花板凹凸貼圖與微濕柏油粗糙度貼圖）
- **3D 資產管線**：`GLTFLoader` + `DRACOLoader` 自動載入 `public/models/*.glb`，搭配 `blender_pipeline/generate_all_assets.py` 與 `generate_textures.py`

## 操作方式
- `WASD`：移動 ｜ 滑鼠：第一人稱視角（`ESC` 釋放游標）
- `滑鼠左鍵`：互動／空手搧巴掌／按住蓄力投擲商品／武器開火
- `E`：互動 ｜ `F`：放下或歸還掃碼機與武器 ｜ `B` / `Tab`：開啟經營商店面板
- **貨架擺放模式**：`G` 切換格點吸附、`R` 旋轉 90°、`左鍵` 確認、`ESC` 取消還原

## 本機啟動方式
```bash
npm install
npm run dev
```

建置靜態版本（可用於 GitHub Pages）：
```bash
npm run build
```

（選用）使用 Blender 4.x 批次匯出 24 個 PBR `.glb` 模型：
```bash
bash blender_pipeline/run_blender.sh
```

## 專案目錄
- `src/main.js`：遊戲主迴圈、光照陰影與輸入控制
- `src/core/`：`config.js`、`textures.js`、`modelLoader.js`、`envMap.js`、`collision.js`、`audio.js`
- `src/world/`：`storeBuilder.js`、`realisticFixtures.js`、`propFactory.js`、`streetBuilder.js`
- `src/systems/`：`customerSystem.js`、`playerController.js`、`checkoutSystem.js`、`combatSystem.js`、`trafficSystem.js`、`uiSystem.js`
- `blender_pipeline/`：1024p 台灣超商商品貼圖生成與 Blender 4.x PBR `.glb` 自動匯出腳本
- `HANDOFF.md`：完整專案設計與規則說明文件
