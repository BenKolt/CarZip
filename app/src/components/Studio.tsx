import { useLayoutEffect, useRef, useState } from "react";
import { useCarSwipe } from "../hooks/useCarSwipe";
import { Maximize2, Minimize2, Images } from "lucide-react";

const front = import.meta.env.BASE_URL + "images/eclipse-front.webp";
const rear = import.meta.env.BASE_URL + "images/eclipse-rear.webp";

export function Studio({
  photo,
  gallery,
}: {
  photo?: string;
  gallery?: () => void;
}) {
  // Keep the first view sharp. Fetch small neighbours only after it loads,
  // then keep each full-size angle once the driver has actually opened it.
  const [loaded, setLoaded] = useState<string[]>([]);
  const [lit, power] = useState(true);
  const [full, zoom] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const studio = useRef<HTMLDivElement>(null);
  const origin = useRef<DOMRect | null>(null);
  const views = photo ? [photo, front, rear] : [front, rear];
  const { index, step, strip, gestures } = useCarSwipe(views.length, () =>
    personal ? expand() : toggle(),
  );
  const personal = views[index] === photo;
  function toggle() {
    power((v) => !v);
  }
  function expand() {
    origin.current = studio.current!.getBoundingClientRect();
    if (full) modal.current?.close();
    else modal.current?.showModal();
    zoom(!full);
  }
  useLayoutEffect(() => {
    const from = origin.current;
    origin.current = null;
    const element = studio.current;
    if (
      !from ||
      !element ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    // Remounting at a new size should not re-run the opening light sequence.
    element.dataset.zoom = "true";
    const to = element.getBoundingClientRect();
    const transform =
      "translate(" +
      (from.left - to.left) +
      "px," +
      (from.top - to.top) +
      "px) scale(" +
      from.width / to.width +
      ")";
    element.animate([{ transform }, { transform: "none" }], {
      duration: full ? 315 : 250,
      easing: "cubic-bezier(.2,.8,.2,1)",
    });
  }, [full]);
  function openGallery() {
    modal.current?.close();
    gallery?.();
  }
  const stage = (
    <div ref={studio} className={"studio" + (lit ? "" : " lightsOff")}>
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <linearGradient id="metal" x2="0%" y2="100%">
            <stop stopColor="#fff" />
            <stop offset=".55" stopColor="#dfe7ed" />
            <stop offset="1" stopColor="#95a0ab" />
          </linearGradient>
          <path
            id="dr"
            d="M443 574q-5 20 7 32l18 1q14-12 5-35 M513 567q-11 27 9 40l20-1q17-13 7-42 M113 573q-3 15 3 28l10 2 4-23"
          />
          <path
            id="tl"
            d="M908 490Q916 535 931 533H960L987 526 1015 526 M931 495Q932 513 954 512L1014 516 M1031 516L1086 519 M1033 525H1080 M1365 518L1394 516 M1369 526H1394 M1406 515L1420 514 M1406 524L1422 523 1429 530"
          />
        </defs>
      </svg>

      <div className="car" {...gestures}>
        <div
          className="slides"
          aria-live="polite"
          aria-atomic="true"
          ref={strip}
        >
          {views.map((src, i) => {
            const original = i === 0 || i === index || loaded.includes(src);
            const preview =
              src === front
                ? "images/eclipse-front-preview.webp"
                : "images/eclipse-rear-preview.webp";
            return (
              <div
                key={src === photo ? "personal" : src}
                className={"shot panorama" + (src === photo ? " personal" : "")}
                aria-hidden={i !== index}
              >
                {(original || loaded.length > 0) && (
                  <img
                    src={original ? src : import.meta.env.BASE_URL + preview}
                    onLoad={
                      original && !loaded.includes(src)
                        ? () =>
                            setLoaded((old) =>
                              old.includes(src) ? old : [...old, src],
                            )
                        : undefined
                    }
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (src !== photo && !img.src.endsWith(preview))
                        img.src = import.meta.env.BASE_URL + preview;
                    }}
                    draggable={false}
                    fetchPriority={i === index ? "high" : "low"}
                    alt={
                      src === photo
                        ? "Фото моей BMW"
                        : src === front
                          ? "BMW F20 спереди"
                          : "BMW F20 сзади"
                    }
                  />
                )}
                {src === front ? (
                  <svg
                    viewBox="0 0 1536 1024"
                    className="lamp"
                    aria-hidden="true"
                  >
                    <defs>
                      <radialGradient id="light">
                        <stop stopColor="#ffcf07" stopOpacity=".85" />
                        <stop offset="1" stopColor="#ffb400" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    <g fill="url(#light)">
                      <ellipse
                        cx="494"
                        cy="588"
                        rx="194"
                        ry="99"
                        opacity=".53"
                      />
                      <ellipse cx="118" cy="587" rx="74" ry="58" opacity=".6" />
                      <ellipse
                        cx="337"
                        cy="986"
                        rx="210"
                        ry="88"
                        opacity=".37"
                      />
                      <ellipse cx="48" cy="874" rx="80" ry="33" opacity=".4" />
                    </g>
                    <g
                      fill="none"
                      stroke="#ffe028"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <use href="#dr" strokeWidth="14" className="lampBlur" />
                      <use href="#dr" strokeWidth="9" />
                      <use href="#dr" stroke="#ffffab" strokeWidth="4" />
                    </g>
                  </svg>
                ) : src === rear ? (
                  <svg
                    viewBox="0 0 1536 1024"
                    className="lamp tail"
                    aria-hidden="true"
                  >
                    <defs>
                      <radialGradient id="ruby">
                        <stop stopColor="#ff1000" stopOpacity=".7" />
                        <stop offset="1" stopColor="red" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    <g fill="url(#ruby)">
                      <ellipse cx="989" cy="515" rx="215" ry="98" />
                      <ellipse cx="1408" cy="511" rx="117" ry="80" />
                      <ellipse
                        cx="1133"
                        cy="974"
                        rx="236"
                        ry="101"
                        opacity=".44"
                      />
                    </g>
                    <g fill="none" stroke="#f30c02">
                      <use href="#tl" strokeWidth="19" className="lampBlur" />
                      <use href="#tl" strokeWidth="8" />
                      <use href="#tl" stroke="#ffb29c" strokeWidth="3" />
                    </g>
                  </svg>
                ) : null}
              </div>
            );
          })}
        </div>
        {!personal && (
          <h1 aria-label="BMW 1 Series F20">
            <span>BMW 1 SERIES</span>
            <svg viewBox="0 0 378 94" aria-hidden="true">
              <g
                transform="translate(22,2) skewX(-13)"
                fill="url(#metal)"
                fillRule="evenodd"
              >
                <path d="M0 0H107V20H29V37H98V56H29V90H0Z" />
                <path d="M116 29V21Q116 0 140 0H206Q230 0 230 21V34Q230 50 211 54L146 67V70H230V90H116V69Q116 53 135 49L197 36Q202 35 202 30V26Q202 20 195 20H151Q144 20 144 26V29Z" />
                <path d="M239 25Q239 0 264 0H330Q355 0 355 25V65Q355 90 330 90H264Q239 90 239 65ZM268 29V61Q268 69 276 69H318Q326 69 326 61V29Q326 21 318 21H276Q268 21 268 29Z" />
              </g>
            </svg>
          </h1>
        )}
      </div>
      <div className="controls">
        {personal ? (
          <button
            className="orb"
            onClick={openGallery}
            aria-label="Открыть галерею"
          >
            <Images />
          </button>
        ) : (
          <button
            className="orb headlights"
            onClick={toggle}
            aria-pressed={lit}
            aria-label="Свет на фото"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <path d="M11 5Q15 3 20 8Q24 14 19 17Q16 19 11 19Q7 12 11 5ZM2 9L6 7M2 13l4-2M2 17l4-2M2 21l5-2" />
            </svg>
          </button>
        )}
        <button
          className="angles"
          aria-label={"Сменить ракурс, " + (index + 1) + " из " + views.length}
          onClick={() => step()}
        >
          {views.map((_, i) => (
            <i key={i} className={index === i ? "picked" : ""} />
          ))}
        </button>
        <button
          className="orb expand"
          aria-label={full ? "Свернуть фото" : "Развернуть фото"}
          onClick={expand}
        >
          {full ? <Minimize2 /> : <Maximize2 />}
        </button>
      </div>
    </div>
  );
  return (
    <section
      className="stage"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step();
        if (e.key === "ArrowLeft") step(-1);
      }}
    >
      {full ? <div style={{ aspectRatio: "3/2" }} /> : stage}
      <dialog
        ref={modal}
        aria-label="BMW F20"
        className="cinema"
        onCancel={(e) => {
          e.preventDefault();
          expand();
        }}
        onClick={(e) => {
          // A swipe starting at the previous photo bounds can hit the moving backdrop.
          if (
            e.target === e.currentTarget &&
            !studio.current?.getAnimations().length
          )
            expand();
        }}
      >
        {full && stage}
      </dialog>
      <div className="eSpecs">
        2017 <i /> B38 <i /> 136 л.с. <i /> АКПП
      </div>
    </section>
  );
}
