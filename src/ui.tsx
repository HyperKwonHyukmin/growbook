import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Bike, BookOpen, Clapperboard, Cookie, Gamepad2, Gift, IceCreamCone, Minus, Pizza, Plus, Star, Target, Ticket, ToyBrick, TreePine, Tv, Utensils, WalletCards, X, type LucideIcon } from "lucide-react";
import { artUrl, monName, stageName, type Stage } from "./lib/pokemon";
import { dismiss, useToasts } from "./lib/store";

/** 포켓몬 그림. sticker = 흰 테두리로 오려 낸 스티커, shadow = 아직 붙이지 않은 자리의 실루엣. */
export function PokeImg({ id, size = 48, shiny = false, shadow = false, sticker = false, className = "", style }: { id: number; size?: number; shiny?: boolean; shadow?: boolean; sticker?: boolean; className?: string; style?: CSSProperties }) {
  // 그림 서버가 연결을 끊는 일이 있어 한 번은 다시 받아 본다. 그래도 안 되면 이름 첫 글자로 대신한다.
  const [tries, setTries] = useState(0);
  if (tries > 1)
    return (
      <span className={"poke-fallback " + className} style={{ width: size, height: size, fontSize: size * 0.36, ...style }} aria-label={monName(id)}>
        {monName(id).slice(0, 1)}
      </span>
    );
  return (
    <img
      className={"poke " + (shadow ? "is-shadow " : "") + (sticker ? "is-sticker " : "") + className}
      src={artUrl(id, shiny) + (tries ? "?retry=1" : "")}
      width={size}
      height={size}
      style={sticker ? ({ "--edge": edgeOf(size), ...style } as CSSProperties) : style}
      alt={shadow ? "" : monName(id)}
      decoding="async"
      draggable={false}
      onError={() => (tries ? setTries(2) : window.setTimeout(() => setTries(1), 1200))}
    />
  );
}

/** 스티커 흰 테두리 두께: 그림 크기에 비례한다(150px 에 약 5px). */
function edgeOf(size: number) {
  return Math.max(2.5, size * 0.034).toFixed(1) + "px";
}

const EGG_PATH = "M40 4C23 4 6 33 6 60c0 22 15 36 34 36s34-14 34-36C74 33 57 4 40 4Z";

/** 알 그림. 직접 그린 SVG 라 저장소에 넣어도 된다(포켓몬 그림이 아니다). */
export function Egg({ size = 96, sticker = false }: { size?: number; sticker?: boolean }) {
  return (
    <svg className={"egg" + (sticker ? " is-sticker" : "")} width={size * 0.8} height={size} viewBox="0 0 80 100" role="img" aria-label="알" style={sticker ? ({ "--edge": edgeOf(size) } as CSSProperties) : undefined}>
      <defs>
        <clipPath id="egg-clip">
          <path d={EGG_PATH} />
        </clipPath>
        <radialGradient id="egg-body" cx="0.36" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#fffdf2" />
          <stop offset="0.55" stopColor="#fff1c9" />
          <stop offset="1" stopColor="#f3d58c" />
        </radialGradient>
        <radialGradient id="egg-shade" cx="0.3" cy="0.22" r="0.95">
          <stop offset="0.6" stopColor="#8a5a00" stopOpacity="0" />
          <stop offset="1" stopColor="#8a5a00" stopOpacity="0.34" />
        </radialGradient>
      </defs>
      <path d={EGG_PATH} fill="url(#egg-body)" />
      <g clipPath="url(#egg-clip)">
        <path d="M14 33c2-9 12-13 20-9 7 4 8 13 2 18-7 6-19 4-22-3-1-2-1-4 0-6Z" fill="#ffd23f" />
        <path d="M48 50c5-5 14-4 17 2 3 7-2 14-9 14-8 1-13-9-8-16Z" fill="#6f97ff" />
        <path d="M21 98c-1-10 8-17 18-17 11 0 19 8 18 18Z" fill="#ffd23f" />
        <circle cx="20" cy="66" r="4.5" fill="#6f97ff" />
        <circle cx="58" cy="30" r="3.5" fill="#ffd23f" />
        <path d={EGG_PATH} fill="url(#egg-shade)" />
        <ellipse cx="27" cy="23" rx="5.5" ry="11" transform="rotate(30 27 23)" fill="#fff" opacity="0.8" />
        <circle cx="19" cy="40" r="2.2" fill="#fff" opacity="0.7" />
      </g>
      <path d={EGG_PATH} fill="none" stroke="#b9831f" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}

export function StageArt({ stage, size = 120, shadow = false, sticker = false }: { stage: Stage; size?: number; shadow?: boolean; sticker?: boolean }) {
  if (stage.kind === "choose" || (shadow && stage.kind === "egg"))
    return (
      <span className="mystery" style={{ width: size, height: size, fontSize: size * 0.46 }} aria-hidden>
        ?
      </span>
    );
  if (stage.kind === "egg") return <Egg size={size} sticker={sticker} />;
  return <PokeImg id={stage.id} size={size} shiny={stage.kind === "shiny"} shadow={shadow} sticker={sticker && !shadow} />;
}

export { stageName };

export function StarIcon({ size = 18 }: { size?: number }) {
  return <Star className="star-ico" size={size} fill="currentColor" strokeWidth={1.5} aria-hidden />;
}

/** 보상에 붙이는 그림. 설정에서 고른 열쇠가 저장된다. */
export const REWARD_ICONS: Record<string, LucideIcon> = {
  gift: Gift, cookie: Cookie, icecream: IceCreamCone, pizza: Pizza, utensils: Utensils, gamepad: Gamepad2, tv: Tv, film: Clapperboard,
  cards: WalletCards, toy: ToyBrick, target: Target, ticket: Ticket, book: BookOpen, bike: Bike, tree: TreePine,
};
export function RewardIcon({ icon, size = 28 }: { icon: string; size?: number }) {
  const I = REWARD_ICONS[icon] ?? Gift;
  return <I size={size} strokeWidth={2.2} aria-hidden />;
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      {open && (
        <div className="sheet-body">
          <div className="sheet-head">
            <h2>{title}</h2>
            <button className="icon-btn" onClick={onClose} aria-label="닫기">
              <X size={22} />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function Toasts() {
  const list = useToasts();
  return (
    <div className="toasts" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className={"toast tone-" + t.tone}>
          {t.tone === "star" && <StarIcon size={18} />}
          <span className="toast-text">{t.text}</span>
          {t.undo && (
            <button
              onClick={() => {
                t.undo!();
                dismiss(t.id);
              }}
            >
              실행 취소
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export function Seg<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: [T, string][]; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {items.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={value === v} className={value === v ? "on" : ""} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label="하나 줄이기">
        <Minus size={20} />
      </button>
      <output>{value}</output>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="하나 늘리기">
        <Plus size={20} />
      </button>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}

/** 지우기처럼 되돌릴 수 없는 버튼: 한 번 누르면 다시 묻고, 한 번 더 눌러야 실행한다. */
export function ConfirmButton({ children, confirm, onConfirm, className = "btn ghost" }: { children: ReactNode; confirm: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button type="button" className={className + (armed ? " armed" : "")} onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
      {armed ? confirm : children}
    </button>
  );
}
