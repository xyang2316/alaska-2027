import { useEffect, useState } from "react";
import { MapPin, Copy, Check, Navigation } from "lucide-react";

export function Address({
  value,
  editing = false,
}: {
  value: string;
  editing?: boolean;
}) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(
      () => setState("idle"),
      state === "copied" ? 2200 : 6000,
    );
    return () => window.clearTimeout(timer);
  }, [state]);
  const address = value.trim();
  if (!address) return null;
  const dest = encodeURIComponent(address);
  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setState("copied");
    } catch {
      setState("manual");
    }
  }
  return (
    <div className="address">
      <div className="addressLine">
        {!editing && (
          <p>
            <MapPin size={15} />
            <span>{address}</span>
          </p>
        )}
        <button type="button" onClick={copy} aria-live="polite">
          {state === "copied" ? (
            <>
              <Check size={15} />
              已复制
            </>
          ) : (
            <>
              <Copy size={15} />
              复制
            </>
          )}
        </button>
      </div>
      {state === "manual" && (
        <p role="status">无法自动复制，请长按地址复制。</p>
      )}
      <div className="links directions">
        <a
          href={"https://www.google.com/maps/dir/?api=1&destination=" + dest}
          target="_blank"
          rel="noreferrer"
        >
          <Navigation size={14} />
          Google 地图
        </a>
        <a
          href={"https://maps.apple.com/?daddr=" + dest}
          target="_blank"
          rel="noreferrer"
        >
          <Navigation size={14} />
          Apple 地图
        </a>
      </div>
    </div>
  );
}
