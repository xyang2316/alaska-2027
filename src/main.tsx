import { Shopping } from "./Shopping";
import { Address } from "./Address";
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
  PlaneLanding,
  PlaneTakeoff,
  Moon,
  Footprints,
  TrainFront,
  ArrowRight,
} from "lucide-react";
import itinerary from "./trip.json";
import { Account, Records, Squad } from "./Records";
import { Updates } from "./Updates";
import { useTravel, type Handoff } from "./useTravel";
import "./style.css";

type Activity = {
  checkIn?: boolean;
  time: string;
  name: string;
  nameEn: string;
  note?: string;
  choice?: string;
  flight?: string;
  address?: string;
  url?: string;
};
const trip: {
  date: string;
  city: string;
  title: string;
  titleEn: string;
  image: string;
  night?: string;
  tip?: string;
  activities: Activity[];
}[] = itinerary;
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
  {
    start: 0,
    end: 0,
    label: "安克雷奇",
    Icon: PlaneLanding,
    photo: 14869,
    hint: "抵达 · 取车 · 采购",
  },
  {
    start: 1,
    end: 2,
    label: "吉尔德伍德",
    Icon: MountainSnow,
    photo: 15515,
    hint: "森林水疗 · 全天滑雪",
  },
  {
    start: 3,
    end: 4,
    label: "返回安克雷奇",
    Icon: Footprints,
    photo: 15196,
    hint: "雪山 · 海岸步道 · 还车",
  },
  {
    start: 5,
    end: 9,
    label: "费尔班克斯",
    Icon: TrainFront,
    photo: 15313,
    hint: "冬季列车 · 雪橇 · 追光",
  },
];
function App({ take }: { take: () => Handoff | undefined }) {
  const t = useTravel(take);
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
    t.dismissSuccess();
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
  const arrivals =
    t.data?.rows.filter(
      (r) => r.tab === "Accommodation" && r.values[2] === current.date,
    ) ?? [];
  const lodging = arrivals.map(({ index, values }) => (
    <div className="checkIn" key={index}>
      <Moon size={15} aria-hidden="true" /> {values[0]}
      {values[1] && <Address value={values[1]} />}
    </div>
  ));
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
                <small className="aurora" lang="en">
                  <svg
                    width="23"
                    height="19"
                    viewBox="0 0 26 22"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="curtain" x1="0" y1="0" x2="0" y2="1">
                        <stop stopColor="#bbacff" stopOpacity=".1" />
                        <stop
                          offset=".6"
                          stopColor="#79ddfa"
                          stopOpacity=".65"
                        />
                        <stop offset="1" stopColor="#76ffc6" />
                      </linearGradient>
                    </defs>
                    <path
                      fill="url(#curtain)"
                      d="M1 6Q8 0 14 4T25 1L25 10Q20 18 13 14T1 19Z"
                    />
                    <path
                      stroke="#a3ffdc"
                      strokeWidth="1.5"
                      fill="none"
                      strokeLinecap="round"
                      d="M1 19Q6 10 13 14T25 10"
                    />
                    <path fill="#fff" d="M7 2L8 5L11 6L8 7L7 10L6 7L3 6L6 5Z" />
                  </svg>
                  {left > 1
                    ? "Alaska in " + left + " days"
                    : left === 1
                      ? "Alaska tomorrow"
                      : left <= -trip.length
                        ? "Trip complete"
                        : "In Alaska"}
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
              <Squad />
            </div>
            <div className="row">
              <h2>旅行路线</h2>
              <button onClick={() => go(1, Math.min(9, Math.max(0, -left)))}>
                {left <= 0 && left > -10 ? "今日行程" : "查看行程"}{" "}
                <ArrowRight size={17} />
              </button>
            </div>
            <section>
              {stages.map(({ start, end, label, Icon, photo, hint }) => (
                <button
                  className="stage"
                  key={start}
                  onClick={() => go(1, start)}
                >
                  <div
                    className="photo"
                    style={{
                      backgroundImage: "url(" + photo + ".jpg)",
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
                    <div className="hint">{hint}</div>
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
                    <div className="dayEnglish" lang="en">
                      {current.titleEn}
                    </div>
                  </div>
                  {current.activities.map((a) => (
                    <div className="activity" key={a.name}>
                      <time>{a.time}</time>
                      <div>
                        {a.choice && (
                          <span className="optionTag">{a.choice}</span>
                        )}
                        {a.flight && (
                          <span className="optionTag confirmed">
                            {a.flight === "arrival" ? (
                              <PlaneLanding size={16} />
                            ) : (
                              <PlaneTakeoff size={16} />
                            )}
                            已确认 · 四人行程
                          </span>
                        )}
                        <b>{a.name}</b>
                        <div lang="en" className="english">
                          {a.nameEn}
                        </div>
                        {a.checkIn && lodging}
                        {a.note && <p className="activityNote">{a.note}</p>}
                        {a.address && <Address value={a.address} />}
                        <div className="links">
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
                  {arrivals.length > 0 &&
                    !current.activities.some((a) => a.checkIn) && (
                      <div className="activity">
                        <time>当天</time>
                        <div>
                          <b>办理入住</b>
                          <div className="english" lang="en">
                            Check in
                          </div>
                          {lodging}
                        </div>
                      </div>
                    )}
                </article>
                {current.tip && <aside className="dayTip">{current.tip}</aside>}
                <p>阿拉斯加当地时间 · 交通和活动以实际票务及天气为准。</p>
              </>
            ) : page === 4 ? (
              <>
                <Shopping key={t.session} t={t} />
                <h3>个人打包</h3>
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
        {page === 0 && <Updates t={t} dispose={() => root.unmount()} />}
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
let root: ReturnType<typeof createRoot>;
export function mountV1(session?: Handoff) {
  root = createRoot(document.getElementById("root")!);
  const take = () => {
    const value = session;
    session = undefined;
    return value;
  };
  root.render(<App take={take} />);
}
if (!document.getElementById("root")!.hasChildNodes()) mountV1();

// The production Pages entry has a public/ base. Vite preview uses dist/ directly.
if (
  "serviceWorker" in navigator &&
  new URL(document.baseURI).pathname === "/alaska-2027/public/"
) {
  navigator.serviceWorker.register("/alaska-2027/sw.js").catch(() => {
    console.warn("离线行程暂不可用");
  });
}
