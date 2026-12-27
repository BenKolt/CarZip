import { Check, Images } from "lucide-react";
import { type AppModel } from "../hooks/useCarZip";

export function Gallery(
  props: Pick<AppModel, "cover" | "d" | "show" | "pick">,
) {
  const { cover, d, show, pick } = props;

  if (!d.photos.length)
    return (
      <p className="empty">
        <Images /> Здесь появятся твои снимки
      </p>
    );

  return (
    <>
      <p>Открой снимок, чтобы сменить обложку главной страницы.</p>
      <div className="cards mt-5">
        {d.photos.map((src, i) => (
          <button
            className="galleryShot"
            key={i}
            onClick={() => {
              pick(i);
              show("Фото");
            }}
          >
            <img src={src} alt={"Снимок " + (i + 1)} loading="lazy" />
            {cover && i === 0 && (
              <span className="coverBadge">
                <Check size={15} />
                На главной
              </span>
            )}
          </button>
        ))}
      </div>
    </>
  );
}
