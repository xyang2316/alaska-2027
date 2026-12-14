# Alaska 2027 Travel Planner

四人冬季行程，2027 年 2 月 18–27 日。React、TypeScript 和 Vite 静态站点，无需后端。

## 本地运行

使用 Node.js 24，在仓库根目录运行

```sh
npm ci
npm run dev
```

打开 http://localhost:5173/alaska-2027/ 。用同一局域网的 iPhone Safari 测试时，运行 `npm run dev -- --host`，使用终端显示的 Network 地址。点击三张路线卡进入对应日期，行程页一次显示一天。清单只保存在当前浏览器，清除网站数据后会重置。

运行 `npm test` 检查日期、活动、图片和公开字段。使用 `npm run build` 做类型检查和生产构建，再用 `npm run preview` 预览 dist。手动检查五个标签、日期切换、地图和官网链接，以及刷新后勾选状态是否保留。

## 免费部署到 GitHub Pages

在公开仓库 Settings → Pages → Build and deployment 中将 Source 设为 GitHub Actions。将本版本合入 main 后，后续推送 main 会自动测试、构建和发布。也可在 Actions → Pages 手动运行。成功后访问 https://xyang2316.github.io/alaska-2027/ 。若仓库改名，同步修改 vite.config.ts 中的 base。

## 维护与隐私

编辑 src/trip.json 的 date、city、title、image 和 activities，图片放入 public。活动含 time、name，可选公共 address 与 HTTPS 官网 url。重新构建后生效。日期范围和路线分组固定于本次旅行，改期时同步调整 src/main.tsx 与测试。时段是规划建议，2 月 23 日列车班次需向 Alaska Railroad 核实。风景图仅作主题示意。

公开仓库、构建产物和 VITE_ 变量均可公开读取。不要放入私人地址、个人航班、真实账单、表格标识或凭证。发布前人工核对地址和内容。src/private.ts 预留只读接口，后续可通过 Google OAuth 和 Sheets API 实现。V1 不请求 Google 服务，不修改 Drive。账单只预留日期、项目、付款人、金额、备注，不分账。

## 图片来源

[Unsplash 许可](https://unsplash.com/license) 下的主题照片，按本地文件名前缀对应
- [15313](https://images.unsplash.com/photo-1531366936337-7c912a4589a7)
- [14869](https://images.unsplash.com/photo-1486911278844-a81c5267e227)
- [15196](https://images.unsplash.com/photo-1519681393784-d120267933ba)
- [15515](https://images.unsplash.com/photo-1551524559-8af4e6624178)

## 发布验证与故障排查

- PR 只运行 build，包含测试、TypeScript 检查和生产构建。单独检查类型可运行 `npx tsc --noEmit`。
- 合并到 main 后，在 [Pages 运行记录](https://github.com/xyang2316/alaska-2027/actions/workflows/pages.yml) 确认 build 和 publish 均成功。publish 只部署 dist。
- 若 publish 提示 404 或站点未启用，请仓库管理员打开 [Pages 设置](https://github.com/xyang2316/alaska-2027/settings/pages)，选择 GitHub Actions，再从 main 手动运行 Pages。
- 打开发布任务给出的网址，刷新并确认图片加载正常。用 iPhone Safari 横竖屏依次点按五个导航项和十个日期，检查选中日期与当天活动一致，滚到底部时最后一项可见且可点按。
