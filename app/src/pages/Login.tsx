import { useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { db } from "../services/supabase";
import { Logo } from "../components/Brand";
import { Studio } from "../components/Studio";
import { type AppModel } from "../hooks/useCarZip";

export function Login(props: Pick<AppModel, "err" | "error" | "load">) {
  const { err, error, load } = props;
  const [reveal, see] = useState(false),
    [waiting, signing] = useState(false);
  return (
    <main className="garageLogin">
      <section className="loginArt">
        <Logo />
        <Studio />
      </section>
      <form
        className="box login"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          if (waiting) return;
          signing(true);
          error("");
          try {
            const r = await db!.auth.signInWithPassword({
              email: String(f.get("email")),
              password: String(f.get("pass")),
            });
            if (r.error)
              error(
                r.error.status === 400
                  ? "Проверь почту и пароль"
                  : r.error.message,
              );
            else await load(r.data.user.id);
          } catch {
            error("Не удалось подключиться. Попробуй ещё раз.");
          } finally {
            signing(false);
          }
        }}
      >
        <h2>Вход в гараж</h2>
        <label>
          Электронная почта
          <input
            required
            autoComplete="username"
            name="email"
            placeholder="name@example.com"
            type="email"
          />
        </label>
        <label>
          Пароль
          <div className="pass">
            <input
              required
              autoComplete="current-password"
              name="pass"
              type={reveal ? "text" : "password"}
              placeholder="••••••••"
            />
            <button
              type="button"
              className="reveal"
              aria-label="Показать или скрыть пароль"
              onClick={() => see(!reveal)}
            >
              {reveal ? <EyeOff /> : <Eye />}
            </button>
          </div>
        </label>
        {err && <p role="alert">{err}</p>}
        <button disabled={waiting} className="yellow">
          {waiting ? "Входим…" : "Войти"}
          <ArrowRight size={18} />
        </button>
      </form>
    </main>
  );
}
