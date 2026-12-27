import { Settings, Plus } from "lucide-react";
import { tabs, icons, navLabels } from "../navigation";
import { Logo } from "./Brand";
import { type AppModel } from "../hooks/useCarZip";

export function Header(
  props: Pick<AppModel, "page" | "show" | "record" | "nav">,
) {
  const { page, show, record, nav } = props;

  return (
    <header className={page ? "innerHeader" : "homeHeader"}>
      <div className="wrap flex items-center justify-between">
        <button className="brand" onClick={() => nav(0)}>
          <Logo />
        </button>
        <nav>
          {tabs.map((t, i) => {
            const Icon = icons[i];
            return (
              <button
                key={t}
                className={page === i ? "on" : ""}
                aria-current={page === i ? "page" : undefined}
                onClick={() => nav(i)}
              >
                <Icon />
                {navLabels[i]}
              </button>
            );
          })}
        </nav>
        <div className="flex gap-3 items-center">
          <button
            aria-label="Настройки"
            className="circle"
            onClick={() => show("Настройки")}
          >
            <Settings />
          </button>
          {page !== 6 && (
            <button
              className="yellow"
              onClick={() => {
                if (page === 5) record(undefined, "Тюнинг");
                else {
                  record();
                  show("Новая запись");
                }
              }}
            >
              <Plus />
              Добавить
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
