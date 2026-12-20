import { webkit } from "playwright";
import assert from "node:assert/strict";
import { headers, roles } from "../src/private.ts";
const browser = await webkit.launch();
const page = await browser.newPage({
  isMobile: true,
  hasTouch: true,
  viewport: { width: 375, height: 812 },
});
page.setDefaultTimeout(15000);
page.on("pageerror", console.error);
const grid = (rows) => ({
  rowData: rows.map((row) => ({
    values: row.map((s) => ({
      userEnteredValue: { stringValue: s },
      formattedValue: s,
    })),
  })),
});
const sheets = Object.entries(headers).map(([title, h], sheetId) => ({
  properties: { title, sheetId },
  data: [grid([h]), grid(roles.map((k, i) => [k, "成员" + i]))],
}));
const shopping = {
  properties: { title: "Shopping", sheetId: 3 },
  data: [grid([["Item", "Bought"]])],
};
sheets.push(shopping);
let writes = 0,
  reads = 0;
let upgrade = false,
  bundle;
await page.route("**/*", async (route) => {
  const req = route.request(),
    url = req.url();
  const js = (body) =>
    route.fulfill({ body, contentType: "application/javascript" });
  if (url.includes("?check=") && upgrade) {
    const html = await (await route.fetch()).text();
    return route.fulfill({
      body: html.replace(/index-[\w-]+.js/, "index-next.js"),
      contentType: "text/html",
    });
  }
  if (url.endsWith("index-next.js")) return js(bundle);
  if (url.includes("google.json"))
    return route.fulfill({
      json: { clientId: "test", pickerKey: "test", projectNumber: "123" },
    });
  if (url.includes("accounts.google.com"))
    return js(
      "window.google={accounts:{oauth2:{initTokenClient:({callback,scope,include_granted_scopes})=>({requestAccessToken:()=>callback(scope==='https://www.googleapis.com/auth/drive.file'&&!include_granted_scopes?{access_token:'test',scope,expires_in:3600}:{})})}}}",
    );
  if (url.includes("apis.google.com/js/"))
    return js(`window.gapi={load:(_,o)=>{window.google.picker={
 ViewId:{SPREADSHEETS:"sheets"}, Action:{PICKED:"picked", CANCEL:"cancel"},DocsView:class{setOwnedByMe(){return this}},
 PickerBuilder:class{
 setDeveloperKey(){return this} setAppId(){return this} setOAuthToken(){return this}
 setLocale(){return this} setOrigin(){return this} setTitle(){return this} addView(){return this} setCallback(cb){this.cb=cb;return this}
 build(){return this} setVisible(){this.cb({action:"picked",docs:[{id:window.pick||"wrong"}]})}
 }
 };o.callback()}}`);
  if (url.includes("drive/v3"))
    return route.fulfill({ json: { files: [{ id: "unrelated" }] } });
  if (url.includes("sheets.googleapis.com")) {
    assert(url.includes("/spreadsheets/test"));
    if (new URL(url).searchParams.get("ranges") === "Shopping!A:B")
      return route.fulfill({ json: { sheets: [shopping] } });
    reads++;
    if (reads === 1) return route.fulfill({ status: 404, json: {} });
    if (req.method() === "POST") {
      writes++;
      for (const { appendCells: a, updateCells: u } of req.postDataJSON()
        .requests) {
        if (u?.range) {
          const r = u.range;
          assert.equal(r.endColumnIndex, [6, 7, 5][r.sheetId]);
          assert.equal(r.endRowIndex, r.startRowIndex + 1);
          sheets[r.sheetId].data[0].rowData[r.startRowIndex] = { values: [] };
          continue;
        }
        const row = (a?.rows ?? u.rows)[0];
        for (const c of row.values)
          c.formattedValue = String(Object.values(c.userEnteredValue)[0]);
        if (a) sheets[a.sheetId].data[0].rowData.push(row);
        else
          sheets[u.start.sheetId].data[0].rowData[u.start.rowIndex].values[
            u.start.columnIndex
          ] = row.values[0];
      }
    }
    return route.fulfill({ json: { sheets } });
  }
  if (url.endsWith(".js")) {
    const r = await route.fetch();
    return js(
      (bundle = (await r.text()).replace(
        "ea47f3dab1674f4a788a8890b3e6e82555e758a49e2f33ab8b3640035cd99275",
        "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
      )),
    );
  }
  if (!url.startsWith("http://127.0.0.1")) throw Error(url);
  return route.continue();
});
await page.addInitScript(() =>
  Object.defineProperty(navigator, "clipboard", {
    value: {
      writeText: async (text) => {
        window.lastCopy = text;
      },
    },
  }),
);
const sampleAddress = "10 A & B #5, 测试路";
async function checkAddress(address) {
  const actions = page.locator(".address").filter({ hasText: address }).first();
  await actions.getByRole("button", { name: "复制" }).tap();
  await actions.getByText("已复制").waitFor();
  assert.equal(await page.evaluate(() => window.lastCopy), address);
  for (const [label, host, param] of [
    ["Google 地图", "www.google.com", "destination"],
    ["Apple 地图", "maps.apple.com", "daddr"],
  ]) {
    const url = new URL(
      await actions.getByRole("link", { name: label }).getAttribute("href"),
    );
    assert.equal(url.hostname, host);
    assert.equal(url.searchParams.get(param), address);
  }
  await check();
}
await page.goto("http://127.0.0.1:4173/alaska-2027/");
const btn = (name) =>
  page.getByRole("button", { name, exact: true }).first().tap();
const check = async () =>
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
await page.waitForFunction(() => window.google && window.gapi);
await btn("账单");
await btn("新增账单");
await page.getByLabel("消费项目").fill("午餐");
await page.getByPlaceholder("0.00").fill("12.45");
assert.equal((await page.locator(".people").innerText()).trim(), "");
await btn("成员 3");
await btn("暂存这一行");
await page.getByText("午餐").waitFor();
await check();
await btn("总览");
await btn("Google 登录");
await page.getByText("不是指定的旅行表格", { exact: false }).waitFor();
assert.equal(reads, 0);
await page.evaluate(() => (window.pick = "test"));
await btn("Google 登录");
await page.getByText("退出", { exact: true }).waitFor();
await page.locator(".notice").waitFor({ state: "hidden" });
assert.equal(await page.locator(".squad svg").count(), 4);
assert.equal((await page.locator(".squad").innerText()).trim(), "");
await btn("行程");
for (let i = 0; i < 10; i++) {
  await page.locator(".dates button").nth(i).tap();
  assert.equal(await page.locator(".banner").count(), 1);
  assert.equal(
    await page
      .locator(".dates [aria-pressed=true]")
      .innerText()
      .then((s) => s.slice(-2)),
    String(i + 18),
  );
  await check();
}
await page.locator(".dates button").first().tap();
await btn("账单");
assert.equal(await page.getByRole("button", { name: "加一行" }).count(), 0);
assert.equal(await page.getByRole("button", { name: "新增账单" }).count(), 1);
for (const i of roles.keys()) {
  assert.ok(
    (await page.locator(".people button").nth(i).innerText()).includes(
      "成员" + i,
    ),
  );
}
async function checkPortrait(parent, name) {
  const person = page.locator(parent + " .person");
  assert.equal(await person.textContent(), "");
  assert.equal(await person.getAttribute("aria-label"), name);
  assert.ok(await person.locator("svg").isVisible());
}
await checkPortrait(".pending", "成员2");
await btn("确认保存");
assert.equal(
  await page
    .getByRole("button", { name: "成员2" })
    .getAttribute("aria-pressed"),
  "true",
);
await btn("保存到 Google Sheets");
await page.locator(".total").getByText("$12.45").waitFor();
await checkPortrait(".record", "成员2");
await check();
await page.locator(".people button").first().tap();
await page.getByText("暂无符合条件的记录").waitFor();
await btn("全部付款人");
await btn("修改");
await page.getByPlaceholder("0.00").fill("21.01");
await btn("保存到 Google Sheets");
await page.locator(".total").getByText("$21.01").waitFor();
await page.getByText("已保存", { exact: true }).waitFor();
await btn("预订");
await page.setViewportSize({ width: 320, height: 700 });
const filters = page.locator(".pills button");
assert.deepEqual(await filters.allTextContents(), [
  "全部",
  "住宿",
  "交通",
  "活动",
]);
assert.equal(await filters.locator("svg").count(), 4);
assert(
  await filters.evaluateAll(
    (buttons) => new Set(buttons.map((b) => b.offsetTop)).size === 1,
  ),
);
await check();
await page.setViewportSize({ width: 375, height: 812 });
await page.locator(".notice").waitFor({ state: "hidden", timeout: 900 });
assert.equal(await page.locator(".actions button").count(), 1);
await btn("交通");
await btn("新增预订");
assert.equal(
  await page.locator(".editor [aria-pressed=true]").innerText(),
  "交通",
);
await btn("活动");
await btn("住宿");
await page.getByLabel("住宿名称").fill("测试客房");
await btn("交通");
assert.equal(await page.getByLabel("预订项目").inputValue(), "");
await btn("住宿");
assert.equal(await page.getByLabel("住宿名称").inputValue(), "测试客房");
await page.getByLabel("备注").fill("录入人：成员1\n自助入住");
await page.getByLabel("地址").fill(sampleAddress);
await page.getByLabel("入住日期").fill("2027-02-18");
await page.getByLabel("退房日期").fill("2027-02-20");
await btn("保存到 Google Sheets");
await page.getByText("测试客房").waitFor();
await checkAddress(sampleAddress);
await btn("修改");
await checkPortrait(".editor", "成员1");
assert.equal(await page.getByLabel("备注").inputValue(), "自助入住");
await page.getByLabel("备注").fill("自助入住已确认");
await page.getByLabel("住宿名称").fill("更新客房");
await btn("保存到 Google Sheets");
await page.getByText("更新客房").waitFor();
await checkPortrait(".record", "成员1");
await page.getByText("自助入住已确认", { exact: true }).waitFor();
assert.equal(await page.getByText(/录入人/).count(), 0);
await btn("新增预订");
await page.getByLabel("预订项目").fill("测试列车");
await page.getByLabel("地址").fill("Station " + sampleAddress);
await btn("交通");
await btn("成员1");
await btn("保存到 Google Sheets");
await page.getByText("测试列车").waitFor();
await checkPortrait('.record:has-text("测试列车")', "成员1");
await checkAddress("Station " + sampleAddress);
await btn("交通");
await btn("修改");
await page.getByLabel("预订项目").fill("更新列车");
await btn("保存到 Google Sheets");
await page.getByText("更新列车").waitFor();
await btn("行程");
await page.locator(".activity .checkIn").getByText("更新客房").waitFor();
assert.equal(await page.locator(".panel.entry").count(), 0);
await checkAddress(sampleAddress);
await btn("下一天 ›");
assert.equal(await page.getByText("更新客房").count(), 0);
await btn("下一天 ›");
assert.equal(await page.getByText("更新客房").count(), 0);
assert.equal(await page.getByText(/今晚住在|今日退房/).count(), 0);
await btn("账单");
page.once("dialog", (d) => d.dismiss());
await btn("删除");
assert.equal(writes, 6);
page.once("dialog", (d) => d.accept());
await btn("删除");
await page.locator(".total").getByText("$0.00").waitFor();
await page.getByText("已从表格删除", { exact: true }).waitFor();
await page.locator(".notice").waitFor({ state: "hidden", timeout: 3500 });
await btn("清单");
await page.getByText("还没有商品，添加第一件吧。").waitFor();
await page.getByLabel("采购商品").fill("测试采购");
await btn("添加");
const grocery = page.getByRole("checkbox", { name: "测试采购" });
await grocery.waitFor();
await check();
await grocery.tap();
await page.getByText("待买 0 / 1").waitFor();
await grocery.tap();
await page.getByText("待买 1 / 1").waitFor();
shopping.data[0].rowData[1].values[1].userEnteredValue.boolValue = true;
await grocery.tap();
await page.getByText("待买 0 / 1").waitFor();
await btn("总览");
await btn("检查更新");
await page.getByText("已是最新版本").waitFor();
upgrade = true;
await page.evaluate(() => {
  window.google.accounts.oauth2.initTokenClient = () => {
    throw Error("unexpected login");
  };
});
const before = reads;
await btn("检查更新");
await btn("立即更新");
await page.getByText("发现新版").waitFor({ state: "detached" });
await page.getByText("退出", { exact: true }).waitFor();
await btn("预订");
await page.getByText("更新客房").waitFor();
assert.ok(reads > before);
await btn("退出");
assert.equal(await page.getByText("更新客房").count(), 0);
assert.equal(writes, 10);
assert(
  await page.evaluate(() => !localStorage.length && !sessionStorage.length),
);
console.log("WebKit private mock OK");
await browser.close();
