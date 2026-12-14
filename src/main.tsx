import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  MountainSnow,
  House,
  CalendarDays,
  Ticket,
  ReceiptText,
  ListChecks,
  Users,
  ChevronRight,
  ArrowUpRight,
  MapPin,
  PlaneLanding,
  TrainFront,
  Snowflake,
  ArrowRight,
  Navigation,
} from "lucide-react";
import trip from "./trip.json";
import { Account, Records, Squad, Stays } from "./Records";
import { useTravel } from "./useTravel";
import "./style.css";

const tabs = ["总览", "行程", "预订", "账单", "清单"];
const icons = [House, CalendarDays, Ticket, ReceiptText, ListChecks];
const items = [
  "证件与驾照",
  "保暖内衣与羊毛袜",
  "防风外套与滑雪裤",
  "防滑雪靴",
  "帽子、围巾与手套",
  "雪镜与防晒霜",
  "充电器与移动电源",
  "常用药品",
];
const key = "alaska27:packed";
function load(): string[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return items.filter((x) => Array.isArray(data) && data.includes(x));
  } catch {
    return [];
  }
}
const today = new Date().toLocaleDateString("sv-SE", {
  timeZone: "America/Anchorage",
});
const left = Math.round(
  (Date.parse(trip[0].date) - Date.parse(today)) / 86400000,
);
const stages = [
  { start: 0, end: 0, label: "安克雷奇", Icon: PlaneLanding },
  { start: 1, end: 4, label: "吉尔德伍德", Icon: MountainSnow },
  { start: 5, end: 9, label: "费尔班克斯", Icon: TrainFront },
];
function App() {
  const t = useTravel();
  const [page, setPage] = useState(0);
  const [day, setDay] = useState(
    Math.max(
      0,
      trip.findIndex((d) => d.date === today),
    ),
  );
  const [packed, setPacked] = useState(load);
  const [failed, setFailed] = useState(false);
  function go(p: number, index = day) {
    setPage(p);
    setDay(index);
    window.scrollTo(0, 0);
  }
  function toggle(x: string) {
    const next = packed.includes(x)
      ? packed.filter((y) => y !== x)
      : [...packed, x];
    setPacked(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  const current = trip[day];
  const progress = <progress value={packed.length} max={items.length} />;
  return (
    <>
      <main>
        <div className="row top">
          <strong className="brand">
            <MountainSnow /> ALASKA 2027
          </strong>
          <Account t={t} />
        </div>
        {(t.message || t.busy) && (
          <div role="status" className="notice">
            {t.busy ? "正在连接 Google…" : t.message}
            {t.online && t.missing && !t.busy && (
              <button onClick={t.reselect}>重新授权原表</button>
            )}
          </div>
        )}
        {page === 0 ? (
          <>
            <header
              style={{
                backgroundImage:
                  "linear-gradient(70deg, #061835d9, transparent 85%), url(15313.jpg)",
              }}
            >
              <div className="row">
                <strong>
                  <MountainSnow size={29} /> WINTER TRIP
                </strong>
                <small>
                  <Snowflake size={15} />
                  {left > 0
                    ? "距出发 " + left + " 天"
                    : left <= -trip.length
                      ? "旅行已结束"
                      : "旅行中"}
                </small>
              </div>
              <h1>
                Alaska <em>2027</em>
              </h1>
              <div className="meta">
                <CalendarDays size={17} /> 2 月 18 日 – 27 日 <i /> 10 天 <i />
                <Users size={17} /> 4 人
              </div>
            </header>
            <div className="row crew">
              <h2>旅行小队</h2>
              <Squad t={t} />
            </div>
            <div className="row">
              <h2>旅行路线</h2>
              <button onClick={() => go(1, Math.min(9, Math.max(0, -left)))}>
                {left <= 0 && left > -10 ? "今日行程" : "查看行程"}{" "}
                <ArrowRight size={17} />
              </button>
            </div>
            <section>
              {stages.map(({ start, end, label, Icon }, i) => (
                <button
                  className="stage"
                  key={start}
                  onClick={() => go(1, start)}
                >
                  <div
                    className="photo"
                    style={{
                      backgroundImage:
                        "url(" + [14869, 15515, 15313][i] + ".jpg)",
                    }}
                  >
                    <span>
                      <Icon size={16} /> 02.{18 + start}
                      {end !== start ? " – " + (18 + end) : ""}
                    </span>
                  </div>
                  <div className="place">
                    <b>{label}</b>
                    <div>{trip[start].city}</div>
                    <div className="hint">
                      {
                        [
                          "抵达 · 租车 · 采购",
                          "温泉 · 滑雪 · 海岸",
                          "冬季火车 · 冰钓 · 极光",
                        ][i]
                      }
                    </div>
                    <ChevronRight size={19} />
                  </div>
                </button>
              ))}
            </section>
            <h2>出行准备</h2>
            <button className="panel ready" onClick={() => go(4)}>
              <ListChecks />
              <div>
                <div className="row">
                  行李清单{" "}
                  <span>
                    {packed.length} / {items.length}
                  </span>
                </div>
                {progress}
              </div>
              <ChevronRight size={19} />
            </button>
          </>
        ) : (
          <>
            <h2>{tabs[page]}</h2>
            {page === 1 ? (
              <>
                <div className="row prev">
                  <button disabled={!day} onClick={() => go(1, day - 1)}>
                    ‹ 上一天
                  </button>
                  <b>2027 年 2 月</b>
                  <button disabled={day === 9} onClick={() => go(1, day + 1)}>
                    下一天 ›
                  </button>
                </div>
                <div className="dates">
                  {trip.map((d, i) => (
                    <button
                      key={d.date}
                      aria-pressed={day === i}
                      aria-label={d.date}
                      onClick={() => go(1, i)}
                    >
                      周{"日一二三四五六"[new Date(d.date).getUTCDay()]}
                      <b>{d.date.slice(-2)}</b>
                    </button>
                  ))}
                </div>
                <article className="panel" key={day}>
                  <div
                    className="banner"
                    style={{
                      backgroundImage:
                        "linear-gradient(transparent,#061933da),url(" +
                        current.image +
                        ")",
                    }}
                  >
                    DAY {String(day + 1).padStart(2, "0")}　/　{current.city}
                    <h2>{current.title}</h2>
                  </div>
                  {current.activities.map((a) => (
                    <div className="activity" key={a.name}>
                      <time>{a.time}</time>
                      <div>
                        <b>{a.name}</b>
                        {a.address && (
                          <p>
                            <MapPin size={15} />
                            {a.address}
                          </p>
                        )}
                        <div className="links">
                          {a.address && (
                            <a
                              href={
                                "https://maps.apple.com/?daddr=" +
                                encodeURIComponent(a.address)
                              }
                            >
                              <Navigation size={15} />
                              导航
                            </a>
                          )}
                          {a.url && (
                            <a href={a.url}>
                              <ArrowUpRight size={16} />
                              官网
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </article>
                <Stays date={current.date} t={t} />
                <p>阿拉斯加当地时间 · 时段仅供规划，以实际预订为准。</p>
              </>
            ) : page === 4 ? (
              <>
                <p>
                  已准备 {packed.length} / {items.length} ·{" "}
                  {failed ? "无法保存，刷新后将丢失" : "仅保存在当前浏览器"}
                </p>
                {progress}
                <article className="panel">
                  {items.map((x) => (
                    <label key={x}>
                      <input
                        type="checkbox"
                        checked={packed.includes(x)}
                        onChange={() => toggle(x)}
                      />
                      {x}
                    </label>
                  ))}
                </article>
              </>
            ) : (
              <Records
                key={page + "-" + t.session}
                t={t}
                expense={page === 3}
              />
            )}
          </>
        )}
      </main>
      <nav>
        {icons.map((Icon, i) => (
          <button
            key={i}
            aria-current={page === i ? "page" : undefined}
            onClick={() => go(i)}
          >
            <Icon size={22} />
            {tabs[i]}
          </button>
        ))}
      </nav>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

// The production Pages entry has a public/ base. Vite preview uses dist/ directly.
if (
  "serviceWorker" in navigator &&
  new URL(document.baseURI).pathname === "/alaska-2027/public/"
) {
  navigator.serviceWorker.register("/alaska-2027/sw.js").catch(() => {
    console.warn("离线行程暂不可用");
  });
}
