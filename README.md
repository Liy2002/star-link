# 星链监测预警系统控制界面

面向星链卫星下行监控、星链终端上行测向与 24 小时态势管理的 React 仪表盘原型。界面采用以 `#00B0F0 → #3CFEFF` 为主轴的深色航天态势风格；按钮、卡片和导航均为扁平化表面，不使用液态玻璃高光、背景模糊、立体阴影或抬升动画。

## 已实现

- 下行监测：按距离排序的 8 颗近邻卫星、±15 分钟过顶时间轴、过顶亮条和状态、多选/取消选择，以及卫星列表—地图—右侧联动对象三方同步高亮。
- 空间地图：默认加载以 SH-MSS-01 GPS 坐标为中心的上海城市地图，并可切换 WGS84 三维地球；包含本地 GLB 卫星模型、常驻距离缩放标签、选中轮廓、空间轨道/城市地面投影轨迹、低透明度波束锥与地面足迹、星地链路、六边形小区、缩放/复位/全屏与图层开关。
- 频谱监测：10.7–12.7 GHz 全频段被划分为 8 个 250 MHz 接收窗口，4 FPS 模拟帧只更新当前窗口并移动背景高亮，其余频点保持上一帧；支持滚轮缩放、拖拽平移、复位、暂停/继续及 Canvas 瀑布历史。
- 解析结果：小区卡片展示编号、经纬度、出现时间与质量，点击后 Cesium 地图绘制并聚焦六边形边界。
- 终端管理：根据 `ageMinutes` 自动计算 10 分钟内活跃状态并优先排序，仅保留 24 小时内记录；历史终端灰显，展示终端 ID、通信卫星、上下行号、出现时间并可进入定位分析。
- 上行测向：监测站/无人机卡片、多源测向交汇热区、15 秒最大信号强度及融合位置解算。
- 态势管理：24 小时 KPI、逐小时终端柱状图、终端时间序列、蜂窝小区热度与排行。
- 数据接入：Axios API 客户端和 WebSocket 接口；未配置后端时自动使用模拟实时帧。
- 适配与无障碍：桌面仪表盘和 375px 单列布局、键盘焦点、可见标签、44px 高频操作热区、减少动态效果偏好。

## 运行

```bash
pnpm install
pnpm dev
```

浏览器打开 `http://localhost:4173`。

Cesium 的 Workers、Assets、Widgets 与 ThirdParty 运行资源已放在 `public/cesium`，全球视图使用本地 Natural Earth 影像，不需要 Cesium ion Token；城市地图使用 OpenStreetMap 在线瓦片，联网时可显示道路与中文地名。

生产构建：

```bash
pnpm build
pnpm preview
```

## 后端接入

在项目根目录创建 `.env.local`：

```env
VITE_API_BASE_URL=http://localhost:8080/api
VITE_WS_URL=ws://localhost:8080/ws/monitor
```

Axios 封装位于 `src/services/api.js`，WebSocket/模拟帧切换位于 `src/hooks/useRealtimeFeed.js`。

## 技术栈

React 18、Vite、CesiumJS、ECharts Canvas、Three.js、Axios、WebSocket、Lucide SVG Icons。
