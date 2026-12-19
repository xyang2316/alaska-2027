import { useEffect, useRef, useState } from "react";
import { authorize, prepare, locate, pick } from "./google";
import {
  client,
  Expired,
  Missing,
  Uncertain,
  type Data,
  type Grocery,
  type Row,
  type Tab,
} from "./private";
import { settings } from "./config";
export type Handoff = {
  token: string;
  id: string;
  key?: string;
  until: number;
};
export function useTravel(take: () => Handoff | undefined) {
  const auth = useRef<Handoff | undefined>(undefined);
  function attach(session: Handoff) {
    auth.current = session;
    access.current = session.token;
    api.current = client(session.id, session.token, session.key);
    setOnline(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => logout("授权已过期，请重新登录"),
      session.until - Date.now(),
    );
  }
  const shoppingRevision = useRef(0);
  const [shopping, setShopping] = useState<Grocery[]>();
  const [enabled, setEnabled] = useState(false);
  const [data, setData] = useState<Data>();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState("");
  useEffect(() => {
    if (!success) return;
    const timeout = window.setTimeout(() => setSuccess(""), 2000);
    return () => window.clearTimeout(timeout);
  }, [success]);
  const [message, setMessage] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [drafts, setDrafts] = useState<Row[]>([]);
  const [session, reset] = useState(0);
  const [missing, setMissing] = useState(false);
  const access = useRef("");
  const api = useRef<ReturnType<typeof client> | null>(null);
  const generation = useRef(0),
    timer = useRef(0),
    lock = useRef(false);
  const [online, setOnline] = useState(false);
  function logout(note = "") {
    ++generation.current;
    window.clearTimeout(timer.current);
    auth.current = undefined;
    api.current = null;
    access.current = "";
    setMissing(false);
    setDrafts([]);
    reset((n) => n + 1);
    setData(undefined);
    setShopping(undefined);
    shoppingRevision.current = 0;
    setOnline(false);
    setBusy(false);
    lock.current = false;
    setSuccess("");
    setMessage(note);
    setBlocked(false);
  }
  useEffect(() => {
    const prior = take();
    if (prior && prior.until > Date.now()) {
      attach(prior);
      void run((active) => load(active, true));
    }
    let loaded = false;
    const offline = "离线模式 · 可查看行程，联网后再同步";
    const init = () =>
      settings()
        .then(async (yes) => {
          if (yes) {
            setEnabled(true);
            await prepare();
            loaded = true;
            setMessage((old) => (old === offline ? "" : old));
            setReady(true);
          }
        })
        .catch((e) =>
          setMessage(navigator.onLine ? "登录加载失败，请联网后重试" : offline),
        );
    const retry = () => {
      if (!loaded) void init();
    };
    retry();
    window.addEventListener("online", retry);
    const hide = () => logout();
    window.addEventListener("pagehide", hide);
    return () => {
      logout();
      window.removeEventListener("online", retry);
      window.removeEventListener("pagehide", hide);
    };
  }, []);
  async function run(operation: (active: () => boolean) => Promise<void>) {
    if (lock.current) return;
    if (shoppingRevision.current) shoppingRevision.current++;
    lock.current = true;
    setBusy(true);
    setSuccess("");
    setMessage("");
    const version = generation.current;
    const active = () => version === generation.current;
    try {
      await operation(active);
    } catch (e) {
      if (active()) {
        if (e instanceof Expired) logout(e.message);
        else {
          if (e instanceof Uncertain) setBlocked(true);
          if (e instanceof Missing) setMissing(true);
          setMessage(e instanceof Error ? e.message : "连接失败，请重试");
        }
      }
    } finally {
      if (active()) {
        setBusy(false);
        lock.current = false;
      }
    }
  }
  async function load(active: () => boolean, initial = false) {
    const next = initial
      ? await api.current!.connect(active)
      : await api.current!.read();
    if (active() && next) {
      setMissing(false);
      setData(next);
      setBlocked(false);
    }
  }
  function login() {
    if (!navigator.onLine) {
      setMessage("离线模式 · 可查看行程，联网后再同步");
      return;
    }
    if (!enabled) {
      setMessage("Google 登录尚未配置，公开行程可照常查看。");
      return;
    }
    if (!ready) {
      setMessage("Google 服务尚未就绪，请稍后重试或重新加载页面");
      return;
    }
    return run(async (active) => {
      const token = await authorize();
      if (!active()) return;
      const until = Date.now() + Math.max(1, token.expires_in - 30) * 1000;
      const { id, key } = await locate(token.access_token);
      if (!active()) return;
      if (until <= Date.now()) return logout("授权已过期，请重新登录");
      attach({ id, key, token: token.access_token, until });
      await load(active, true);
    });
  }
  function save(
    tab: Tab,
    values: string[] | null,
    old: Row | undefined,
    close: () => void,
  ) {
    if (!data || blocked || !api.current) return;
    return run(async (active) => {
      try {
        await api.current!.save(data, tab, values, old, active);
      } catch (e) {
        if (active() && e instanceof Uncertain) close();
        throw e;
      }
      if (!active()) return;
      close();
      try {
        await load(active);
        if (active()) setSuccess(values === null ? "已从表格删除" : "已保存");
      } catch (e) {
        if (e instanceof Expired) throw e;
        throw new Uncertain("写入成功，刷新失败，请手动刷新");
      }
    });
  }
  return {
    shopping,
    async pollShopping() {
      if (!api.current || lock.current || !data || blocked) return;
      const revision = ++shoppingRevision.current;
      const session = generation.current;
      const active = () =>
        session === generation.current && revision === shoppingRevision.current;
      try {
        const list = await api.current.shopping(undefined, active);
        if (active()) setShopping(list);
      } catch (e) {
        if (!active()) return;
        if (e instanceof Expired) logout(e.message);
        else setMessage("采购同步失败，请点刷新重试");
      }
    },
    syncShopping: (change?: string | Grocery, done?: () => void) =>
      run(async (active) => {
        if (!api.current || !data || blocked) return;
        const list = await api.current.shopping(change, active);
        if (active()) {
          setShopping(list);
          done?.();
        }
      }),
    handoff: () => auth.current,
    busy,
    data,
    online,
    session,
    drafts,
    setDrafts,
    missing,
    reselect: () =>
      run(async (active) => {
        const { id, key } = await pick(access.current);
        if (!active()) return;
        if (auth.current) attach({ ...auth.current, id, key });
        await load(active, true);
      }),
    blocked,
    message: message || success,
    dismissSuccess: () => setSuccess(""),
    login,
    save,
    logout: () => logout(),
    refresh: () =>
      run(async (active) => {
        await load(active);
        if (active() && shoppingRevision.current && api.current) {
          const list = await api.current.shopping(undefined, active);
          if (active()) setShopping(list);
        }
      }),
    clear: () => {
      setMessage("");
      setSuccess("");
    },
  };
}
export type Travel = ReturnType<typeof useTravel>;
