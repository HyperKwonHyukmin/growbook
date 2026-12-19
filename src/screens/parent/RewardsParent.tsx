import { redeem } from "../../actions";
import { dayLabel, dayKey, nowIso } from "../../lib/date";
import { balanceOf, cancelPurchase, givePurchase } from "../../lib/logic";
import { run, useStore } from "../../lib/store";
import type { Go } from "../../routes";
import { Empty, RewardIcon, StarIcon } from "../../ui";

export function RewardsParent({ go }: { go: Go }) {
  const s = useStore();
  const bal = balanceOf(s);
  const pending = s.purchases.filter((p) => p.status === "pending");
  const given = s.purchases.filter((p) => p.status === "given").slice(-5).reverse();
  const rewards = [...s.rewards].sort((a, b) => a.cost - b.cost);

  return (
    <div className="p-page">
      {pending.length > 0 && (
        <section className="card accent">
          <header className="card-head">
            <h2>아직 안 준 보상</h2>
          </header>
          <ul className="pending">
            {pending.map((p) => (
              <li key={p.id}>
                <span className="reward-ico">
                  <RewardIcon icon={p.icon} size={24} />
                </span>
                <div className="grow">
                  <b>{p.name}</b>
                  <small>
                    {dayLabel(dayKey(p.at))}에 별 {p.cost}개로 바꿈
                  </small>
                </div>
                <button className="btn ghost small" onClick={() => run((x) => cancelPurchase(x, nowIso(), p.id), "취소하고 별 " + p.cost + "개를 돌려줬어요")}>
                  취소
                </button>
                <button className="btn navy small" onClick={() => run((x) => givePurchase(x, nowIso(), p.id), "‘" + p.name + "’ 줬어요")}>
                  줬어요
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        <header className="card-head">
          <h2>보상으로 바꿔 주기</h2>
          <button className="link" onClick={() => go("parent/settings")}>
            보상 고치기
          </button>
        </header>
        {rewards.length === 0 ? (
          <Empty>보상이 없어요. 설정에서 아이와 함께 정해 주세요.</Empty>
        ) : (
          <ul className="rewards-p">
            {rewards.map((r) => {
              const short = r.cost - bal;
              return (
                <li key={r.id}>
                  <span className="reward-ico">
                    <RewardIcon icon={r.icon} size={24} />
                  </span>
                  <div className="grow">
                    <b>
                      {r.name}
                      {r.id === s.goalRewardId && <em className="goal-tag">아이의 목표</em>}
                    </b>
                    <small>
                      <StarIcon size={13} /> {r.cost}
                      {short > 0 && " · " + short + "개 모자라요"}
                    </small>
                  </div>
                  <button className="btn yellow small" disabled={short > 0} onClick={() => redeem(r.id)}>
                    바꿔 주기
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {given.length > 0 && (
        <section className="card">
          <header className="card-head">
            <h2>최근에 준 보상</h2>
          </header>
          <ul className="given">
            {given.map((p) => (
              <li key={p.id}>
                <span>{p.name}</span>
                <small>{dayLabel(dayKey(p.doneAt ?? p.at))}</small>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
