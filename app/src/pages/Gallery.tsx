import { Aperture, Images } from "lucide-react";
import { CAR } from "../navigation";
import { type AppModel } from "../hooks/useCarZip";

export function Gallery(
  props: Pick<AppModel, "cover" | "changeCover" | "d" | "show" | "pick">,
) {
  const { cover, changeCover, d, show, pick } = props;

  return (
    <>
      <div className="coverPicker">
        <button
          className={!cover || !d.photos.length ? "picked" : ""}
          onClick={() => changeCover(false)}
        >
          <Aperture />
          Alpine
        </button>
        <button
          disabled={!d.photos.length}
          className={cover && d.photos.length ? "picked" : ""}
          onClick={() => changeCover(true)}
        >
          <Images />
          Моё фото
        </button>
      </div>
      <p>
        {d.photos.length
          ? "Выбери фото и нажми «На главную», чтобы сменить обложку."
          : "Добавь фото машины, чтобы поставить его на главную."}
      </p>
      <div className="cards mt-5">
        {(d.photos.length ? d.photos : [CAR]).map((src, i) => (
          <button
            key={i}
            onClick={() => {
              pick(i);
              show("Фото");
            }}
          >
            <img className="rounded-xl" src={src} />
          </button>
        ))}
      </div>
    </>
  );
}
