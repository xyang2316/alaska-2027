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
  LockKeyhole,
  PlaneLanding,
  TrainFront,
  Snowflake,
  ArrowRight,
  Navigation,
} from "lucide-react";
import trip from "./trip.json";
import { privateSource } from "./private";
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
            <div className="row">
              <h2>旅行路线</h2>
              <button onClick={() => go(1)}>
                全部行程 <ArrowRight size={17} />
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
            <strong className="brand">
              <MountainSnow /> ALASKA 2027
            </strong>
            <h2>{tabs[page]}</h2>
            {page === 1 ? (
              <>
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
              <article className="panel empty">
                <LockKeyhole size={34} />
                <h3>{!privateSource ? "Google Sheets 未连接" : "等待授权"}</h3>
                <p>
                  {page === 2
                    ? "私人住宿、航班和预订详情暂不可用。"
                    : "连接后可查看账单明细。"}
                </p>
                {page === 3 && (
                  <div className="row">日期　项目　付款人　金额　备注</div>
                )}
              </article>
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
