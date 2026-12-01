import { useEffect, useRef } from "react";
import { TYPES } from "./model/trip.js";
import { resolvePhotoSource } from "../../data/travelPhotos.js";

export function Icon({ name, size = 24, ...props }) {
  const paths = {
    home: (
      <>
        <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4m10-4v4M3 10h18m-13 4h2m4 0h2m-8 3h2" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="9" r="3" />
        <path d="M5 20c0-7 14-7 14 0" />
      </>
    ),
    back: <path d="m15 4-8 8 8 8" />,
    chevron: <path d="m9 4 8 8-8 8" />,
    edit: (
      <>
        <path d="m15 4 5 5M4 20l5-1L21 7a2 2 0 0 0-4-4L5 15z" />
      </>
    ),
    plus: <path d="M12 4v16M4 12h16" />,
    minus: <path d="M4 12h16" />,
    expand: <path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5" />,
    check: <path d="m5 12 4 4L19 6" />,
    pin: (
      <>
        <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z" />
        <circle cx="12" cy="10" r="3" />
      </>
    ),
    people: (
      <>
        <circle cx="9" cy="7" r="4" />
        <path d="M1 21v-3a8 8 0 0 1 16 0v3zM16 3a4 4 0 0 1 0 8m3 3a7 7 0 0 1 4 7h-4" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 6v6l4 2" />
      </>
    ),
    close: <path d="m5 5 14 14M19 5 5 19" />,
    trash: (
      <>
        <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
      </>
    ),
    search: (
      <>
        <circle cx="10" cy="10" r="7" />
        <path d="m15 15 6 6" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name] ?? paths.pin}
    </svg>
  );
}
export function Avatar({ person, size = 32 }) {
  return (
    <span className="tm-avatar" style={{ width: size, height: size }}>
      {person?.photo ? (
        <img
          src={person.photo}
          alt=""
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      ) : (
        <Icon name="user" size={Math.round(size * 0.8)} />
      )}
    </span>
  );
}
export function EmptyState({
  title = "아직 일정이 없어요",
  children,
  action,
  label,
}) {
  return (
    <div className="tm-empty">
      <img src="/assets/logo-purple.png" alt="" width="50" height="51" />
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action && (
        <button type="button" className="tm-primary" onClick={action}>
          {label}
        </button>
      )}
    </div>
  );
}
export function PageHeader({ title, onBack, action }) {
  return (
    <header className="tm-page-header">
      <button
        type="button"
        className="tm-icon-button"
        aria-label="뒤로 가기"
        onClick={onBack}
      >
        <Icon name="back" />
      </button>
      <h1>{title}</h1>
      {action || <span />}
    </header>
  );
}
export function TypeFilters({ value, onChange }) {
  return (
    <div className="tm-filters" aria-label="일정 유형">
      {TYPES.map((item) => (
        <button
          type="button"
          aria-pressed={value === item.id}
          className={value === item.id ? "active" : ""}
          onClick={() => onChange(value === item.id ? null : item.id)}
          key={item.id}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
export function Photo({ src, alt = "", className = "", showReference = false }) {
  return (
    <span className={"tm-photo " + className}>
      {src ? (
        <img
          src={resolvePhotoSource(src)}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      ) : (
        <Icon name="pin" size={28} />
      )}
      {src && showReference && <small className="tm-photo-caption">참고 사진</small>}
    </span>
  );
}
export function Sheet({ title, onClose, children, aboveNav = false }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    const previous = document.activeElement;
    const panel = ref.current;
    const focusable = () =>
      [
        ...panel.querySelectorAll(
          'button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]',
        ),
      ].filter((x) => x.getClientRects().length);
    (focusable()[0] || panel).focus();
    const handle = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
      }
      if (event.key === "Tab") {
        const items = focusable(),
          first = items[0],
          last = items.at(-1);
        if (!items.length) {
          event.preventDefault();
          panel.focus();
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handle);
    return () => {
      document.removeEventListener("keydown", handle);
      previous?.focus?.();
    };
  }, []);
  return (
    <div
      className={"tm-overlay" + (aboveNav ? " above-nav" : "")}
      onClick={onClose}
    >
      <section
        ref={ref}
        tabIndex={-1}
        className="tm-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <span className="tm-sheet-handle" />
        <div className="tm-sheet-title">
          <h2>{title}</h2>
          <button
            className="tm-icon-button"
            aria-label="닫기"
            onClick={onClose}
            type="button"
          >
            <Icon name="close" size={20} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
