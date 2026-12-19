import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { allMons } from "../../lib/pokemon";
import { PokeImg, REWARD_ICONS, RewardIcon, Sheet } from "../../ui";

export function MonPicker({ open, onClose, onPick, title = "포켓몬 고르기" }: { open: boolean; onClose: () => void; onPick: (id: number) => void; title?: string }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const t = q.trim();
    if (!t) return allMons.slice(0, 60);
    const n = Number(t);
    return allMons.filter((m) => m.ko.includes(t) || m.id === n).slice(0, 60);
  }, [q]);
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <label className="search">
        <Search size={18} aria-hidden />
        <input placeholder="이름이나 번호" value={q} onChange={(e) => setQ(e.target.value)} aria-label="포켓몬 이름이나 번호" />
      </label>
      {list.length === 0 ? (
        <p className="empty">찾는 포켓몬이 없어요. 이름을 다시 확인해 주세요.</p>
      ) : (
        <div className="mon-grid">
          {list.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                onPick(m.id);
                onClose();
              }}
            >
              <PokeImg id={m.id} size={56} />
              <span>{m.ko}</span>
            </button>
          ))}
        </div>
      )}
    </Sheet>
  );
}

export function IconPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="icon-grid" role="group" aria-label="보상 그림">
      {Object.keys(REWARD_ICONS).map((k) => (
        <button key={k} type="button" className={value === k ? "on" : ""} aria-pressed={value === k} aria-label={k} onClick={() => onChange(k)}>
          <RewardIcon icon={k} size={24} />
        </button>
      ))}
    </div>
  );
}
