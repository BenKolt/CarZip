import { useState, useEffect, useRef } from "react";
import { type Data } from "../domain/types";
import { start, key } from "../domain/garage";
import { db, readGarage, writeGarage } from "../services/supabase";

export function useGarage(
  show: (s: string) => void,
  notify: (n: number) => void,
) {
  const [loading, init] = useState(Boolean(db));
  const [d, set] = useState<Data>(() =>
    db ? start : JSON.parse(localStorage.getItem(key) || "null") || start,
  );
  const [user, login] = useState(""),
    [err, error] = useState(""),
    [busy, wait] = useState(false),
    rev = useRef(0);
  async function load(id: string) {
    const r = await readGarage(id);
    if (r.error) {
      error(r.error.message);
      init(false);
      return;
    }
    rev.current = r.data?.revision || 0;
    set(r.data?.payload || start);
    login(id);
    init(false);
  }
  useEffect(() => {
    db?.auth
      .getSession()
      .then(({ data }) => {
        if (data.session) load(data.session.user.id);
        else init(false);
      })
      .catch(() => init(false));
  }, []);
  async function save(next: Data) {
    if (busy) return;
    wait(true);
    try {
      if (db) {
        await writeGarage(user, next, rev.current);
        rev.current++;
      } else localStorage.setItem(key, JSON.stringify(next));
      set(next);
      show("");
      notify(Date.now());
      return true;
    } catch (e) {
      alert(
        db
          ? String(e)
          : "Не удалось сохранить. Проверь доступ к хранилищу и свободное место в браузере.",
      );
    } finally {
      wait(false);
    }
  }
  return { d, loading, user, err, error, busy, load, save };
}
