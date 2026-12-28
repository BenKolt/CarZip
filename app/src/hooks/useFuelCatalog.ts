import { useEffect, useState } from "react";
import { isCatalog, type Catalog } from "../domain/fuel";
import { db } from "../services/supabase";

const key = "carzip:rosneft:23:v1";

function cached() {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) || "null");
    if (isCatalog(saved)) return saved;
  } catch {
    /* Storage may be disabled. */
  }
}

export function useFuelCatalog(signedIn: boolean) {
  const [catalog, set] = useState<Catalog | undefined>(cached);
  const [status, report] = useState<"loading" | "ready" | "offline">("loading");
  const [retry, request] = useState(0);
  useEffect(() => {
    if (!signedIn || !db) return;
    const client = db;
    let active = true,
      last = 0,
      pending = false;
    let controller: AbortController | undefined;
    async function load() {
      if (pending || !active) return;
      pending = true;
      last = Date.now();
      report("loading");
      controller = new AbortController();
      const timer = setTimeout(() => controller?.abort(), 15000);
      try {
        const { data, error } = await client
          .from("fuel_catalog")
          .select("source_date,checked_at,stations")
          .eq("region", 23)
          .abortSignal(controller.signal)
          .maybeSingle();
        if (!active) return;
        if (error || !isCatalog(data)) throw Error("No valid catalog");
        try {
          localStorage.setItem(key, JSON.stringify(data));
        } catch {
          /* Quota is not required for live prices. */
        }
        set(data);
        report("ready");
      } catch {
        if (active) report("offline");
      } finally {
        clearTimeout(timer);
        pending = false;
      }
    }
    function resume() {
      if (!document.hidden && Date.now() - last >= 5 * 60000) load();
    }
    load();
    // Only the small shared snapshot is read here. The server polls Rosneft.
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, 3600000);
    window.addEventListener("online", load);
    window.addEventListener("pageshow", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      active = false;
      controller?.abort();
      clearInterval(timer);
      window.removeEventListener("online", load);
      window.removeEventListener("pageshow", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [signedIn, retry]);
  return { catalog, status, reload: () => request((v) => v + 1) };
}
export type Feed = ReturnType<typeof useFuelCatalog>;
