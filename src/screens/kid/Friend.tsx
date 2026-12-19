import { chooseBranch } from "../../actions";
import { dayKey, daysBetween } from "../../lib/date";
import { xpOf } from "../../lib/logic";
import { growthOf, monName } from "../../lib/pokemon";
import { useStore } from "../../lib/store";
import type { Go } from "../../routes";
import { PokeImg, StageArt, stageName } from "../../ui";
import { KidHead } from "./parts";

export function Friend({ go }: { go: Go }) {
  const s = useStore();
  if (!s.partner) return null;
  const xp = xpOf(s);
  const g = growthOf(s.partner, xp);
  const days = daysBetween(dayKey(s.partner.since), dayKey()) + 1;
  const graduated = s.habits.filter((h) => h.graduatedAt).sort((a, b) => (a.graduatedAt! < b.graduatedAt! ? 1 : -1));
  const choose = g.ready && g.next?.kind === "choose" ? g.next : null;

  return (
    <div className="kid-page">
      <KidHead title="내 친구" go={go} />

      <div className="friend-hero">
        <StageArt stage={g.current} size={210} sticker />
        <h2>{stageName(g.current, s.partner.name)}</h2>
        <p>함께한 지 {days}일째</p>
      </div>

      {choose && (
        <section className="board choose">
          <h2>어떤 모습으로 자랄까요?</h2>
          <p className="board-note">하나를 고르면 그 모습으로 자라요.</p>
          <div className="choose-grid">
            {choose.options.map((id) => (
              <button key={id} onClick={() => chooseBranch(choose.from, id)}>
                <PokeImg id={id} size={84} sticker />
                <span>{monName(id)}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="board">
        <h2>자라 온 길</h2>
        <ol className="stages">
          {g.stages.map((st, i) => (
            <li key={i} className={i <= g.index ? "got" : ""} aria-current={i === g.index ? "step" : undefined}>
              <StageArt stage={st} size={58} shadow={i > g.index} sticker={i <= g.index} />
              <span>{i <= g.index ? stageName(st).replace("빛나는 ", "빛나는\n") : "?"}</span>
            </li>
          ))}
        </ol>
        {g.next && !g.ready && g.nextAt !== null && <p className="track-cap">칭찬 별 {g.nextAt - xp}개를 더 받으면 자라요.</p>}
        {!g.next && <p className="track-cap">다 자랐어요. 빛나는 모습이에요!</p>}
      </section>

      <section className="board">
        <h2>졸업장</h2>
        {graduated.length === 0 ? (
          <p className="board-note">혼자서도 잘하게 된 일은 여기에 졸업장으로 남아요.</p>
        ) : (
          <ul className="diplomas">
            {graduated.map((h) => {
              const [, m, d] = h.graduatedAt!.split("-").map(Number);
              return (
                <li key={h.id}>
                  <span className="medal">
                    <PokeImg id={h.pokeId} size={64} sticker />
                  </span>
                  <b>{h.name}</b>
                  <small>
                    {m}월 {d}일 졸업
                  </small>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
