import { useState, useEffect, useRef } from "react";
import { ShoppingCart, Plus } from "lucide-react";
import type { Travel } from "./useTravel";
export function Shopping({ t }: { t: Travel }) {
  const [value, set] = useState("");
  const latest = useRef(t);
  latest.current = t;
  const connected = !!t.data;
  useEffect(() => {
    if (!connected) return;
    function refresh() {
      const now = latest.current;
      if (!document.hidden && !now.busy && !now.blocked && !now.message)
        void now.pollShopping();
    }
    refresh();
    const timer = setInterval(refresh, 20000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [connected]);
  const list = t.shopping;
  const disabled = t.busy || t.blocked;
  const left = list?.filter((i) => !i.bought).length;
  return (
    <article className="panel groceries">
      <div className="row">
        <strong>
          <ShoppingCart size={19} />
          共享采购
        </strong>
        {list && (
          <small>
            待买 {left} / {list.length}
          </small>
        )}
      </div>
      {!connected ? (
        <p>登录 Google 后，和小队一起添加、勾选商品。</p>
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (value.trim() && !disabled)
                void t.syncShopping(value.trim(), () => set(""));
            }}
          >
            <input
              aria-label="采购商品"
              placeholder="要买什么？例如牛奶 2 盒"
              maxLength={120}
              value={value}
              readOnly={t.busy}
              onChange={(e) => set(e.target.value)}
            />
            <button className="primary" disabled={disabled || !value.trim()}>
              <Plus size={16} />
              添加
            </button>
          </form>
          {list?.length === 0 && <p>还没有商品，添加第一件吧。</p>}
          {list?.map((g) => (
            <label key={g.index}>
              <input
                type="checkbox"
                checked={g.bought}
                disabled={disabled || g.locked}
                onChange={() => void t.syncShopping(g)}
              />
              <span>{g.item}</span>
            </label>
          ))}
          <small>
            {!list && !t.message ? "同步中…" : "四人共享 · 本页每 20 秒同步"}
          </small>
        </>
      )}
    </article>
  );
}
