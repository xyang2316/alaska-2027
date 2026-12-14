import { useEffect, useRef, useState } from "react";
import { authorize, prepare, locate } from "./google";
import {
  client,
  Expired,
  Uncertain,
  type Data,
  type Row,
  type Tab,
} from "./private";
import { settings } from "./config";
export function useTravel() {
  const [enabled, setEnabled] = useState(false);
  const [data, setData] = useState<Data>();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [blocked, setBlocked] = useState(false);
  const api = useRef<ReturnType<typeof client> | null>(null);
  const generation = useRef(0),
    timer = useRef(0),
    lock = useRef(false);
  const [online, setOnline] = useState(false);
  function logout(note = "") {
    ++generation.current;
    window.clearTimeout(timer.current);
    api.current = null;
    setData(undefined);
    setOnline(false);
    setBusy(false);
    lock.current = false;
    setMessage(note);
    setBlocked(false);
  }
  useEffect(() => {
    settings()
      .then(async (yes) => {
        if (yes) {
          setEnabled(true);
          await prepare();
          setReady(true);
        }
      })
      .catch((e) => setMessage(e.message));
    const hide = () => logout();
    window.addEventListener("pagehide", hide);
    return () => window.removeEventListener("pagehide", hide);
  }, []);
  async function run(operation: (active: () => boolean) => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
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
  async function load(active: () => boolean) {
    const next = await api.current!.read();
    if (active()) {
      setData(next);
      setBlocked(false);
    }
  }
  function login() {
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
      timer.current = window.setTimeout(
        () => logout("授权已过期，请重新登录"),
        Math.max(1, token.expires_in - 30) * 1000,
      );
      const id = await locate(token.access_token);
      if (!active()) return;
      api.current = client(id, token.access_token);
      setOnline(true);
      await load(active);
    });
  }
  function save(
    tab: Tab,
    values: string[],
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
        if (active()) setMessage("已保存");
      } catch (e) {
        if (e instanceof Expired) throw e;
        throw new Uncertain("已保存，刷新失败，请手动刷新");
      }
    });
  }
  return {
    busy,
    data,
    online,
    blocked,
    message,
    login,
    save,
    logout: () => logout(),
    refresh: () => run(load),
    clear: () => setMessage(""),
  };
}
export type Travel = ReturnType<typeof useTravel>;
