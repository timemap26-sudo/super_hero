# 變身！超級英雄

用 iPad 鏡頭玩的體感飛行遊戲：<https://timemap26-sudo.github.io/super_hero/>

![預覽圖](promo/fb-preview.jpg)

## 怎麼玩

把 iPad 立好，退後到鏡頭看得到頭和雙手。

| 動作 | 效果 |
|---|---|
| 身體左右移 | 左右飛 |
| 伸手 | 往那個方向發射；手斜上、斜下就會往上、往下飛 |
| 蹲低、踮腳 | 往下、往上飛 |
| 雙手在胸前交叉 | 技能（7 秒冷卻） |
| 雙手舉高 | 必殺技（能量滿） |

也可以選「用手指玩」：拖曳飛行、自動攻擊、按圓鈕放招。鍵盤是方向鍵、J、K。

## 英雄

| | 普通攻擊 | 技能 | 必殺技 |
|---|---|---|---|
| 赤羽 | 火焰彈 | 火羽護身 | 鳳凰降臨 |
| 雷狼 | 連鎖閃電 | 瞬雷衝刺 | 萬雷轟頂 |
| 霜月 | 冰晶箭 | 冰封世界 | 冰晶隕星 |
| 磐石 | 飛天鐵拳 | 重力震波 | 巨人模式 |
| 星塵 | 追蹤星星 | 迷你黑洞 | 銀河光炮 |

## 檔案

- `js/art.js` 角色與場景繪圖、`js/game.js` 遊戲規則、`js/pose.js` 鏡頭體感、`js/audio.js` 音效
- `promo/` FB 預覽圖、貼文圖、貼文文字和 10 張貼圖
- 沒有建置步驟，用任何靜態伺服器打開即可（鏡頭需要 https 或 localhost）

鏡頭畫面只在裝置上處理，不會上傳。

## 授權來源

體感使用 [MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe)（Apache 2.0，授權文字在 `vendor/mediapipe/`）。字型為 Dela Gothic One 與 Chiron GoRound TC 的子集（SIL OFL 1.1，見 `fonts/`）。
