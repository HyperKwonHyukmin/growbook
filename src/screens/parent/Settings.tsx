import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { dayKey, nowIso, SLOT_KO, SLOTS, WEEKDAY_KO } from "../../lib/date";
import { freshState } from "../../lib/defaults";
import { RuleError, uid, xpOf } from "../../lib/logic";
import { growthOf, monName, STARTERS } from "../../lib/pokemon";
import { exportJson, hashPin, importJson, keepCopy, markUnlocked, run, setState, toast, useStore, useSync } from "../../lib/store";
import { Family } from "./Family";
import type { Habit, Reward, Rule, Slot, StarItem } from "../../lib/types";
import { ConfirmButton, Empty, PokeImg, RewardIcon, Seg, Sheet, StageArt, StarIcon, Stepper, stageName } from "../../ui";
import { IconPicker, MonPicker } from "./pickers";

type Section = "basic" | "family" | "habits" | "praise" | "penalty" | "rewards" | "rules" | "backup";
const SECTIONS: [Section, string][] = [["basic", "기본"], ["family", "가족"], ["habits", "습관"], ["praise", "칭찬"], ["penalty", "벌점"], ["rewards", "보상"], ["rules", "약속"], ["backup", "백업"]];

export function Settings() {
  const [sec, setSec] = useState<Section>("basic");
  return (
    <div className="p-page">
      <div className="chips" role="group" aria-label="설정 구역">
        {SECTIONS.map(([k, label]) => (
          <button key={k} className={sec === k ? "on" : ""} aria-pressed={sec === k} onClick={() => setSec(k)}>
            {label}
          </button>
        ))}
      </div>
      {sec === "basic" && <Basic />}
      {sec === "family" && <Family />}
      {sec === "habits" && <Habits />}
      {sec === "praise" && <Items kind="praise" />}
      {sec === "penalty" && <Items kind="penalty" />}
      {sec === "rewards" && <Rewards />}
      {sec === "rules" && <Rules />}
      {sec === "backup" && <Backup />}
    </div>
  );
}

function Basic() {
  const s = useStore();
  const [name, setName] = useState(s.childName);
  const [nick, setNick] = useState(s.partner?.name ?? "");
  const [pin, setPin] = useState("");
  const [swap, setSwap] = useState(false);
  const [more, setMore] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const g = s.partner ? growthOf(s.partner, xpOf(s)) : null;
  const starters = pick && !STARTERS.includes(pick) ? [pick, ...STARTERS] : STARTERS;

  return (
    <>
      <section className="card">
        <header className="card-head">
          <h2>아이</h2>
        </header>
        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) run((x) => ({ ...x, childName: name.trim() }), "이름을 바꿨어요");
          }}
        >
          <label className="field-row grow">
            <span>이름</span>
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={10} enterKeyHint="done" />
          </label>
          <button className="btn navy" disabled={!name.trim() || name.trim() === s.childName}>
            저장
          </button>
        </form>
      </section>

      <section className="card">
        <header className="card-head">
          <h2>파트너</h2>
        </header>
        {g && s.partner && (
          <div className="partner-row">
            <StageArt stage={g.current} size={72} />
            <div className="grow">
              <b>{stageName(g.current, s.partner.name)}</b>
              <small>
                칭찬으로 받은 별 {xpOf(s)}개 · {dayKey(s.partner.since)}부터
              </small>
            </div>
          </div>
        )}
        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            run((x) => (x.partner ? { ...x, partner: { ...x.partner, name: nick.trim() || undefined } } : x), nick.trim() ? "별명을 정했어요" : "별명을 지웠어요");
          }}
        >
          <label className="field-row grow">
            <span>별명 (선택)</span>
            <input className="field" value={nick} onChange={(e) => setNick(e.target.value)} maxLength={10} placeholder="아이가 지은 이름" enterKeyHint="done" />
          </label>
          <button className="btn navy" disabled={nick.trim() === (s.partner?.name ?? "")}>
            저장
          </button>
        </form>
        <button className="btn ghost block" onClick={() => { setPick(null); setSwap(true); }}>
          다른 친구로 바꾸기
        </button>
      </section>

      <section className="card">
        <header className="card-head">
          <h2>엄마 아빠 비밀번호</h2>
        </header>
        <p className="p-note in-card">{s.pinHash ? "켜져 있어요. 들어온 뒤 5분 동안은 다시 묻지 않아요." : "꺼져 있어요. 켜면 아이가 혼자 별을 주거나 뺄 수 없어요."}</p>
        <form
          className="inline-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (pin.length !== 4) return;
            const h = await hashPin(pin);
            markUnlocked();
            run((x) => ({ ...x, pinHash: h }), s.pinHash ? "비밀번호를 바꿨어요" : "비밀번호를 켰어요");
            setPin("");
          }}
        >
          <label className="field-row grow">
            <span>{s.pinHash ? "새 비밀번호 네 자리" : "숫자 네 자리"}</span>
            <input className="field pin" type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="••••" />
          </label>
          <button className="btn navy" disabled={pin.length !== 4}>
            {s.pinHash ? "바꾸기" : "켜기"}
          </button>
        </form>
        {s.pinHash && (
          <ConfirmButton className="btn ghost block" confirm="한 번 더 누르면 비밀번호를 꺼요" onConfirm={() => run((x) => ({ ...x, pinHash: null }), "비밀번호를 껐어요")}>
            비밀번호 끄기
          </ConfirmButton>
        )}
      </section>

      <Sheet open={swap} onClose={() => setSwap(false)} title="다른 친구로 바꾸기">
        <p className="hint">지금까지 받은 칭찬 별은 그대로예요. 새 친구가 같은 만큼 자란 모습으로 나타나요.</p>
        <div className="starter-grid in-sheet">
          {starters.map((id) => (
            <button key={id} className={"starter" + (pick === id ? " on" : "")} aria-pressed={pick === id} onClick={() => setPick(id)}>
              <PokeImg id={id} size={64} />
              <span>{monName(id)}</span>
            </button>
          ))}
          <button className="starter other" onClick={() => setMore(true)}>
            <span className="mystery" style={{ width: 64, height: 64, fontSize: 28 }} aria-hidden>
              ?
            </span>
            <span>다른 친구</span>
          </button>
        </div>
        <button
          className="btn navy block"
          disabled={!pick}
          onClick={() => {
            if (run((x) => ({ ...x, partner: { baseId: pick!, picks: {}, since: nowIso() } }), monName(pick!) + " 친구로 바꿨어요")) {
              setNick("");
              setSwap(false);
            }
          }}
        >
          {pick ? monName(pick) + " 친구로 바꾸기" : "하나를 골라 주세요"}
        </button>
        <MonPicker open={more} onClose={() => setMore(false)} onPick={setPick} title="다른 친구 찾기" />
      </Sheet>
    </>
  );
}

const daysText = (days: number[]) => {
  const d = [...days].sort();
  if (d.length === 7) return "매일";
  if (d.join() === "1,2,3,4,5") return "평일";
  if (d.join() === "0,6") return "주말";
  return [1, 2, 3, 4, 5, 6, 0].filter((x) => d.includes(x)).map((x) => WEEKDAY_KO[x]).join("·");
};

function Habits() {
  const s = useStore();
  const [edit, setEdit] = useState<Habit | "new" | null>(null);
  const sorted = (sl: Slot) => s.habits.filter((h) => h.slot === sl).sort((a, b) => a.order - b.order);
  return (
    <>
      {SLOTS.map((sl) => (
        <section className="card" key={sl}>
          <header className="card-head">
            <h2>{SLOT_KO[sl]}</h2>
          </header>
          {sorted(sl).length === 0 ? (
            <Empty>{SLOT_KO[sl]}에 할 일이 없어요.</Empty>
          ) : (
            <ul className="rows">
              {sorted(sl).map((h) => (
                <li key={h.id}>
                  <button onClick={() => setEdit(h)}>
                    <PokeImg id={h.pokeId} size={40} />
                    <span className="grow">
                      <b>{h.name}</b>
                      <small>
                        {daysText(h.days)}
                        {h.graduatedAt && " · 졸업함"}
                      </small>
                    </span>
                    <span className="edit-cue">고치기</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <button className="btn navy block" onClick={() => setEdit("new")}>
        <Plus size={18} aria-hidden /> 습관 추가
      </button>
      {edit && <HabitSheet key={edit === "new" ? "new" : edit.id} habit={edit === "new" ? null : edit} onClose={() => setEdit(null)} />}
    </>
  );
}

function HabitSheet({ habit, onClose }: { habit: Habit | null; onClose: () => void }) {
  const [name, setName] = useState(habit?.name ?? "");
  const [slot, setSlot] = useState<Slot>(habit?.slot ?? "morning");
  const [days, setDays] = useState<number[]>(habit?.days ?? [0, 1, 2, 3, 4, 5, 6]);
  const [pokeId, setPokeId] = useState(habit?.pokeId ?? 25);
  const [picker, setPicker] = useState(false);

  const save = () => {
    const v = name.trim();
    if (!v || days.length === 0) return;
    const ok = run((x) => {
      if (habit) return { ...x, habits: x.habits.map((h) => (h.id === habit.id ? { ...h, name: v, slot, days, pokeId } : h)) };
      const order = Math.max(-1, ...x.habits.map((h) => h.order)) + 1;
      return { ...x, habits: [...x.habits, { id: uid(), name: v, slot, days, pokeId, order }] };
    }, habit ? "습관을 고쳤어요" : "습관을 추가했어요");
    if (ok) onClose();
  };
  /** 같은 시간대 안에서 앞뒤 습관과 자리를 바꾼다. */
  const move = (dir: -1 | 1) =>
    habit &&
    run((x) => {
      const same = x.habits.filter((h) => h.slot === habit.slot).sort((a, b) => a.order - b.order);
      const i = same.findIndex((h) => h.id === habit.id);
      const other = same[i + dir];
      if (!other) throw new RuleError(dir < 0 ? "이미 맨 위예요." : "이미 맨 아래예요.");
      const mine = same[i].order;
      return { ...x, habits: x.habits.map((h) => (h.id === habit.id ? { ...h, order: other.order } : h.id === other.id ? { ...h, order: mine } : h)) };
    }, dir < 0 ? "위로 옮겼어요" : "아래로 옮겼어요");

  return (
    <Sheet open onClose={onClose} title={habit ? "습관 고치기" : "습관 추가"}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label className="field-row">
          <span>이름</span>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={14} placeholder="예: 물 한 컵 마시기" enterKeyHint="done" />
        </label>
        <div className="field-row">
          <span>언제</span>
          <Seg label="시간대" value={slot} onChange={setSlot} items={SLOTS.map((x) => [x, SLOT_KO[x]])} />
        </div>
        <div className="field-row">
          <span>요일</span>
          <div className="days" role="group" aria-label="요일">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => (
              <button key={d} type="button" aria-pressed={days.includes(d)} className={days.includes(d) ? "on" : ""} onClick={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])}>
                {WEEKDAY_KO[d]}
              </button>
            ))}
          </div>
          {days.length === 0 && <small className="error">요일을 하나 이상 골라 주세요.</small>}
        </div>
        <div className="field-row">
          <span>담당 포켓몬</span>
          <button type="button" className="mon-choice" onClick={() => setPicker(true)}>
            <PokeImg id={pokeId} size={52} />
            <b>{monName(pokeId)}</b>
            <span className="edit-cue">바꾸기</span>
          </button>
        </div>
        <button className="btn navy block" disabled={!name.trim() || days.length === 0}>
          저장
        </button>
      </form>
      {habit && (
        <div className="sheet-extra">
          <div className="row">
            <button className="btn ghost grow" onClick={() => move(-1)}>
              <ArrowUp size={18} aria-hidden /> 위로
            </button>
            <button className="btn ghost grow" onClick={() => move(1)}>
              <ArrowDown size={18} aria-hidden /> 아래로
            </button>
          </div>
          <button
            className="btn ghost block"
            onClick={() => {
              run((x) => ({ ...x, habits: x.habits.map((h) => (h.id === habit.id ? { ...h, graduatedAt: habit.graduatedAt ? undefined : dayKey() } : h)) }), habit.graduatedAt ? "다시 매일 하는 일로 돌렸어요" : "졸업장을 줬어요");
              onClose();
            }}
          >
            {habit.graduatedAt ? "졸업 취소하고 다시 하기" : "졸업시키기"}
          </button>
          <ConfirmButton
            className="btn ghost block"
            confirm="한 번 더 누르면 기록과 함께 지워요"
            onConfirm={() => {
              run((x) => ({ ...x, habits: x.habits.filter((h) => h.id !== habit.id), logs: Object.fromEntries(Object.entries(x.logs).filter(([k]) => !k.endsWith("|" + habit.id))) }), "습관을 지웠어요");
              onClose();
            }}
          >
            이 습관 지우기
          </ConfirmButton>
        </div>
      )}
      <MonPicker open={picker} onClose={() => setPicker(false)} onPick={setPokeId} title="담당 포켓몬 고르기" />
    </Sheet>
  );
}

function Items({ kind }: { kind: "praise" | "penalty" }) {
  const s = useStore();
  const key = kind === "praise" ? "praiseItems" : "penaltyItems";
  const list = s[key];
  const max = kind === "praise" ? 50 : 10;
  const [edit, setEdit] = useState<StarItem | "new" | null>(null);
  const [label, setLabel] = useState("");
  const [points, setPoints] = useState(2);
  const open = (it: StarItem | "new") => {
    setLabel(it === "new" ? "" : it.label);
    setPoints(it === "new" ? 2 : it.points);
    setEdit(it);
  };
  const save = () => {
    const v = label.trim();
    if (!v || !edit) return;
    const ok = run((x) => ({ ...x, [key]: edit === "new" ? [...x[key], { id: uid(), label: v, points }] : x[key].map((it) => (it.id === edit.id ? { ...it, label: v, points } : it)) }), edit === "new" ? "항목을 추가했어요" : "항목을 고쳤어요");
    if (ok) setEdit(null);
  };
  return (
    <>
      <p className="p-note">{kind === "praise" ? "칭찬하면 주는 별이에요. 모은 별과 파트너의 성장이 같이 올라요." : "벌점은 모은 별만 줄여요. 한 번에 10개까지 뺄 수 있고, 파트너는 작아지지 않아요."}</p>
      <section className="card">
        {list.length === 0 ? (
          <Empty>아직 항목이 없어요. 아래 버튼으로 추가해 주세요.</Empty>
        ) : (
          <ul className="rows">
            {list.map((it) => (
              <li key={it.id}>
                <button onClick={() => open(it)}>
                  <span className="grow">
                    <b>{it.label}</b>
                  </span>
                  <span className={"pts " + kind}>
                    <StarIcon size={15} /> {kind === "praise" ? "+" : "−"}
                    {it.points}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <button className="btn navy block" onClick={() => open("new")}>
        <Plus size={18} aria-hidden /> {kind === "praise" ? "칭찬 항목 추가" : "벌점 항목 추가"}
      </button>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={(kind === "praise" ? "칭찬 항목 " : "벌점 항목 ") + (edit === "new" ? "추가" : "고치기")}>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <label className="field-row">
            <span>이름</span>
            <input className="field" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={30} placeholder={kind === "praise" ? "예: 스스로 숙제 시작하기" : "예: 약속한 시간 넘김"} enterKeyHint="done" />
          </label>
          <div className="field-row">
            <span>{kind === "praise" ? "줄 별" : "뺄 별"}</span>
            <Stepper label={kind === "praise" ? "줄 별" : "뺄 별"} value={points} min={1} max={max} onChange={setPoints} />
          </div>
          <button className="btn navy block" disabled={!label.trim()}>
            저장
          </button>
        </form>
        {edit && edit !== "new" && (
          <div className="sheet-extra">
            <ConfirmButton
              className="btn ghost block"
              confirm="한 번 더 누르면 지워요"
              onConfirm={() => {
                run((x) => ({ ...x, [key]: x[key].filter((it) => it.id !== edit.id) }), "항목을 지웠어요");
                setEdit(null);
              }}
            >
              이 항목 지우기
            </ConfirmButton>
          </div>
        )}
      </Sheet>
    </>
  );
}

function Rewards() {
  const s = useStore();
  const [edit, setEdit] = useState<Reward | "new" | null>(null);
  const [name, setName] = useState("");
  const [cost, setCost] = useState("20");
  const [icon, setIcon] = useState("gift");
  const open = (r: Reward | "new") => {
    setName(r === "new" ? "" : r.name);
    setCost(r === "new" ? "20" : String(r.cost));
    setIcon(r === "new" ? "gift" : r.icon);
    setEdit(r);
  };
  const n = Number(cost);
  const valid = !!name.trim() && Number.isInteger(n) && n >= 1 && n <= 999;
  const save = () => {
    if (!valid || !edit) return;
    const v = name.trim();
    const ok = run((x) => ({ ...x, rewards: edit === "new" ? [...x.rewards, { id: uid(), name: v, cost: n, icon }] : x.rewards.map((r) => (r.id === edit.id ? { ...r, name: v, cost: n, icon } : r)) }), edit === "new" ? "보상을 추가했어요" : "보상을 고쳤어요");
    if (ok) setEdit(null);
  };
  const list = [...s.rewards].sort((a, b) => a.cost - b.cost);
  return (
    <>
      <p className="p-note">아이와 함께 정해 주세요. 이미 바꾼 보상의 기록은 값이 바뀌어도 그대로예요.</p>
      <section className="card">
        {list.length === 0 ? (
          <Empty>아직 보상이 없어요. 아래 버튼으로 추가해 주세요.</Empty>
        ) : (
          <ul className="rows">
            {list.map((r) => (
              <li key={r.id}>
                <button onClick={() => open(r)}>
                  <span className="reward-ico">
                    <RewardIcon icon={r.icon} size={22} />
                  </span>
                  <span className="grow">
                    <b>{r.name}</b>
                  </span>
                  <span className="pts praise">
                    <StarIcon size={15} /> {r.cost}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <button className="btn navy block" onClick={() => open("new")}>
        <Plus size={18} aria-hidden /> 보상 추가
      </button>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit === "new" ? "보상 추가" : "보상 고치기"}>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <label className="field-row">
            <span>이름</span>
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="예: 놀이공원 가기" enterKeyHint="done" />
          </label>
          <label className="field-row">
            <span>필요한 별 (1~999)</span>
            <input className="field" inputMode="numeric" value={cost} onChange={(e) => setCost(e.target.value.replace(/\D/g, "").slice(0, 3))} aria-invalid={!!cost && !(n >= 1)} />
          </label>
          <div className="field-row">
            <span>그림</span>
            <IconPicker value={icon} onChange={setIcon} />
          </div>
          <button className="btn navy block" disabled={!valid}>
            저장
          </button>
        </form>
        {edit && edit !== "new" && (
          <div className="sheet-extra">
            <ConfirmButton
              className="btn ghost block"
              confirm="한 번 더 누르면 지워요"
              onConfirm={() => {
                run((x) => ({ ...x, rewards: x.rewards.filter((r) => r.id !== edit.id), goalRewardId: x.goalRewardId === edit.id ? null : x.goalRewardId }), "보상을 지웠어요");
                setEdit(null);
              }}
            >
              이 보상 지우기
            </ConfirmButton>
          </div>
        )}
      </Sheet>
    </>
  );
}

function Rules() {
  const s = useStore();
  const [edit, setEdit] = useState<Rule | "new" | null>(null);
  const [text, setText] = useState("");
  const open = (r: Rule | "new") => {
    setText(r === "new" ? "" : r.text);
    setEdit(r);
  };
  const save = () => {
    const v = text.trim();
    if (!v || !edit) return;
    const ok = run((x) => ({ ...x, rules: edit === "new" ? [...x.rules, { id: uid(), text: v }] : x.rules.map((r) => (r.id === edit.id ? { ...r, text: v } : r)) }), edit === "new" ? "약속을 추가했어요" : "약속을 고쳤어요");
    if (ok) setEdit(null);
  };
  return (
    <>
      <p className="p-note">아이 화면 ‘오늘’ 아래에 보이는 우리 집 약속이에요. 아이가 읽을 수 있게 짧게 적어 주세요.</p>
      <section className="card">
        {s.rules.length === 0 ? (
          <Empty>아직 약속이 없어요. 아래 버튼으로 추가해 주세요.</Empty>
        ) : (
          <ul className="rows">
            {s.rules.map((r) => (
              <li key={r.id}>
                <button onClick={() => open(r)}>
                  <span className="grow">
                    <b>{r.text}</b>
                  </span>
                  <span className="edit-cue">고치기</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <button className="btn navy block" onClick={() => open("new")}>
        <Plus size={18} aria-hidden /> 약속 추가
      </button>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit === "new" ? "약속 추가" : "약속 고치기"}>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <label className="field-row">
            <span>약속</span>
            <input className="field" value={text} onChange={(e) => setText(e.target.value)} maxLength={30} placeholder="예: 밥 먹을 때는 자리에 앉아요." enterKeyHint="done" />
          </label>
          <button className="btn navy block" disabled={!text.trim()}>
            저장
          </button>
        </form>
        {edit && edit !== "new" && (
          <div className="sheet-extra">
            <ConfirmButton
              className="btn ghost block"
              confirm="한 번 더 누르면 지워요"
              onConfirm={() => {
                run((x) => ({ ...x, rules: x.rules.filter((r) => r.id !== edit.id) }), "약속을 지웠어요");
                setEdit(null);
              }}
            >
              이 약속 지우기
            </ConfirmButton>
          </div>
        )}
      </Sheet>
    </>
  );
}

function Backup() {
  const file = useRef<HTMLInputElement>(null);
  const family = useSync().phase !== "off";
  return (
    <>
      <p className="p-note">{family ? "가족 기록에 연결돼 있어 서버에도 저장돼요. 그래도 가끔 파일로 받아 두세요. 가져온 백업은 가족 기록 전체를 바꿔요." : "기록은 이 휴대폰의 브라우저에만 있어요. 브라우저 기록을 지우면 함께 사라지니 가끔 파일로 받아 두세요."}</p>
      <section className="card stack">
        <button className="btn navy block" onClick={exportJson}>
          백업 파일 받기
        </button>
        <button className="btn ghost block" onClick={() => file.current?.click()}>
          백업 파일에서 가져오기
        </button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            try {
              importJson(await f.text());
              toast("백업에서 가져왔어요. 가져오기 전 기록도 이 기기에 한 벌 남겼어요.");
            } catch (err) {
              toast(err instanceof RuleError ? err.message : "가져오지 못했어요. 파일을 확인해 주세요.", "error");
            }
          }}
        />
      </section>
      <section className="card stack">
        <p className="p-note in-card">모든 기록을 지우고 처음 여는 안내부터 다시 시작해요. 지우기 전 기록은 이 기기에 한 벌 남겨요.{family && " 가족 기록에 연결된 다른 휴대폰에서도 지워져요."}</p>
        <ConfirmButton
          className="btn ghost block"
          confirm="한 번 더 누르면 모두 지우고 다시 시작해요"
          onConfirm={() => {
            keepCopy("reset");
            setState(freshState());
            location.hash = "";
          }}
        >
          처음부터 다시 시작하기
        </ConfirmButton>
      </section>
    </>
  );
}
