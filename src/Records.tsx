import { Address } from "./Address";
import { useState } from "react";
import {
  ArrowUpRight,
  LayoutGrid,
  BedDouble,
  CarFront,
  MountainSnow,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  LogOut,
  UserRound,
} from "lucide-react";
import { Avatar } from "./Avatar";
import { cents, headers, roles, type Row, type Tab } from "./private";
import type { Travel } from "./useTravel";

const usd = (n: number) =>
  (n / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const labels = {
  Accommodation: ["住宿名称", "地址", "入住日期", "退房日期", "链接", "备注"],
  Bookings: ["日期", "预订项目", "负责人", "时间", "地址", "链接", "备注"],
  Expenses: ["日期", "消费项目", "付款人", "金额 · USD", "备注"],
};
const title = { Accommodation: "住宿", Bookings: "预订", Expenses: "账单" };
const dateOf = (r: Row) => r.values[r.tab === "Accommodation" ? 2 : 0];
const categories = ["住宿", "交通", "活动"] as const;
const categoryIcons = {
  "": LayoutGrid,
  住宿: BedDouble,
  交通: CarFront,
  活动: MountainSnow,
};
function CategoryLabel({ value }: { value: keyof typeof categoryIcons }) {
  const Icon = categoryIcons[value];
  return (
    <>
      {value || "全部"}
      <Icon size={18} aria-hidden="true" />
    </>
  );
}
function category(r: Row) {
  if (r.tab === "Accommodation") return "住宿";
  if (/^\[(交通|活动)\]/.test(r.values[1])) return r.values[1].slice(1, 3);
  return /机场|航班|火车|租车|交通|大巴|接送|flight|train|rail|rental|car hire|shuttle/i.test(
    r.values[1],
  )
    ? "交通"
    : "活动";
}
export function Account({ t }: { t: Travel }) {
  return (
    <div className="account">
      {t.online ? (
        <>
          <button disabled={t.busy} onClick={t.refresh}>
            <RefreshCw size={15} />
            刷新
          </button>
          <button onClick={t.logout}>
            <LogOut size={15} />
            退出
          </button>
        </>
      ) : (
        <button disabled={t.busy} onClick={t.login}>
          <UserRound size={16} />
          Google 登录
        </button>
      )}
    </div>
  );
}
function Person({ name, names }: { name: string; names: string[] }) {
  const i = names.indexOf(name);
  if (i < 0) return <span className="person">{name || "未指定"}</span>;
  return (
    <span
      className="person"
      role="img"
      aria-label={names === roles ? "成员 " + (i + 1) : name}
    >
      <Avatar i={i} size={30} />
    </span>
  );
}
function People({
  names,
  selected,
  choose,
  totals,
}: {
  names: string[];
  selected: string;
  choose: (s: string) => void;
  totals?: number[];
}) {
  return (
    <div className="people">
      {names.map((n, i) => (
        <button
          key={n}
          type="button"
          aria-label={names === roles ? "成员 " + (i + 1) : undefined}
          aria-pressed={selected === n}
          onClick={() => choose(n)}
        >
          <Avatar i={i} />
          {names !== roles && n}
          {totals && <b>{usd(totals[i])}</b>}
        </button>
      ))}
    </div>
  );
}
export function Squad() {
  return (
    <div className="squad">
      {roles.map((role, i) => (
        <div key={role}>
          <Avatar i={i} size={54} />
        </div>
      ))}
    </div>
  );
}
function recordDisplay(row: Row, names: string[]) {
  const notes = row.values.at(-1) ?? "";
  if (row.tab !== "Accommodation") return { person: row.values[2], notes };
  const tag = /^\s*录入人[ \t]*[：:]([^\r\n]+)(?:\r?\n|\r|$)/.exec(notes);
  const person = tag?.[1].trim();
  if (!tag || !person || !names.includes(person))
    return { person: null, notes };
  return { person, notes: notes.slice(tag[0].length) };
}

function Details({ row, notes }: { row: Row; notes: string }) {
  const a = row.values,
    stay = row.tab === "Accommodation";
  const address = a[stay ? 1 : 4],
    url = a[stay ? 4 : 5];
  return (
    <>
      <b>{stay ? a[0] : a[1].replace(/^\[(交通|活动)\]\s*/, "")}</b>
      {stay ? (
        <p>
          {a[2]} 至 {a[3]}
        </p>
      ) : (
        <p>{a[3]}</p>
      )}
      {address && <Address value={address} key={address} />}
      {/^https?:\/\//i.test(url) && (
        <a href={url} target="_blank" rel="noreferrer">
          <ArrowUpRight size={17} />
          预订链接
        </a>
      )}
      {notes && <p>{notes}</p>}
    </>
  );
}
type Draft = { tab: Tab; old?: Row; kind?: "交通" | "活动" };
function Editor({
  t,
  draft,
  close,
}: {
  t: Travel;
  draft: Draft;
  close: () => void;
}) {
  const { old } = draft;
  const names = t.data?.names ?? roles;
  const stay = old?.tab === "Accommodation" ? recordDisplay(old, names) : null;
  const local = old && old.index < 0;
  const [payer, choose] = useState(() =>
    old ? names.indexOf(old.values[2]) : -1,
  );
  const [kind, setKind] = useState(
    old
      ? category(old)
      : draft.tab === "Accommodation"
        ? "住宿"
        : (draft.kind ?? "活动"),
  );
  const tab: Tab =
    old || draft.tab === "Expenses"
      ? draft.tab
      : kind === "住宿"
        ? "Accommodation"
        : "Bookings";
  const [otherFields, remember] = useState<string[]>();
  function switchKind(next: (typeof categories)[number]) {
    const nextTab = next === "住宿" ? "Accommodation" : "Bookings";
    if (nextTab !== tab) {
      remember(v);
      set(
        otherFields ??
          headers[nextTab].map((key) =>
            ["Check-in", "Date"].includes(key)
              ? new Date().toLocaleDateString("sv-SE")
              : "",
          ),
      );
    }
    setKind(next);
    fail("");
  }
  const [v, set] = useState(() =>
    headers[tab].map((key, i) => {
      let s =
        old?.values[i] ??
        (["Check-in", "Date"].includes(key)
          ? new Date().toLocaleDateString("sv-SE")
          : "");
      if (tab === "Bookings" && i === 1)
        s = s.replace(/^\[(交通|活动)\]\s*/, "");
      if (key === "Notes" && stay) return stay.notes;
      if (key === "Amount") s = s.replace(/[$,]/g, "");
      return s;
    }),
  );
  const [error, fail] = useState("");
  function change(i: number, s: string) {
    set(v.map((a, k) => (i === k ? s : a)));
    fail("");
  }
  return (
    <form
      className="panel editor"
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        const values = v.map((s) => s.trim());
        if (stay?.person && old) {
          const raw = old.values[5];
          const prefix = raw.slice(0, raw.length - stay.notes.length);
          values[5] =
            v[5] === stay.notes
              ? raw
              : prefix +
                (values[5] && !/[\r\n]$/.test(prefix) ? "\n" : "") +
                values[5];
        }
        if (tab !== "Accommodation" && payer >= 0) values[2] = names[payer];
        if (tab === "Accommodation" && values[3] <= values[2])
          return fail("退房日期应晚于入住日期");
        if (tab !== "Accommodation" && !values[2]) return fail("请选择成员");
        if (tab === "Expenses" && !cents(values[3]))
          return fail("请输入大于零的美元金额，最多两位小数");
        if (!values[tab === "Accommodation" ? 0 : 1]) return fail("请填写名称");
        if (tab === "Bookings") values[1] = "[" + kind + "] " + values[1];
        if (!t.data) {
          const row = {
            tab,
            index: old?.index ?? -Date.now(),
            values,
            locked: false,
            snapshot: "",
          };
          t.setDrafts((rows) => [
            row,
            ...rows.filter((r) => r.index !== row.index),
          ]);
          close();
          return;
        }
        t.save(tab, values, local ? undefined : old, () => {
          if (local)
            t.setDrafts((rows) => rows.filter((r) => r.index !== old.index));
          close();
        });
      }}
    >
      <div className="row">
        <b>
          {old ? "修改" : "新增"}
          {!old && tab !== "Expenses" ? "预订" : title[tab]}
        </b>
        <button type="button" disabled={t.busy} onClick={close}>
          取消
        </button>
      </div>
      <fieldset disabled={t.busy || t.blocked}>
        {(tab === "Bookings" || (!old && tab === "Accommodation")) && (
          <div className="pills" role="group" aria-label="预订类型">
            {categories.slice(old ? 1 : 0).map((s) => (
              <button
                type="button"
                key={s}
                aria-pressed={s === kind}
                onClick={() => switchKind(s)}
              >
                <CategoryLabel value={s} />
              </button>
            ))}
          </div>
        )}
        {stay?.person && <Person name={stay.person} names={names} />}
        {headers[tab].map((key, i) => {
          const date = ["Date", "Check-in", "Check-out"].includes(key);
          const props = {
            value: v[i],
            onChange: (e: { target: { value: string } }) =>
              change(i, e.target.value),
          };
          if (key === "Address")
            return (
              <div key={key}>
                <label>
                  地址
                  <input {...props} />
                </label>
                <Address editing key={v[i]} value={v[i]} />
              </div>
            );
          if (key.endsWith(" by"))
            return (
              <div key={key}>
                {labels[tab][i]}
                <People
                  names={names}
                  selected={names[payer] ?? ""}
                  choose={(s) => {
                    choose(names.indexOf(s));
                    change(i, s);
                  }}
                />
                {v[i] && payer < 0 && <p>原记录为 {v[i]}</p>}
              </div>
            );
          return (
            <label key={key}>
              {labels[tab][i]}
              {key === "Notes" ? (
                <textarea placeholder="选填" {...props} />
              ) : (
                <input
                  required={date || ["Name", "Item", "Amount"].includes(key)}
                  type={date ? "date" : key === "Link" ? "url" : "text"}
                  pattern={key === "Link" ? "https?://.+" : undefined}
                  inputMode={key === "Amount" ? "decimal" : undefined}
                  placeholder={
                    key === "Amount" ? "0.00" : key === "Time" ? "如 10:30" : ""
                  }
                  {...props}
                />
              )}
            </label>
          );
        })}
        {!t.data && (
          <p>
            暂存仅在本页有效，刷新、退出或关闭会丢失。连接后点草稿确认保存。
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={t.busy || t.blocked}>
          {t.busy
            ? "正在连接…"
            : t.data
              ? "保存到 Google Sheets"
              : "暂存这一行"}
        </button>
      </fieldset>
    </form>
  );
}
export function Records({ t, expense }: { t: Travel; expense: boolean }) {
  const [filter, select] = useState("");
  const [draft, edit] = useState<Draft>();
  const names = t.data?.names ?? roles;
  const pending = t.drafts
    .filter((r) => (r.tab === "Expenses") === expense)
    .map((row) => {
      if (row.tab === "Accommodation") return row;
      const i = roles.indexOf(row.values[2]);
      return {
        ...row,
        values: row.values.map((s, k) => (k === 2 && i >= 0 ? names[i] : s)),
      };
    });
  const data = t.data ?? { names, rows: [] };
  function open(d?: Draft) {
    edit(d);
    if (!t.blocked && !t.missing) t.clear();
    window.scrollTo(0, 0);
  }
  if (draft) return <Editor t={t} draft={draft} close={() => open()} />;
  const all = data.rows.filter((r) => (r.tab === "Expenses") === expense);
  const sum = (name?: string) =>
    all.reduce(
      (s, r) =>
        s + (!name || name === r.values[2] ? (cents(r.values[3]) ?? 0) : 0),
      0,
    );
  const shown = all
    .filter((r) => !filter || (expense ? r.values[2] : category(r)) === filter)
    .sort(
      (a, b) =>
        (expense ? -1 : 1) *
        (dateOf(a).localeCompare(dateOf(b)) || a.index - b.index),
    );
  return (
    <>
      <div className="actions">
        <button
          className="primary"
          disabled={t.busy || t.blocked}
          onClick={() => {
            select("");
            open(
              expense
                ? { tab: "Expenses" }
                : filter === "住宿"
                  ? { tab: "Accommodation" }
                  : {
                      tab: "Bookings",
                      kind: filter === "交通" ? "交通" : "活动",
                    },
            );
          }}
        >
          <Plus size={20} />
          {expense ? "新增账单" : "新增预订"}
        </button>
      </div>
      {(!t.data || pending.length > 0) && (
        <div className="panel entry">
          <div className="row">
            <b>待保存 · {pending.length} 行</b>
            {!t.data && (
              <button
                disabled={t.busy}
                onClick={t.online ? t.refresh : t.login}
              >
                {t.online ? "重试连接" : "登录同步"}
              </button>
            )}
          </div>
          {pending.map((row) => (
            <div className="row pending" key={row.index}>
              <div>
                <b>{row.values[row.tab === "Accommodation" ? 0 : 1]}</b>
                <p>
                  {dateOf(row)} {expense ? usd(cents(row.values[3]) ?? 0) : ""}
                </p>
              </div>
              {row.tab !== "Accommodation" && (
                <Person names={names} name={row.values[2]} />
              )}
              <button onClick={() => open({ tab: row.tab, old: row })}>
                {t.data ? "确认保存" : "编辑"}
              </button>
              <button
                aria-label="移除草稿"
                onClick={() =>
                  t.setDrafts((rows) =>
                    rows.filter((r) => r.index !== row.index),
                  )
                }
              >
                移除
              </button>
            </div>
          ))}
          <p>
            {pending.length
              ? "草稿尚未同步，刷新或退出会丢失。"
              : "可直接新增，连接后查看并保存小队记录。"}
          </p>
        </div>
      )}
      {t.data && (
        <>
          {expense ? (
            <article className="panel entry">
              <div className="row">
                旅行总消费 · USD
                <button onClick={() => select("")}>
                  {filter ? "全部付款人" : "按头像筛选"}
                </button>
              </div>
              <div className="total">{usd(sum())}</div>
              <People
                names={data.names}
                selected={filter}
                choose={(n) => select(filter === n ? "" : n)}
                totals={data.names.map((n) => sum(n))}
              />
              {all.some((r) => cents(r.values[3]) === null) && (
                <p>金额格式异常的行未计入总额。</p>
              )}
              {all.some((r) => !data.names.includes(r.values[2])) && (
                <p>未匹配成员的消费仅计入总额。</p>
              )}
            </article>
          ) : (
            <div className="pills">
              {(["", ...categories] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => select(s)}
                  aria-pressed={filter === s}
                >
                  <CategoryLabel value={s} />
                </button>
              ))}
            </div>
          )}
          {!shown.length && <p>暂无{filter ? "符合条件的" : ""}记录</p>}
          {shown.map((row, i) => {
            const v = row.values;
            const { person, notes } = recordDisplay(row, data.names);
            return (
              <div key={row.tab + row.index}>
                {(!i || dateOf(shown[i - 1]) !== dateOf(row)) && (
                  <h3>{dateOf(row) || "日期待定"}</h3>
                )}
                <div className="panel entry record">
                  {expense ? (
                    <div className="row">
                      <b>{v[1]}</b>
                      <b>{cents(v[3]) === null ? v[3] : usd(cents(v[3])!)}</b>
                    </div>
                  ) : (
                    <>
                      <small>{category(row)}</small>
                      <Details row={row} notes={notes} />
                    </>
                  )}
                  {expense && v[4] && <p>{v[4]}</p>}
                  <div className="row">
                    <div>
                      {person !== null && (
                        <Person name={person} names={data.names} />
                      )}
                    </div>
                    <div className="recordControls">
                      <button
                        disabled={row.locked || t.busy || t.blocked}
                        onClick={() => open({ tab: row.tab, old: row })}
                      >
                        <Pencil size={15} />
                        {row.locked ? "公式行" : "修改"}
                      </button>
                      {!row.locked && (
                        <button
                          className="remove"
                          disabled={t.busy || t.blocked}
                          onClick={() => {
                            const detail = [
                              dateOf(row),
                              v[row.tab === "Accommodation" ? 0 : 1],
                              expense ? v[2] + " · $" + v[3] : "",
                            ]
                              .filter(Boolean)
                              .join(" · ");
                            if (
                              window.confirm(
                                "从 Google Sheets 删除这条" +
                                  title[row.tab] +
                                  "？\n" +
                                  detail +
                                  "\n小队所有成员都会看到此更改。",
                              )
                            )
                              t.save(row.tab, null, row, () => {});
                          }}
                        >
                          <Trash2 size={15} />
                          删除
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </>
      )}
    </>
  );
}
