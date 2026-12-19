import { useState, useRef, useEffect } from "react";
import { RefreshCw } from "lucide-react";
import type { Travel } from "./useTravel";

const base = "/alaska-2027/";
async function release() {
  const response = await fetch(base + "?check=" + Date.now(), {
    cache: "no-store",
    redirect: "error",
  });
  if (!response.ok) throw Error();
  const html = await response.text();
  function asset(ext: string) {
    const path = html.match(
      new RegExp('"(\\/alaska-2027\\/assets\\/index-[\\w-]+\\.' + ext + ')"'),
    )?.[1];
    if (!path) throw Error();
    return new URL(path, location.origin).href;
  }
  return { js: asset("js"), css: asset("css") };
}

export function Updates({ t, dispose }: { t: Travel; dispose: () => void }) {
  const [message, set] = useState("");
  const [available, offer] = useState(false);
  const [busy, wait] = useState(false);
  const current = useRef<Travel | null>(t);
  current.current = t;
  useEffect(
    () => () => {
      current.current = null;
    },
    [],
  );
  async function check() {
    wait(true);
    set(available ? "正在加载新版…" : "正在检查…");
    let style: HTMLLinkElement | undefined;
    try {
      const { js, css } = await release();
      const old = document.querySelector<HTMLLinkElement>(
        'link[rel="stylesheet"]',
      );
      if (js === import.meta.url && css === old?.href) {
        offer(false);
        set("已是最新版本");
        return;
      }
      if (!available) {
        offer(true);
        set("发现新版");
        return;
      }
      const next = await import(/* @vite-ignore */ js);
      if (typeof next.mountV1 !== "function") throw Error();
      if (css !== old?.href) {
        const link = document.createElement("link");
        style = link;
        link.rel = "stylesheet";
        link.media = "not all";
        link.href = css;
        await new Promise<void>((resolve, reject) => {
          link.onload = () => resolve();
          link.onerror = reject;
          document.head.append(link);
        });
      }
      const live = current.current;
      if (!live || live.busy || live.drafts.length || live.blocked) {
        set("请先完成同步或保存草稿");
        return;
      }
      const session = live.handoff();
      if (style) {
        style.media = "all";
        old?.remove();
        style = undefined;
      }
      dispose();
      next.mountV1(session);
      window.scrollTo(0, 0);
    } catch {
      set("暂时无法更新，请联网后重试");
      offer(false);
    } finally {
      style?.remove();
      wait(false);
    }
  }
  return (
    <footer className="updates">
      <span role="status">{message}</span>
      <button
        disabled={
          busy || (available && (t.busy || t.blocked || !!t.drafts.length))
        }
        onClick={check}
      >
        <RefreshCw size={15} />
        {available ? "立即更新" : "检查更新"}
      </button>
      {available && !!t.drafts.length && <small>请先保存草稿</small>}
    </footer>
  );
}
