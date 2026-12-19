export const roles = ["ragdoll", "tabby", "cowboy", "coast"];
export const headers = {
  Accommodation: ["Name", "Address", "Check-in", "Check-out", "Link", "Notes"],
  Bookings: ["Date", "Item", "Booked by", "Time", "Address", "Link", "Notes"],
  Expenses: ["Date", "Item", "Paid by", "Amount", "Notes"],
};
export type Tab = keyof typeof headers;
export const tabs = Object.keys(headers) as Tab[];
export type Cell = {
  userEnteredValue?: {
    boolValue?: boolean;
    formulaValue?: string;
    numberValue?: number;
    stringValue?: string;
  };
  effectiveValue?: { numberValue?: number; stringValue?: string };
  formattedValue?: string;
};
export type Row = {
  tab: Tab;
  index: number;
  values: string[];
  snapshot: string;
  locked: boolean;
};
export type Data = { names: string[]; rows: Row[]; ids: Record<Tab, number> };
type Grid = { rowData?: { values?: Cell[] }[] };
type Sheet = { properties: { sheetId: number; title: Tab }; data: Grid[] };
export class Missing extends Error {}
export class Expired extends Error {}
export class Uncertain extends Error {}
export async function request(
  url: string,
  token: string,
  body?: object,
  resource?: string,
) {
  const control = new AbortController();
  const timer = setTimeout(() => control.abort(), 25000);
  try {
    const r = await fetch(url, {
      method: body ? "POST" : "GET",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      signal: control.signal,
      headers: {
        Authorization: "Bearer " + token,
        ...(resource ? { "X-Goog-Drive-Resource-Keys": resource } : {}),
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (r.status === 404)
      throw new Missing(
        body
          ? "写入失败，表格不可用（404）。请重新授权并核对记录。"
          : url.includes("drive/v3")
            ? "Drive 未找到已授权文件（404）"
            : "Sheets 暂时无法读取旅行表格（404）",
      );
    if (r.status === 401) throw new Expired("授权已过期，请重新登录");
    if (r.status === 403)
      throw Error("没有访问权限，请检查账号、编辑权限和 API 配置");
    if (r.status === 429) throw Error("请求过于频繁，请稍后刷新");
    if (r.status >= 500) throw new TypeError();
    if (!r.ok)
      throw Error("Google 请求失败，请检查表格或配置（" + r.status + "）");
    return await r.json();
  } catch (e) {
    if (
      e instanceof TypeError ||
      e instanceof DOMException ||
      e instanceof SyntaxError
    ) {
      if (body) throw new Uncertain("写入结果未知，请先刷新核对，不要重复提交");
      throw Error("网络异常，请稍后刷新");
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
export function parse(sheets: Sheet[]): Data {
  const rows: Row[] = [],
    ids = {} as Data["ids"];
  const names: string[] = [];
  for (const tab of tabs) {
    const sheet = sheets.find((s) => s.properties.title === tab);
    if (!sheet) throw Error("缺少 " + tab);
    ids[tab] = sheet.properties.sheetId ?? 0;
    const grid = sheet.data[0]?.rowData ?? [];
    const fields = headers[tab];
    if (
      fields.some(
        (key, i) => grid[0]?.values?.[i]?.formattedValue?.trim() !== key,
      )
    )
      throw Error(tab + " 表头不匹配，请核对列顺序");
    if (tab === "Bookings") {
      const map = new Map(
        sheet.data[1]?.rowData?.map((r) => [
          r.values?.[0]?.formattedValue,
          r.values?.[1]?.formattedValue?.trim(),
        ]),
      );
      for (const key of roles) names.push(map.get(key) || "");
      if (names.includes("") || new Set(names).size !== 4)
        throw Error("请检查 Bookings I:J 的四个角色与昵称");
    }
    grid.forEach(({ values = [] }, index) => {
      if (!index || !values.some((c) => c.userEnteredValue || c.effectiveValue))
        return;
      const cells = fields.map((_, i) => values[i] || {});
      const strings = cells.map((cell, i) => {
        const num = cell.effectiveValue?.numberValue;
        if (num !== undefined) {
          if (
            ["Date", "Check-in", "Check-out"].includes(fields[i]) &&
            num > 0 &&
            num < 100000
          )
            return new Date((Math.floor(num) - 25569) * 86400000)
              .toISOString()
              .slice(0, 10);
          if (fields[i] === "Time")
            return new Date(Math.round(num * 86400) * 1000)
              .toISOString()
              .slice(11, 16);
          if (fields[i] === "Amount") return String(num);
        }
        return cell.formattedValue ?? "";
      });
      rows.push({
        tab,
        index,
        values: strings,
        snapshot: JSON.stringify(cells.map((c) => c.userEnteredValue)),
        locked: cells.some((c) => c.userEnteredValue?.formulaValue),
      });
    });
  }
  return { rows, ids, names };
}
export function changes(
  data: Data,
  tab: Tab,
  values: string[] | null,
  old?: Row,
) {
  const sheetId = data.ids[tab];
  if (values === null) {
    if (
      !old ||
      old.tab !== tab ||
      old.index < 1 ||
      old.locked ||
      !data.rows.some(
        (r) =>
          r.index === old.index &&
          r.tab === tab &&
          !r.locked &&
          r.snapshot === old.snapshot,
      )
    )
      throw Error("记录已变化或含公式，请刷新后核对");
    // Clear only the business cells. Deleting a physical row would shift private settings in I:J.
    return [
      {
        updateCells: {
          range: {
            sheetId,
            startRowIndex: old.index,
            endRowIndex: old.index + 1,
            startColumnIndex: 0,
            endColumnIndex: headers[tab].length,
          },
          rows: [],
          fields: "userEnteredValue",
        },
      },
    ];
  }
  const cells = values.map((s, i) => ({
    userEnteredValue:
      headers[tab][i] === "Amount"
        ? { numberValue: Number(s) }
        : { stringValue: s },
  }));
  if (!old)
    return [
      {
        appendCells: {
          sheetId,
          rows: [{ values: cells }],
          fields: "userEnteredValue",
        },
      },
    ];
  const row = data.rows.find((r) => r.tab === tab && r.index === old.index);
  if (!row || row.locked || row.snapshot !== old.snapshot)
    throw Error("记录已变化或含公式，请刷新后核对");
  return cells.flatMap((cell, i) =>
    old.values[i] === values[i]
      ? []
      : [
          {
            updateCells: {
              start: { sheetId, rowIndex: old.index, columnIndex: i },
              rows: [{ values: [cell] }],
              fields: "userEnteredValue",
            },
          },
        ],
  );
}
export type Grocery = {
  index: number;
  item: string;
  bought: boolean;
  sheetId: number;
  locked: boolean;
};
export function groceries(sheet: Sheet): Grocery[] {
  const rows = sheet?.data?.[0]?.rowData ?? [];
  const header = rows[0]?.values;
  if (
    header?.[0]?.formattedValue !== "Item" ||
    header?.[1]?.formattedValue !== "Bought"
  )
    throw Error("请检查 Shopping 表头");
  return rows.flatMap(({ values }, index) => {
    const item = values?.[0]?.formattedValue?.trim();
    if (!index || !item) return [];
    const check = values?.[1]?.userEnteredValue;
    return [
      {
        index,
        item,
        bought: check?.boolValue === true,
        sheetId: sheet.properties.sheetId ?? 0,
        locked:
          !!values?.[0]?.userEnteredValue?.formulaValue ||
          (!!check && check.boolValue === undefined),
      },
    ];
  });
}
export function client(id: string, token: string, key?: string) {
  const resource = key ? id + "/" + key : undefined;
  const url =
    "https://sheets.googleapis.com/v4/spreadsheets/" + encodeURIComponent(id);
  const q = new URLSearchParams({
    fields:
      "sheets(properties(title,sheetId),data(rowData(values(userEnteredValue,effectiveValue,formattedValue))))",
  });
  for (const range of [
    "Accommodation!A:F",
    "Bookings!A:G",
    "Bookings!I:J",
    "Expenses!A:E",
  ])
    q.append("ranges", range);
  async function read() {
    return parse(
      (await request(url + "?" + q, token, undefined, resource)).sheets,
    );
  }
  async function shopping(
    change: string | Grocery | undefined,
    active: () => boolean,
  ) {
    const query = new URLSearchParams({
      ranges: "Shopping!A:B",
      fields:
        "sheets(properties(sheetId),data(rowData(values(formattedValue,userEnteredValue))))",
    });
    const get = async () =>
      (await request(url + "?" + query, token, undefined, resource)).sheets[0];
    const sheet = await get();
    const items = groceries(sheet);
    if (!change || !active()) return items;
    const sheetId = sheet.properties.sheetId ?? 0;
    let edit;
    if (typeof change === "string") {
      if (items.some((g) => !g.bought && g.item === change))
        throw Error("待购清单已有这件商品");
      edit = {
        appendCells: {
          sheetId,
          rows: [
            {
              values: [
                { userEnteredValue: { stringValue: change } },
                {
                  userEnteredValue: { boolValue: false },
                  dataValidation: {
                    condition: { type: "BOOLEAN" },
                    strict: true,
                    showCustomUi: true,
                  },
                },
              ],
            },
          ],
          fields: "userEnteredValue,dataValidation",
        },
      };
    } else {
      const fresh = items.find((i) => i.index === change.index);
      if (
        !fresh ||
        fresh.locked ||
        fresh.sheetId !== change.sheetId ||
        fresh.item !== change.item
      )
        throw Error("商品已变动，请刷新清单");
      if (fresh.bought !== change.bought) return items;
      edit = {
        updateCells: {
          start: { sheetId, rowIndex: fresh.index, columnIndex: 1 },
          rows: [
            { values: [{ userEnteredValue: { boolValue: !fresh.bought } }] },
          ],
          fields: "userEnteredValue",
        },
      };
    }
    await request(url + ":batchUpdate", token, { requests: [edit] }, resource);
    try {
      return groceries(await get());
    } catch (e) {
      if (e instanceof Expired) throw e;
      throw new Uncertain("已保存，请刷新核对采购清单");
    }
  }
  return {
    shopping,
    read,
    // Picker access may take a moment to reach Sheets. Never repeat a mutation.
    async connect(active: () => boolean) {
      for (const ms of [0, 700, 1800, 3200]) {
        if (ms) await new Promise((resolve) => setTimeout(resolve, ms));
        if (!active()) return;
        try {
          return await read();
        } catch (e) {
          if (!(e instanceof Missing)) throw e;
        }
      }
      if (!active()) return;
      await request(
        "https://www.googleapis.com/drive/v3/files/" +
          encodeURIComponent(id) +
          "?fields=id&supportsAllDrives=true",
        token,
        undefined,
        resource,
      );
      throw new Missing(
        "Drive 已确认文件，Sheets 仍无法读取（404）。请稍后点刷新。",
      );
    },
    async save(
      previous: Data,
      tab: Tab,
      values: string[] | null,
      old?: Row,
      active = () => true,
    ) {
      const fresh = await read();
      if (!active()) return;
      if (
        fresh.ids[tab] !== previous.ids[tab] ||
        fresh.names.join("\n") !== previous.names.join("\n")
      )
        throw Error("表格配置已变化，请刷新");
      const requests = changes(fresh, tab, values, old);
      if (requests.length)
        await request(url + ":batchUpdate", token, { requests }, resource);
    },
  };
}
export function cents(s: string) {
  const value = s.trim().replace(/^\$\s*/, "");
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(value)) return null;
  const n = Math.round(Number(value.replaceAll(",", "")) * 100);
  return Number.isSafeInteger(n) ? n : null;
}
