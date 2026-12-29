import { useRef, useState } from "react";
import {
  Settings,
  Plus,
  LayoutGrid,
  X,
  ChevronRight,
  Fuel,
  ClipboardList,
  Pencil,
  Wrench,
  Heart,
} from "lucide-react";
import { tabs, icons } from "../navigation";
import { Logo } from "./Brand";
import type { AppModel } from "../hooks/useCarZip";

export function Header({
  page,
  show,
  record,
  nav,
}: Pick<AppModel, "page" | "show" | "record" | "nav">) {
  const menu = useRef<HTMLDialogElement>(null);
  const [add, setAdd] = useState(false);
  function open(adding: boolean) {
    setAdd(adding);
    menu.current?.showModal();
  }
  function close() {
    menu.current?.close();
  }
  function newEntry() {
    record();
    show("Новая запись");
  }
  const list = add
    ? [
        { Icon: Fuel, label: "Заправка", run: () => record() },
        {
          Icon: ClipboardList,
          label: "Заказ-наряд",
          run: () => record(undefined, "Ремонт"),
        },
        { Icon: Plus, label: "Новая запись", run: newEntry },
        {
          Icon: icons[5],
          label: "Доработка",
          run: () => record(undefined, "Тюнинг"),
        },
        { Icon: Pencil, label: "Изменить пробег", run: () => show("Пробег") },
      ]
    : [
        ...[3, 4, 5, 6].map((i) => ({
          Icon: icons[i],
          label: tabs[i],
          run: () => nav(i),
        })),
        { Icon: Wrench, label: "Карта ТО", run: () => show("Карта ТО") },
        { Icon: Heart, label: "Желания", run: () => show("Желания") },
      ];
  function tab(i: number, label: string) {
    const Icon = icons[i];
    return (
      <button
        aria-current={page === i ? "page" : undefined}
        onClick={() => nav(i)}
      >
        <Icon />
        {label}
      </button>
    );
  }
  return (
    <>
      <header className={page ? "innerHeader" : "homeHeader"}>
        <div className="wrap flex items-center justify-between">
          <button
            className="brand"
            aria-label="CarZip, на главную"
            onClick={() => nav(0)}
          >
            <Logo />
          </button>
          <div className="flex items-center gap-2">
            <button
              aria-label="Настройки"
              className="orb circle"
              onClick={() => show("Настройки")}
            >
              <Settings />
            </button>
            {page > 0 && page !== 6 && (
              <button
                className="yellow"
                onClick={() =>
                  page === 5 ? record(undefined, "Тюнинг") : newEntry()
                }
              >
                <Plus />
                Добавить
              </button>
            )}
          </div>
        </div>
      </header>
      <nav className="dock" aria-label="Навигация">
        <span
          aria-hidden="true"
          className="dockLens"
          style={{
            transform:
              "translateX(" + [0, 100, 300, 400][Math.min(3, page)] + "%)",
          }}
        />
        {tab(0, "Обзор")}
        {tab(1, "Журнал")}
        <button
          className="quickAdd"
          onClick={() => open(true)}
          aria-label="Быстрое добавление"
        >
          <Plus />
        </button>
        {tab(2, "Финансы")}
        <button
          className={page >= 3 ? "current" : ""}
          onClick={() => open(false)}
        >
          <LayoutGrid />
          Ещё
        </button>
      </nav>
      <dialog
        className="quickMenu"
        data-add={add}
        aria-labelledby="menuTitle"
        ref={menu}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="menuBody">
          <div className="flex justify-between items-center">
            <h2 id="menuTitle">{add ? "Добавить" : "Ещё"}</h2>
            <button className="orb" aria-label="Закрыть" onClick={close}>
              <X />
            </button>
          </div>
          {list.map(({ Icon, label, run }) => (
            <button
              className="menuItem"
              key={label}
              onClick={() => {
                close();
                run();
              }}
            >
              <Icon />
              {label}
              <ChevronRight />
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}
