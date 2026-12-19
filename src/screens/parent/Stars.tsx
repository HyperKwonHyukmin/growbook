import { useState } from "react";
import { PencilLine } from "lucide-react";
import { givePenalty, givePraise } from "../../actions";
import { dayKey } from "../../lib/date";
import { balanceOf, uid } from "../../lib/logic";
import { run, useStore } from "../../lib/store";
import type { Go } from "../../routes";
import { Empty, Seg, Sheet, StarIcon, Stepper } from "../../ui";
import { TxList } from "./TxList";

type Mode = "praise" | "penalty";

export function Stars({ go }: { go: Go }) {
  const s = useStore();
  const [mode, setMode] = useState<Mode>("praise");
  const [note, setNote] = useState("");
  const [ask, setAsk] = useState<{ label: string; points: number } | null>(null);
  const [memo, setMemo] = useState("");
  const [custom, setCustom] = useState(false);
  const [cLabel, setCLabel] = useState("");
  const [cPoints, setCPoints] = useState(2);
  const [cKeep, setCKeep] = useState(false);
  const bal = balanceOf(s);
  const today = dayKey();
  const todays = s.tx.filter((t) => dayKey(t.at) === today && (t.kind === "praise" || t.kind === "penalty"));
  const items = mode === "praise" ? s.praiseItems : s.penaltyItems;
  const max = mode === "praise" ? 50 : 10;

  const tap = (label: string, points: number) => {
    if (mode === "praise") {
      if (givePraise(label, points, note)) setNote("");
    } else {
      setMemo("");
      setAsk({ label, points });
    }
  };

  const submitCustom = () => {
    const label = cLabel.trim();
    if (!label) return;
    if (cKeep) run((x) => (mode === "praise" ? { ...x, praiseItems: [...x.praiseItems, { id: uid(), label, points: cPoints }] } : { ...x, penaltyItems: [...x.penaltyItems, { id: uid(), label, points: cPoints }] }));
    setCustom(false);
    tap(label, cPoints);
    setCLabel("");
    setCKeep(false);
  };

  return (
    <div className="p-page">
      <Seg label="줄 것" value={mode} onChange={(m) => { setMode(m); setCPoints(2); }} items={[["praise", "칭찬"], ["penalty", "벌점"]]} />

      {mode === "praise" ? (
        <label className="field-row">
          <span>같이 전할 한마디 (선택)</span>
          <input className="field" value={note} onChange={(e) => setNote(e.target.value)} maxLength={60} placeholder="파트너가 아이에게 전해요" enterKeyHint="done" />
        </label>
      ) : (
        <p className="p-note">모은 별만 줄어요. 0개 아래로는 내려가지 않고, 파트너는 작아지지 않아요.</p>
      )}

      <section className="card">
        <header className="card-head">
          <h2>{mode === "praise" ? "칭찬 항목" : "벌점 항목"}</h2>
          <button className="link" onClick={() => go("parent/settings")}>
            항목 고치기
          </button>
        </header>
        {items.length === 0 ? (
          <Empty>{mode === "praise" ? "칭찬 항목이 없어요. 설정에서 추가하거나 아래에서 직접 적어 주세요." : "벌점 항목이 없어요. 설정에서 추가하거나 아래에서 직접 적어 주세요."}</Empty>
        ) : (
          <ul className="items">
            {items.map((it) => (
              <li key={it.id}>
                <button onClick={() => tap(it.label, it.points)}>
                  <span>{it.label}</span>
                  <span className={"pts " + mode}>
                    <StarIcon size={15} /> {mode === "praise" ? "+" : "−"}
                    {it.points}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <button className="btn ghost block" onClick={() => setCustom(true)}>
          <PencilLine size={18} aria-hidden /> 직접 적어서 주기
        </button>
      </section>

      <section className="card">
        <header className="card-head">
          <h2>오늘 준 것</h2>
          <span className="p-bal-inline">
            모은 별 <StarIcon size={15} /> {bal}
          </span>
        </header>
        <TxList list={todays} empty="오늘은 아직 준 것이 없어요." />
      </section>

      <Sheet open={custom} onClose={() => setCustom(false)} title={mode === "praise" ? "칭찬 직접 적기" : "벌점 직접 적기"}>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            submitCustom();
          }}
        >
          <label className="field-row">
            <span>무엇에 대한 것인가요?</span>
            <input className="field" value={cLabel} onChange={(e) => setCLabel(e.target.value)} maxLength={30} placeholder={mode === "praise" ? "예: 동생 책 읽어 주기" : "예: 식탁에서 장난치기"} autoFocus enterKeyHint="done" />
          </label>
          <div className="field-row">
            <span>{mode === "praise" ? "줄 별" : "뺄 별"}</span>
            <Stepper label={mode === "praise" ? "줄 별" : "뺄 별"} value={Math.min(cPoints, max)} min={1} max={max} onChange={setCPoints} />
          </div>
          <label className="check">
            <input type="checkbox" checked={cKeep} onChange={(e) => setCKeep(e.target.checked)} />
            <span>다음에도 쓰게 항목으로 저장</span>
          </label>
          <button className="btn navy block" disabled={!cLabel.trim()}>
            {mode === "praise" ? "별 " + Math.min(cPoints, max) + "개 주기" : "다음"}
          </button>
        </form>
      </Sheet>

      <Sheet open={!!ask} onClose={() => setAsk(null)} title={ask ? "별 " + ask.points + "개를 뺄까요?" : ""}>
        {ask && (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              givePenalty(ask.label, ask.points, memo);
              setAsk(null);
            }}
          >
            <p className="ask-label">{ask.label}</p>
            <p className="hint">
              {bal >= ask.points
                ? "모은 별 " + bal + "개에서 " + ask.points + "개가 빠져요. 파트너는 작아지지 않아요."
                : bal > 0
                  ? "모은 별이 " + bal + "개라서 " + bal + "개만 빠져요."
                  : "모은 별이 없어서 기록만 남아요."}
            </p>
            <label className="field-row">
              <span>메모 (선택) · 30일 뒤 지워져요</span>
              <input className="field" value={memo} onChange={(e) => setMemo(e.target.value)} maxLength={60} placeholder="어떤 일이었나요?" enterKeyHint="done" />
            </label>
            <div className="row">
              <button type="button" className="btn ghost" onClick={() => setAsk(null)}>
                그만두기
              </button>
              <button className="btn navy grow">{bal > 0 ? "별 " + Math.min(ask.points, bal) + "개 빼기" : "기록만 남기기"}</button>
            </div>
          </form>
        )}
      </Sheet>
    </div>
  );
}
