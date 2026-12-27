import { createClient } from "@supabase/supabase-js";
import { type Data } from "../domain/types";

// Public browser configuration. Keep the project URL stable for existing Auth sessions.
const URL_DB = "https://mdjqvgyutdcvveonedrx.supabase.co",
  PUBLIC_KEY = "sb_publishable_LkV_EueD0t8F8abSC93Mzw_6UKndJj6";
export const db =
  URL_DB && PUBLIC_KEY ? createClient(URL_DB, PUBLIC_KEY) : null;
export function readGarage(id: string) {
  return db!.from("garage").select("*").eq("id", id).maybeSingle();
}
// The server must still have the revision that the editor originally read.
export async function writeGarage(user: string, next: Data, v: number) {
  const t = db!.from("garage");
  const res = await (
    v
      ? t
          .update({ payload: next, revision: v + 1 })
          .eq("id", user)
          .eq("revision", v)
      : t.insert({ id: user, payload: next, revision: 1 })
  )
    .select("revision")
    .single();
  if (res.error)
    throw Error(
      "Не удалось сохранить. Обнови страницу и проверь соединение и изменения с другого устройства.",
    );
}
