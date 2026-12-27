import { CAR, WIDE } from "../navigation";

export function Logo() {
  return (
    <span className="alpineLogo">
      CarZip
      <svg viewBox="0 0 48 22" width="27" height="13" aria-hidden="true">
        <path fill="#12c3fa" d="M11 0h11L11 22H0z" />
        <path fill="#0756ce" d="M24 0h11L24 22H13z" />
        <path fill="#ec1642" d="M37 0h11L37 22H26z" />
      </svg>
    </span>
  );
}
export function Panorama({ photo }: { photo?: string }) {
  return (
    <picture className={photo ? "panorama personal" : "panorama"}>
      {!photo && <source media="(min-width:841px)" srcSet={WIDE} />}
      <img src={photo || CAR} alt="BMW F20" fetchPriority="high" />
    </picture>
  );
}
export function Identity() {
  return (
    <div className="identity">
      <h1>BMW F20</h1>
      <p>
        2017 <i /> B38 <i /> 136 л.с.
      </p>
    </div>
  );
}
