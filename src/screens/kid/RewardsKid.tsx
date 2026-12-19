import { balanceOf } from "../../lib/logic";
import { run, useStore } from "../../lib/store";
import type { Go } from "../../routes";
import { RewardIcon, StarIcon } from "../../ui";
import { KidHead } from "./parts";

export function RewardsKid({ go }: { go: Go }) {
  const s = useStore();
  const bal = balanceOf(s);
  const goal = s.rewards.find((r) => r.id === s.goalRewardId) ?? null;
  const pending = s.purchases.filter((p) => p.status === "pending");
  const rewards = [...s.rewards].sort((a, b) => a.cost - b.cost);
  // 목표까지 모은 별을 별 스티커로 센다(열 칸까지, 값이 크면 한 칸이 여러 개를 뜻한다).
  const have = goal ? Math.min(bal, goal.cost) : 0;
  const slots = goal ? Math.min(goal.cost, 10) : 0;
  const filled = goal ? Math.floor((have / goal.cost) * slots) : 0;
  const pick = (id: string) => run((x) => ({ ...x, goalRewardId: x.goalRewardId === id ? null : id }), s.goalRewardId === id ? "목표에서 내렸어요" : "내 목표로 정했어요!", { tone: "star" });

  return (
    <div className="kid-page">
      <KidHead title="보상" go={go} />

      <section className="board goal">
        {goal ? (
          <>
            <h2>내 목표</h2>
            <div className="goal-row">
              <span className="reward-ico big">
                <RewardIcon icon={goal.icon} size={40} />
              </span>
              <div>
                <p className="goal-name">{goal.name}</p>
                <p className="goal-left">{bal >= goal.cost ? "별이 다 모였어요! 엄마 아빠에게 말해요." : "별 " + (goal.cost - bal) + "개 더 모으면 돼요."}</p>
              </div>
            </div>
            <div className="tally" role="img" aria-label={"별 " + goal.cost + "개 가운데 " + have + "개 모았어요"}>
              {Array.from({ length: slots }, (_, i) => (
                <span key={i} className={i < filled ? "got" : ""}>
                  <StarIcon size={24} />
                </span>
              ))}
            </div>
            <p className="track-cap">
              별 {goal.cost}개 가운데 {have}개 모았어요.
            </p>
          </>
        ) : (
          <>
            <h2>갖고 싶은 것을 골라요</h2>
            <p className="board-note">아래에서 하나를 누르면 내 목표가 돼요.</p>
          </>
        )}
      </section>

      {pending.length > 0 && (
        <section className="board">
          <h2>곧 받을 거예요</h2>
          <ul className="soon">
            {pending.map((p) => (
              <li key={p.id}>
                <span className="reward-ico">
                  <RewardIcon icon={p.icon} size={26} />
                </span>
                {p.name}
              </li>
            ))}
          </ul>
        </section>
      )}

      <h2 className="on-blue-title">별로 바꿀 수 있는 것</h2>
      {rewards.length === 0 ? (
        <section className="board">
          <p className="board-note">아직 보상이 없어요. 엄마 아빠와 같이 정해요.</p>
        </section>
      ) : (
        <ul className="reward-grid">
          {rewards.map((r, i) => {
            const on = r.id === s.goalRewardId;
            const can = bal >= r.cost;
            return (
              <li key={r.id} className={"ticket" + (on ? " on" : "")} style={{ rotate: (i % 2 ? 0.9 : -0.9) + "deg" }}>
                {on && <span className="tag">내 목표</span>}
                <button className="reward" aria-pressed={on} onClick={() => pick(r.id)}>
                  <span className="reward-ico">
                    <RewardIcon icon={r.icon} size={30} />
                  </span>
                  <span className="reward-text">
                    <span className="reward-name">{r.name}</span>
                    {can && <span className="reward-can">별이 다 모였어요</span>}
                  </span>
                  <span className="cost">
                    <StarIcon size={20} />
                    {r.cost}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <p className="on-blue-note">보상은 엄마 아빠가 바꿔 줘요.</p>
    </div>
  );
}
