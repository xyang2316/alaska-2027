# Alaska 2027 Travel Planner · V2

四人冬季行程，2027 年 2 月 18–27 日。React、TypeScript 和 Vite 静态站点，无需后端。

## 本地运行

使用 Node.js 24，在仓库根目录运行

```sh
npm ci
npm run dev
```

打开 http://localhost:5173/alaska-2027/ 。用同一局域网的 iPhone Safari 测试时，运行 `npm run dev -- --host`，使用终端显示的 Network 地址。点击四张路线卡进入对应日期，行程页一次显示一天。清单只保存在当前浏览器，清除网站数据后会重置。

运行 `npm test` 检查日期、活动、图片和公开字段。使用 `npm run build` 做类型检查和生产构建，再用 `npm run preview` 预览 dist。手动检查五个标签、日期切换、地图和官网链接，以及刷新后勾选状态是否保留。

## 免费部署到 GitHub Pages

已采用与 FretVela 相同的 [Pages 设置](https://github.com/xyang2316/alaska-2027/settings/pages)，即 Deploy from a branch → main → / (root)。访问 https://xyang2316.github.io/alaska-2027/ 。

编辑 src 后运行 `npm run build`，将生成的 index.html 和 assets/（含旧文件删除）与源码一起提交。源码入口是 src/index.html。scripts/pages.mjs 将 Vite 产物复制到仓库根目录，并让相对图片路径指向 public/。不要手改生成文件。仓库名改变时同步更新 vite.config.ts 和 scripts/pages.mjs。

## 维护与隐私

编辑 src/trip.json 的 date、city、title、image 和 activities，图片放入 public。活动含 time、name、nameEn，可选 note、choice、flight、公共 address 与 HTTPS 官网 url。night 只写过夜城市，tip 用于当天提醒。重新构建后生效。日期范围和路线分组固定于本次旅行，改期时同步调整 src/main.tsx 与测试。时段是规划建议，2 月 23 日列车班次需向 Alaska Railroad 核实。风景图仅作主题示意。

## 开启 Google 登录

正式站已配置公开浏览器参数。首次使用请在 Safari 直接打开 [Alaska 2027](https://xyang2316.github.io/alaska-2027/)，点 Google 登录，使用有权限的测试账号，只选择指定原表。若提示 Cookie 或弹窗被阻止，请按 Google 页面提示允许本次访问。选错文件时应用会拒绝读取，Google 仍可能向此应用授予所选文件的访问权，可从 Google 账号第三方连接撤销后重选。

维护配置时遵循以下步骤。仓库使用分支根目录发布，Actions 运行测试和构建一致性检查。浏览器 Key 来自 public/google.json，请在 Google Cloud 以网站来源及 Picker API 双重限制它。此文件不可存放服务器密钥。


未配置时仍可使用总览、十天行程和本机清单。四人共用同一套 Web 配置，各自用有权限的 Google 账号登录。无需服务器或付费服务。

1. 进入 [Google Cloud Console](https://console.cloud.google.com/)，选择一个专用于本应用的项目。记下 **Project number**（纯数字，并非项目 ID）。以下 API、OAuth 客户端和 Key 均使用该项目。
2. 在 API 和服务 → 库，启用 [Google Sheets API](https://console.cloud.google.com/apis/library/sheets.googleapis.com)、[Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com) 和 [Google Picker API](https://console.cloud.google.com/apis/library/picker.googleapis.com)。
3. 在 Google Auth Platform → Branding 设置应用名和联系邮箱。Audience 选择 External，Testing 下把四个使用者的 Google 账号加入 Test users。Data Access 仅请求 `https://www.googleapis.com/auth/drive.file`，用于读取和编辑使用者选定的文件。测试用户资格不授予表格访问权。
4. 在 Clients 创建 **Web application**。Authorized JavaScript origins 填 `https://xyang2316.github.io`，不要带仓库路径或尾斜杠。可另加 `http://localhost:5173` 用于本机调试。使用 GIS 弹窗 token 模式，Authorized redirect URIs 留空。只复制以 `.apps.googleusercontent.com` 结尾的 Client ID。
5. 在 API 和服务 → 凭据创建 API Key。应用限制选 Websites，允许 `https://xyang2316.github.io/*`，调试需要时再加 `http://localhost:5173/*`。API 限制仅允许 **Google Picker API**。该网站来源与同一 GitHub Pages 用户的其他项目共享，切勿使用无限制 Key。
6. 编辑 [public/google.json](public/google.json) 中的三个字符串，提交至 main。此文件会公开，严格只填前端配置。无需重编译。示意格式如下。

```json
{
  "clientId": "你的 Web Client ID",
  "pickerKey": "仅限 Picker 的浏览器 Key",
  "projectNumber": "纯数字项目编号"
}
```

7. Pages 发布后重新打开网站，点 Google 登录并允许弹窗。首次在选择器中选原有表格，共享给你的文件可从第二个视图查找。应用在内存比对 ID 的 SHA-256 摘要，只对匹配的表格调用 Sheets API。以后登录会先从这个应用已授权的表格 ID 中匹配。看不到表格时核对登录账号和原有权限。403 请检查 API、Key 限制和编辑权限，origin_mismatch 请核对 JavaScript 来源。应用不会调整共享权限。

## 数据与协作

- 公共仓库和构建产物禁止放入私人地址、身份、预订记录、真实消费、原始表格 ID、OAuth token 或 Client Secret。不要提交下载的凭据文件。私有记录和访问令牌仅在内存中，API 请求不使用浏览器缓存。退出清空本应用会话，Google 账号本身保持登录。刷新网页、重新打开或授权过期后，需要再次点击登录，成功后重新拉取，不使用 refresh token。撤销长期授权可前往 Google 账号的第三方连接管理。
- 仅使用原表格，保留第一行表头。Accommodation A:F、Bookings A:G、Expenses A:E。Bookings I:J 为角色键和私人昵称映射，键为 ragdoll、tabby、cowboy、coast。保留四个唯一昵称，付款人和负责人按昵称匹配。若更名请同时检查历史记录。按业务列排序时勿混入 I:J。
- 日期可用 Sheets 原生日期或 YYYY-MM-DD。网页写入 ISO 日期文本和数值型美元金额。交通与活动通过 Item 的 [交通]、[活动] 前缀区分，无前缀时按名称推断。住宿在入住至退房当天展示。账单按日期倒序，筛选不改变小队总额，不计算分摊。金额格式异常的记录会提示且不参与合计。
- 新增使用 appendCells，追加在该标签页所有数据之后（含配置列）。修改时重读原行，比对行号和原始值，含公式的行只允许在表格内改。仅提交有变化的单元格。Sheets 不提供这里所需的原子条件更新，检查与写入间仍存在并发窗口，避免同时排序或编辑同一行。遇到未知写入结果时先手动刷新核对，不自动重试。
- 测试可运行 `npm test`。另运行 `npx playwright install webkit`，构建后启动 `npm run preview -- --host 127.0.0.1 --strictPort`，在第二个终端运行 `npm run test:mobile`。此测试拦截 Google 请求并使用虚构记录，不验证真实 OAuth 配置。正式配置后先确认昵称、记录和刷新结果，再用一笔真实需要录入的消费验证写入。

## 图片来源

[Unsplash 许可](https://unsplash.com/license) 下的主题照片，按本地文件名前缀对应
- [15313](https://images.unsplash.com/photo-1531366936337-7c912a4589a7)
- [14869](https://images.unsplash.com/photo-1486911278844-a81c5267e227)
- [15196](https://images.unsplash.com/photo-1519681393784-d120267933ba)
- [15515](https://images.unsplash.com/photo-1551524559-8af4e6624178)

## 发布验证与故障排查

PR 和 main 的 Checks 工作流在 Node 24 下运行测试和生产构建，核对生成文件。单独检查类型可运行 `npx tsc --noEmit`。若生成文件过期，重新构建并提交。合并后 GitHub Pages 自动发布 main 根目录，.nojekyll 关闭 Jekyll 转换。

在 [Actions](https://github.com/xyang2316/alaska-2027/actions) 查看 pages build and deployment。若返回 404，核对发布分支和目录。部署后用 iPhone Safari 横竖屏刷新，检查图片、五个导航项、十个日期和底部最后一项是否可见且可点击。

## 手机录入、同步和删除

在账单、预订页直接新增记录。未连接时可暂存多行，草稿只在当前页面的内存中存放，刷新、关闭、退出或授权过期会清空。草稿不计入总额。登录后核对草稿的头像和昵称，点「确认保存」再提交。初次授权仍需在 Google Picker 选择原表，已有文件授权会自动查找原表。首次读取出现 404 时应用短暂重试，持续失败时检查 Drive 文件权限并提供重新选表入口。写操作不自动重试。

删除同步记录需要确认。应用重读并核对原记录后，仅清空业务列的值，保留物理行、单元格格式及其他列（尤其是 Bookings I:J）。公式行需直接在 Sheets 维护。删除草稿只影响当前设备内存。

## 添加到 iPhone 主屏幕

在 Safari 打开 https://xyang2316.github.io/alaska-2027/ ，点分享 → 添加到主屏幕。若看到「作为网页 App 打开」，保持开启并点添加。首次从图标打开时保持联网，等待页面和头像加载。主屏幕 App 与 Safari 可能需要分别登录。

公开行程支持离线查看。浏览器清理站点数据后需联网重新加载。Google 请求、私人记录和草稿不进入离线缓存。头像使用原创透明插画 public/crew.png 的四个分区，由 Avatar 组件显示。构建后将生成的 sw.js 与入口、资源一起提交。缓存白名单位于 scripts/pages.mjs。

### 手机端检查更新

在「总览」底部点「检查更新」。联网检查 GitHub Pages 当前的脚本和样式版本，有新版再点「立即更新」。请先保存草稿并等待表格同步完成。顶部「刷新」只同步表格。

应用在当前页面加载同源新版模块，通过 mountV1 在内存中接续有效的 Google 授权并重新读取表格，不延长授权期限。关闭页面、整页重载、系统回收页面或授权失效后需要重新登录。更新入口依赖生产构建的文件名及模块导出，请用 npm run build 和 npm run test:mobile 验证。

### 共享采购

原旅行表格内的 Shopping 工作表使用 A 列 Item 和 B 列 Bought（复选框）。登录后在「清单」添加商品、勾选已买或取消勾选。打开清单时读取，停留在前台时每 20 秒同步，也可点顶部刷新。写入前核对商品和状态，勾选只改 B 列。已买商品保留，便于核对。个人打包清单仍仅保存在本机。购物内容不写入浏览器持久存储。
