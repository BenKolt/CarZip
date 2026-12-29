import { RefreshCw } from "lucide-react";
import { useState, useEffect } from "react";

export function Updates({ manual = false }: { manual?: boolean }) {
  const [ready, setReady] = useState(false);
  const version = document
    .querySelector("meta[name=carzip-build]")
    ?.getAttribute("content");
  function refresh() {
    if (
      document.querySelector("article form") &&
      !confirm("Несохранённые изменения пропадут. Обновить страницу?")
    )
      return;
    const url = new URL(location.href);
    url.searchParams.set("v", String(Date.now()));
    location.replace(url.href);
  }
  useEffect(() => {
    if (manual || !version || !location.protocol.startsWith("http")) return;
    let last = 0,
      active = true;
    async function check() {
      if (document.hidden || Date.now() - last < 30000 || !navigator.onLine)
        return;
      last = Date.now();
      try {
        const r = await fetch("./index.html?check=" + last, {
          cache: "no-store",
          headers: { Range: "bytes=0-511" },
        });
        if (!r.ok || !r.body) return;
        const reader = r.body.getReader();
        let text = "";
        try {
          while (text.length < 490) {
            const { done, value } = await reader.read();
            if (done) break;
            text += new TextDecoder().decode(value);
          }
        } finally {
          await reader.cancel();
        }
        const remote = text.match(/name="carzip-build" content="(\d+)"/)?.[1];
        if (active && remote && Number(remote) > Number(version))
          setReady(true);
      } catch {}
    }
    check();
    const timer = setInterval(check, 300000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    window.addEventListener("online", check);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
      window.removeEventListener("online", check);
    };
  }, [manual, version]);
  if (manual)
    return (
      <button className="upload" onClick={refresh}>
        <RefreshCw size={16} /> Обновить CarZip
      </button>
    );
  return ready ? (
    <button
      className="yellow"
      style={{
        position: "fixed",
        top: "calc(env(safe-area-inset-top) + 10px)",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 80,
        width: "max-content",
      }}
      onClick={refresh}
    >
      Доступна новая версия · Обновить
    </button>
  ) : null;
}
