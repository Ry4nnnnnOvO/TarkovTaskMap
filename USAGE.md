# Tarkov Task Map · 塔科夫任务寻路

《逃离塔科夫》的离线行动规划器：选地图、勾任务、标 A 点，自动排出一条按坐标排序的路线；支持卫星图、楼层地图、撤离点条件、Boss 标记，以及局域网手机同步。

基于 **RAID ROUTER 0.5.2** 的前端重建为 Electron 桌面应用（原版为 Tauri + WebView2），仅用于个人离线使用。

## 功能

- **11 张地图**：卫星图 / 线稿一键切换；卫星瓦片已随仓库提供（`app/maps/satellite/`，约 172 MB），缺失的瓦片启动后会自动补下载，离线可用
- **任务路线**：按商人筛选任务，生成按坐标排序的路线，每段不同颜色，可 `分步查看`
- **撤离点**：带条件标注（需钥匙 / 信号弹 / 付费载具 / 随机等），默认自动选「无条件」；换点后自动重新规划
- **地图标注**：中文地名、Boss 骷髅标记、危险区（红）、铁路 / 电力线（黄虚线）；左下设置面板可分别开关地名、卫星图、撤离点、Boss
- **楼层地图**：中心区、街区支持楼层切换；1F 使用卫星图，2F 以上使用楼层图
- **截图定位**：监听塔科夫截图目录，解析文件名里的坐标实时更新 A 点
- **流程**：选完任务点「完成」→ 进入等待状态（地图上提示「等待游戏开始」），底部按钮为「同步至手机」，点它出二维码；收到第一张截图、A 点出现后提示自动消失
- **手机同步**：二维码连接局域网，手机端为纯地图 + 任务 / 撤离点控制，双向同步
- 托盘常驻、截图自动清理、后台 / 全屏不节流

## 运行

```bash
npm install
npm start
```

需要 Node.js 18+。仓库已带完整卫星瓦片（`app/maps/satellite/`）；启动 4 秒后仍会在后台检查并补齐缺失瓦片。

## 构建便携版

```bash
npm install
npm run build                    # → dist/Tarkov Task Map/Tarkov Task Map.exe
INCLUDE_TILES=1 npm run build    # 连卫星瓦片一起打包
```

当前已打包的便携版放在桌面：`D:\Desktop\Tarkov Task Map\Tarkov Task Map.exe`（仓库里不保存运行时）。

## 目录结构

```
（本仓库根目录就是 src 的内容）
├─ main.js        Electron 主进程：本地静态服务、截图监听、局域网同步、托盘、清理
├─ preload.js     window.RR_DESKTOP 桌面桥（对齐原版 Tauri 命令契约）
├─ package.json   npm start / npm run build
├─ app/           前端
│  ├─ index.html
│  ├─ app.js          地图 / 任务 / 路线 / 撤离点 / 楼层逻辑
│  ├─ position.js     截图定位与 A 点渲染
│  ├─ sync.js         局域网手机同步（宿主 + 远端）
│  ├─ map_select.js   地图下拉
│  ├─ auto_cache.js   启动自动缓存卫星瓦片
│  ├─ custom.css / ui_v2.css   主题与组件样式
│  ├─ data/           任务、地图配置、赛季、楼梯数据、中文地名
│  └─ maps/           线稿 SVG + satellite/（瓦片缓存） + stair-maps/（楼层 SVG）
├─ scripts/build-portable.sh
```

## 实现要点

- 前端从 0.5.2 安装包中经 WebView2 远程调试导出，Electron 复刻其 `window.RR_DESKTOP` 接口（截图目录、小窗、全局热键、版本），因此前端代码保持原版结构
- 原版授权 / 赞赏已移除；固定「任务路线」模式，只保留规划页
- 卫星瓦片通过本地服务 `/sat/<map>/<z>/<x>/<y>.png` 落盘到 `app/maps/satellite/`，缺瓦片时返回空白图，不阻塞渲染
- 性能处理：危险区与铁路合并为单张图片叠加层、SVG 覆盖层 `will-change` 提升合成、关闭毛玻璃与入场动画、瓦片 `updateWhenIdle`、窗口遮挡时暂停合成
- 手机端 `?remote=1` 复用同一套前端，SSE 推送规划状态

## 素材与版权

图标为本项目自绘（黑底白色路线标记），不含任何官方素材；地图线稿（tarkov-dev SVG maps）、卫星瓦片（assets.tarkov.dev）、任务与物品数据（tarkov.dev）版权归各自作者。本项目仅用于个人离线使用与学习，请勿商用或再分发素材。

## 已知限制

- 路线为直线距离估算，实战需结合地形绕行
- 楼梯寻路目前仅支持中心区、街区
- 撤离条件按社区资料整理，可能随游戏档期变化
