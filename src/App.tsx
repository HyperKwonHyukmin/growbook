import { useEffect, useState } from "react";
import { BookOpen, Gift, Lock, Settings as Gear, Star } from "lucide-react";
import { closeCelebrate, useCelebrate } from "./actions";
import { josa } from "./lib/josa";
import { balanceOf } from "./lib/logic";
import { clearToasts, hashPin, isSaveFailed, isUnlocked, markUnlocked, useStore } from "./lib/store";
import { parseHash, type Go, type KidTab, type ParentTab, type Route } from "./routes";
import { Onboarding } from "./screens/Onboarding";
import { Friend } from "./screens/kid/Friend";
import { RewardsKid } from "./screens/kid/RewardsKid";
import { Today } from "./screens/kid/Today";
import { Records } from "./screens/parent/Records";
import { RewardsParent } from "./screens/parent/RewardsParent";
import { Settings } from "./screens/parent/Settings";
import { Stars } from "./screens/parent/Stars";
import { Sheet, StageArt, StarIcon, stageName, Toasts } from "./ui";

const KID_TABS: [KidTab, string][] = [["today", "오늘"], ["reward", "보상"], ["friend", "내 친구"]];
const PARENT_TABS = [
  ["stars", "별 주기", Star],
  ["reward", "보상", Gift],
  ["records", "기록", BookOpen],
  ["settings", "설정", Gear],
] as const;

function Celebrate() {
  const c = useCelebrate();
  if (!c) return null;
  const name = stageName(c.to);
  return (
    <div className="celebrate" role="dialog" aria-modal="true" aria-label="파트너가 자랐어요">
      <div className="celebrate-art">
        <StageArt stage={c.to} size={220} sticker />
      </div>
      <h2>{c.from.kind === "egg" ? "알에서 " + josa(name, "이/가") + " 나왔어요!" : josa(name, "으로/로") + " 자랐어요!"}</h2>
      <button className="btn yellow big" onClick={closeCelebrate} autoFocus>
        와!
      </button>
    </div>
  );
}

function PinSheet({ open, onClose, onOk }: { open: boolean; onClose: () => void; onOk: () => void }) {
  const s = useStore();
  const [v, setV] = useState("");
  const [bad, setBad] = useState(false);
  const submit = async (pin: string) => {
    if ((await hashPin(pin)) === s.pinHash) {
      setV("");
      setBad(false);
      onOk();
    } else {
      setBad(true);
      setV("");
    }
  };
  return (
    <Sheet
      open={open}
      onClose={() => {
        setV("");
        setBad(false);
        onClose();
      }}
      title="엄마 아빠만 들어가요"
    >
      <div className="stack">
        <p className="hint">비밀번호 네 자리를 눌러 주세요.</p>
        <input
          className="field big pin"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          value={v}
          autoFocus
          aria-label="비밀번호 네 자리"
          aria-invalid={bad}
          placeholder="••••"
          onChange={(e) => {
            const n = e.target.value.replace(/\D/g, "").slice(0, 4);
            setV(n);
            if (n) setBad(false);
            if (n.length === 4) submit(n);
          }}
        />
        {bad && (
          <p className="error" role="alert">
            비밀번호가 달라요. 다시 눌러 주세요.
          </p>
        )}
      </div>
    </Sheet>
  );
}

export function App() {
  const s = useStore();
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash));
  const [pinOpen, setPinOpen] = useState(false);

  useEffect(() => {
    const f = () => {
      setRoute(parseHash(location.hash));
      scrollTo({ top: 0 });
    };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);

  // 잠긴 상태에서 주소로 부모 영역에 들어오려 하면 아이 화면으로 돌려보낸다.
  const locked = route.area === "parent" && !isUnlocked();
  const view: Route = !s.onboarded || locked ? { area: "kid", tab: "today" } : route;
  useEffect(() => {
    if (locked) history.replaceState(null, "", location.pathname + location.search);
  }, [locked]);
  // 부모 영역을 쓰는 동안에는 잠금 시간을 계속 늦춘다(나간 뒤 5분 동안 다시 묻지 않음).
  useEffect(() => {
    if (view.area === "parent") markUnlocked();
  });
  useEffect(() => {
    clearToasts();
    document.documentElement.classList.toggle("is-parent", view.area === "parent");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", view.area === "parent" ? "#14213d" : "#2f6bff");
  }, [view.area]);

  const go: Go = (hash) => {
    if (location.hash.replace(/^#/, "") === hash) scrollTo({ top: 0 });
    else location.hash = hash;
  };
  const enterParent = () => {
    if (isUnlocked()) {
      markUnlocked();
      go("parent/stars");
    } else setPinOpen(true);
  };

  if (!s.onboarded)
    return (
      <>
        <Onboarding />
        <Toasts />
      </>
    );

  const saveFail = isSaveFailed() && <p className="save-fail">이 기기에 저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.</p>;

  if (view.area === "kid")
    return (
      <div className="kid">
        {saveFail}
        {view.tab === "today" && <Today go={go} />}
        {view.tab === "reward" && <RewardsKid go={go} />}
        {view.tab === "friend" && <Friend go={go} />}
        <div className="kid-tabs-fade" aria-hidden />
        <nav className="kid-tabs" aria-label="메뉴">
          {KID_TABS.map(([k, label]) => (
            <button key={k} className={view.tab === k ? "on" : ""} aria-current={view.tab === k ? "page" : undefined} onClick={() => go(k === "today" ? "" : k)}>
              {label}
            </button>
          ))}
          <button className="to-parent" onClick={enterParent}>
            <Lock size={17} strokeWidth={2.6} aria-hidden />
            <span>엄마 아빠</span>
          </button>
        </nav>
        <PinSheet
          open={pinOpen}
          onClose={() => setPinOpen(false)}
          onOk={() => {
            markUnlocked();
            setPinOpen(false);
            go("parent/stars");
          }}
        />
        <Toasts />
        <Celebrate />
      </div>
    );

  const tab: ParentTab = view.tab;
  return (
    <div className="parent">
      <header className="p-top">
        <h1>엄마 아빠</h1>
        <span className="p-bal" aria-label={"모은 별 " + balanceOf(s) + "개"}>
          <StarIcon size={16} /> {balanceOf(s)}
        </span>
        <button className="btn on-navy small" onClick={() => go("")}>
          아이 화면으로
        </button>
      </header>
      {saveFail}
      <main className="p-main">
        {tab === "stars" && <Stars go={go} />}
        {tab === "reward" && <RewardsParent go={go} />}
        {tab === "records" && <Records />}
        {tab === "settings" && <Settings />}
      </main>
      <nav className="p-tabs" aria-label="엄마 아빠 메뉴">
        {PARENT_TABS.map(([k, label, Icon]) => (
          <button key={k} className={tab === k ? "on" : ""} aria-current={tab === k ? "page" : undefined} onClick={() => go("parent/" + k)}>
            <span className="p-tab-ico">
              <Icon size={22} aria-hidden />
            </span>
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <Toasts />
      <Celebrate />
    </div>
  );
}
