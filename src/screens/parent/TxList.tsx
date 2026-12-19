import { cancelTx } from "../../actions";
import { timeText } from "../../lib/date";
import type { Tx } from "../../lib/types";
import { Empty } from "../../ui";

const sign = (n: number) => (n > 0 ? "+" + n : n < 0 ? "−" + -n : "0");

/** 별 기록 목록(새것이 위). 칭찬·벌점은 여기서 취소할 수 있다. 취소 거래 자체는 줄로 보이지 않고 원래 줄에 '취소함'으로 남는다. */
export function TxList({ list, empty }: { list: Tx[]; empty: string }) {
  const rows = list.filter((t) => t.kind !== "reverse").sort((a, b) => (a.at < b.at ? 1 : -1));
  if (rows.length === 0) return <Empty>{empty}</Empty>;
  return (
    <ul className="tx">
      {rows.map((t) => {
        const short = t.kind === "penalty" && (t.asked ?? 0) > -t.amount;
        return (
          <li key={t.id} className={(t.reversed ? "cancelled " : "") + "k-" + t.kind}>
            <time>{timeText(t.at)}</time>
            <div className="tx-main">
              <b>{t.kind === "purchase" ? "보상 · " + t.label : t.kind === "penalty" ? "벌점 · " + t.label : t.label}</b>
              {t.note && <small>{t.kind === "praise" ? "한마디: " : "메모: "}{t.note}</small>}
              {short && !t.reversed && <small>{t.amount === 0 ? "모은 별이 없어 기록만 남겼어요." : "모은 별이 모자라 " + -t.amount + "개만 빠졌어요."}</small>}
              {t.reversed && <small>취소함</small>}
            </div>
            <span className={"amt" + (t.amount > 0 ? " plus" : "")}>{sign(t.amount)}</span>
            {(t.kind === "praise" || t.kind === "penalty") && !t.reversed ? (
              <button className="link" onClick={() => cancelTx(t.id)} aria-label={t.label + " 취소"}>
                취소
              </button>
            ) : (
              <span className="link-gap" />
            )}
          </li>
        );
      })}
    </ul>
  );
}
