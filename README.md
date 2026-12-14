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

已采用与 FretVela 相同的 [Pages 设置](https://github.com/xyang2316/alaska-2027/settings/pages)，即 Deploy from a branch → main → / (root)。访问 https://xyang2316.github.io/alaska-2027/ 。

编辑 src 后运行 `npm run build`，将生成的 index.html 和 assets/（含旧文件删除）与源码一起提交。源码入口是 src/index.html。scripts/pages.mjs 将 Vite 产物复制到仓库根目录，并让相对图片路径指向 public/。不要手改生成文件。仓库名改变时同步更新 vite.config.ts 和 scripts/pages.mjs。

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

PR 和 main 的 Checks 工作流在 Node 24 下运行测试和生产构建，核对生成文件。单独检查类型可运行 `npx tsc --noEmit`。若生成文件过期，重新构建并提交。合并后 GitHub Pages 自动发布 main 根目录，.nojekyll 关闭 Jekyll 转换。

在 [Actions](https://github.com/xyang2316/alaska-2027/actions) 查看 pages build and deployment。若返回 404，核对发布分支和目录。部署后用 iPhone Safari 横竖屏刷新，检查图片、五个导航项、十个日期和底部最后一项是否可见且可点击。
