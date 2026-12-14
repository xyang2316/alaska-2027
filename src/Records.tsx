import { useState } from "react";
import {
  ArrowUpRight,
  Navigation,
  Plus,
  Pencil,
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
const categories = ["住宿", "交通", "活动"];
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
  return (
    <span className="person">
      {i >= 0 && <Avatar i={i} size={30} />}
      {name || "未指定"}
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
          aria-pressed={selected === n}
          onClick={() => choose(n)}
        >
          <Avatar i={i} />
          {n}
          {totals && <b>{usd(totals[i])}</b>}
        </button>
      ))}
    </div>
  );
}
export function Squad({ t }: { t: Travel }) {
  return (
    <div className="squad">
      {roles.map((role, i) => (
        <div key={role}>
          <Avatar i={i} size={54} />
          {t.data?.names[i]}
        </div>
      ))}
    </div>
  );
}
function Details({ row }: { row: Row }) {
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
      {address && (
        <a
          href={"https://maps.apple.com/?daddr=" + encodeURIComponent(address)}
        >
          <Navigation size={16} />
          {address}
        </a>
      )}
      {/^https?:\/\//i.test(url) && (
        <a href={url} target="_blank" rel="noreferrer">
          <ArrowUpRight size={17} />
          预订链接
        </a>
      )}
      {a.at(-1) && <p>{a.at(-1)}</p>}
    </>
  );
}
export function Stays({ date, t }: { date: string; t: Travel }) {
  return t.data?.rows
    .filter(
      (r) =>
        r.tab === "Accommodation" && r.values[2] <= date && r.values[3] >= date,
    )
    .map((r) => (
      <article className="panel entry" key={r.index}>
        <small>{date === r.values[3] ? "今日退房" : "住宿"}</small>
        <Details row={r} />
      </article>
    ));
}
type Draft = { tab: Tab; old?: Row };
function Editor({
  t,
  draft,
  close,
}: {
  t: Travel;
  draft: Draft;
  close: () => void;
}) {
  const { tab, old } = draft;
  const [kind, setKind] = useState(old ? category(old) : "活动");
  const [v, set] = useState(() =>
    headers[tab].map((key, i) => {
      let s =
        old?.values[i] ??
        (["Check-in", "Date"].includes(key)
          ? new Date().toLocaleDateString("sv-SE")
          : "");
      if (tab === "Bookings" && i === 1)
        s = s.replace(/^\[(交通|活动)\]\s*/, "");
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
        if (tab === "Accommodation" && values[3] <= values[2])
          return fail("退房日期应晚于入住日期");
        if (tab !== "Accommodation" && !values[2]) return fail("请选择成员");
        if (tab === "Expenses" && !cents(values[3]))
          return fail("请输入大于零的美元金额，最多两位小数");
        if (!values[tab === "Accommodation" ? 0 : 1]) return fail("请填写名称");
        if (tab === "Bookings") values[1] = "[" + kind + "] " + values[1];
        t.save(tab, values, old, close);
      }}
    >
      <div className="row">
        <b>
          {old ? "修改" : "新增"}
          {title[tab]}
        </b>
        <button type="button" disabled={t.busy} onClick={close}>
          取消
        </button>
      </div>
      <fieldset disabled={t.busy || t.blocked}>
        {tab === "Bookings" && (
          <div className="pills">
            {categories.slice(1).map((s) => (
              <button
                type="button"
                key={s}
                aria-pressed={s === kind}
                onClick={() => setKind(s)}
              >
                {s}
              </button>
            ))}
          </div>
        )}
        {headers[tab].map((key, i) => {
          const date = ["Date", "Check-in", "Check-out"].includes(key);
          const props = {
            value: v[i],
            onChange: (e: { target: { value: string } }) =>
              change(i, e.target.value),
          };
          if (key.endsWith(" by"))
            return (
              <div key={key}>
                {labels[tab][i]}
                <People
                  names={t.data!.names}
                  selected={v[i]}
                  choose={(s) => change(i, s)}
                />
                {v[i] && !t.data!.names.includes(v[i]) && (
                  <p>原记录为 {v[i]}</p>
                )}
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
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={t.busy || t.blocked}>
          {t.busy ? "正在保存…" : "保存到 Google Sheets"}
        </button>
      </fieldset>
    </form>
  );
}
export function Records({ t, expense }: { t: Travel; expense: boolean }) {
  const [filter, select] = useState("");
  const [draft, edit] = useState<Draft>();
  const data = t.data;
  if (!data)
    return (
      <div className="panel entry">
        <b>{expense ? "旅行消费 · USD" : "住宿、交通与活动"}</b>
        <p>
          {t.online ? "正在等待表格数据" : "登录后查看和编辑小队的私人记录。"}
        </p>
        <Squad t={t} />
      </div>
    );
  function open(d?: Draft) {
    edit(d);
    if (!t.blocked) t.clear();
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
        {(expense
          ? (["Expenses"] as const)
          : (["Accommodation", "Bookings"] as const)
        ).map((tab) => (
          <button
            key={tab}
            className="primary"
            disabled={t.busy || t.blocked}
            onClick={() => open({ tab })}
          >
            <Plus size={20} />
            新增{title[tab]}
          </button>
        ))}
      </div>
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
          {["", ...categories].map((s) => (
            <button
              key={s}
              onClick={() => select(s)}
              aria-pressed={filter === s}
            >
              {s || "全部"}
            </button>
          ))}
        </div>
      )}
      {!shown.length && <p>暂无{filter ? "符合条件的" : ""}记录</p>}
      {shown.map((row, i) => {
        const v = row.values;
        return (
          <div key={row.tab + row.index}>
            {(!i || dateOf(shown[i - 1]) !== dateOf(row)) && (
              <h3>{dateOf(row) || "日期待定"}</h3>
            )}
            <div className="panel entry">
              <div className="row">
                {expense ? (
                  <>
                    <b>{v[1]}</b>
                    <b>{cents(v[3]) === null ? v[3] : usd(cents(v[3])!)}</b>
                  </>
                ) : (
                  <small>{category(row)}</small>
                )}
                <button
                  disabled={row.locked || t.busy || t.blocked}
                  onClick={() => open({ tab: row.tab, old: row })}
                >
                  <Pencil size={15} />
                  {row.locked ? "公式行" : "修改"}
                </button>
              </div>
              {!expense && <Details row={row} />}
              {row.tab !== "Accommodation" && (
                <Person name={v[2]} names={data.names} />
              )}
              {expense && v[4] && <p>{v[4]}</p>}
            </div>
          </div>
        );
      })}
    </>
  );
}
