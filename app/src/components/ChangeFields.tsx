import { type Change } from "../domain/types";

export function ChangeFields({
  coding,
  value,
}: {
  coding: boolean;
  value?: Change;
}) {
  return (
    <>
      <div className={coding ? "codingFields" : "orderFields"}>
        <label>
          {coding ? "Блок управления" : "Деталь или узел"}
          <input
            name="area"
            placeholder={coding ? "FEM_BODY" : "Передняя оптика"}
            defaultValue={value?.area}
          />
        </label>
        <label>
          {coding ? "Параметр" : "Артикул"}
          <input
            name="code"
            autoCapitalize="off"
            spellCheck={false}
            placeholder={coding ? "Название функции" : "Номер детали"}
            defaultValue={value?.code}
          />
        </label>
      </div>
      <div className="orderFields">
        <label>
          Было
          <input
            name="before"
            placeholder={coding ? "nicht_aktiv" : "Белые ДХО"}
            defaultValue={value?.before}
          />
        </label>
        <label>
          Стало
          <input
            name="after"
            placeholder={coding ? "aktiv" : "Жёлтые ДХО"}
            defaultValue={value?.after}
          />
        </label>
      </div>
      <label className="retired">
        <input name="retired" type="checkbox" defaultChecked={value?.retired} />
        {coding ? "Кодировка отменена" : "Доработка снята"}
      </label>
    </>
  );
}
