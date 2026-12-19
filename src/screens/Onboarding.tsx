import { useState } from "react";
import { nowIso } from "../lib/date";
import { monName, STARTERS } from "../lib/pokemon";
import { hashPin, markUnlocked, run } from "../lib/store";
import { PokeImg, Sheet } from "../ui";
import { JoinByLink } from "./parent/Family";
import { MonPicker } from "./parent/pickers";

/** 처음 열었을 때: 이름 → 첫 친구 → 부모 비밀번호(건너뛸 수 있음). */
export function Onboarding() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [pick, setPick] = useState<number | null>(null);
  const [pin, setPin] = useState("");
  const [more, setMore] = useState(false);
  const [join, setJoin] = useState(false);
  const starters = pick && !STARTERS.includes(pick) ? [pick, ...STARTERS] : STARTERS;

  const finish = async (withPin: boolean) => {
    const pinHash = withPin ? await hashPin(pin) : null;
    if (withPin) markUnlocked();
    run((s) => ({ ...s, onboarded: true, childName: name.trim(), partner: { baseId: pick!, picks: {}, since: nowIso() }, pinHash }));
  };

  return (
    <div className="onboard">
      <p className="onboard-step" aria-label={"3단계 가운데 " + (step + 1) + "단계"}>
        {[0, 1, 2].map((i) => (
          <i key={i} className={i <= step ? "on" : ""} />
        ))}
      </p>

      {step === 0 && (
        <form
          className="onboard-card"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) setStep(1);
          }}
        >
          <h1>칭찬판의 주인은 누구인가요?</h1>
          <p>아이 이름을 적어 주세요.</p>
          <input className="field big" value={name} onChange={(e) => setName(e.target.value)} maxLength={10} placeholder="이름" aria-label="아이 이름" autoFocus enterKeyHint="next" />
          <button className="btn yellow block" disabled={!name.trim()}>
            다음
          </button>
          <button type="button" className="btn ghost-on-blue block" onClick={() => setJoin(true)}>
            다른 휴대폰에서 이미 쓰고 있어요
          </button>
        </form>
      )}

      {step === 1 && (
        <div className="onboard-card">
          <h1>첫 친구를 골라요</h1>
          <p>아이와 함께 골라 주세요. 알에서 시작해서 칭찬 별을 받을수록 자라요.</p>
          <div className="starter-grid">
            {starters.map((id) => (
              <button key={id} className={"starter" + (pick === id ? " on" : "")} aria-pressed={pick === id} onClick={() => setPick(id)}>
                <PokeImg id={id} size={76} sticker={pick === id} />
                <span>{monName(id)}</span>
              </button>
            ))}
            <button className="starter other" onClick={() => setMore(true)}>
              <span className="mystery" style={{ width: 76, height: 76, fontSize: 34 }} aria-hidden>
                ?
              </span>
              <span>다른 친구</span>
            </button>
          </div>
          <div className="row">
            <button className="btn ghost-on-blue" onClick={() => setStep(0)}>
              이전
            </button>
            <button className="btn yellow grow" disabled={!pick} onClick={() => setStep(2)}>
              {pick ? monName(pick) + " 알 받기" : "하나를 골라 주세요"}
            </button>
          </div>
          <MonPicker open={more} onClose={() => setMore(false)} onPick={setPick} title="다른 친구 찾기" />
        </div>
      )}

      {step === 2 && (
        <form
          className="onboard-card"
          onSubmit={(e) => {
            e.preventDefault();
            if (pin.length === 4) finish(true);
          }}
        >
          <h1>엄마 아빠 비밀번호</h1>
          <p>별을 주고 빼는 곳은 엄마 아빠만 들어가요. 숫자 네 자리를 정해 주세요.</p>
          <input className="field big pin" type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="••••" aria-label="비밀번호 네 자리" autoFocus />
          <button className="btn yellow block" disabled={pin.length !== 4}>
            이 번호로 시작하기
          </button>
          <div className="row">
            <button type="button" className="btn ghost-on-blue" onClick={() => setStep(1)}>
              이전
            </button>
            <button type="button" className="btn ghost-on-blue grow" onClick={() => finish(false)}>
              비밀번호 없이 시작하기
            </button>
          </div>
        </form>
      )}
      <Sheet open={join} onClose={() => setJoin(false)} title="가족 칭찬판에 연결하기">
        <p className="hint">이미 쓰는 휴대폰의 엄마 아빠 → 설정 → 가족에서 '다른 휴대폰 연결하기'를 누르고, 뜬 QR을 이 휴대폰 카메라로 찍으세요. 홈 화면에 추가한 앱이라면 그 휴대폰에서 '연결 주소 복사'로 받은 주소를 붙여 넣으세요.</p>
        <JoinByLink onDone={() => setJoin(false)} />
      </Sheet>
    </div>
  );
}
