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
export class Expired extends Error {}
export class Uncertain extends Error {}
export async function request(url: string, token: string, body?: object) {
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
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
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
      if (body) throw new Uncertain("保存结果未知，请先刷新核对，不要重复提交");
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
export function changes(data: Data, tab: Tab, values: string[], old?: Row) {
  const sheetId = data.ids[tab];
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
export function client(id: string, token: string) {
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
    return parse((await request(url + "?" + q, token)).sheets);
  }
  return {
    read,
    async save(
      previous: Data,
      tab: Tab,
      values: string[],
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
        await request(url + ":batchUpdate", token, { requests });
    },
  };
}
export function cents(s: string) {
  const value = s.trim().replace(/^\$\s*/, "");
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(value)) return null;
  const n = Math.round(Number(value.replaceAll(",", "")) * 100);
  return Number.isSafeInteger(n) ? n : null;
}
