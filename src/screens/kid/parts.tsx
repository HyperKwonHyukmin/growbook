import { balanceOf } from "../../lib/logic";
import { useStore } from "../../lib/store";
import type { Go } from "../../routes";
import { StarIcon } from "../../ui";

/** 아이 화면 머리: 제목과 모은 별 배지. 배지를 누르면 보상으로 간다. */
export function KidHead({ title, go }: { title: string; go: Go }) {
  const s = useStore();
  const bal = balanceOf(s);
  return (
    <header className="kid-head">
      <h1>{title}</h1>
      <button className="star-badge" key={bal} onClick={() => go("reward")} aria-label={"모은 별 " + bal + "개. 보상 보기"}>
        <span className="star-num">{bal}</span>
        <span className="star-cap">
          <StarIcon size={15} /> 모은 별
        </span>
      </button>
    </header>
  );
}

/** 스티커마다 조금씩 다른 기울기(늘 같은 값이 나오게 id 로 정한다). */
export function tiltOf(id: string) {
  let n = 0;
  for (let i = 0; i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) % 997;
  const deg = 3 + (n % 5); // 3~7도: 손으로 붙인 듯 눈에 보이게 비뚤다
  return n % 2 ? -deg : deg;
}
