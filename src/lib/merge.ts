// 같은 기록을 두 기기가 따로 바꿨을 때 합친다(3방향 병합).
// base = 마지막으로 서버와 맞춘 기록, mine = 이 기기에서 바꾼 기록, theirs = 지금 서버 기록.
// 쓰는 곳: 인터넷이 끊긴 채 앱을 닫았다가 다시 열었을 때(그 사이 바꾼 동작을 다시 할 수 없어 결과끼리 합친다).
// 앱이 열려 있는 동안의 충돌은 동작을 서버 기록 위에 다시 해서 푼다(store.ts) — 별 잔액 같은 규칙을 지키기 위해서다.

type J = unknown;

const isObj = (v: J): v is Record<string, J> => typeof v === "object" && v !== null && !Array.isArray(v);
const hasIds = (a: J): a is { id: string }[] => Array.isArray(a) && a.length > 0 && a.every((x) => isObj(x) && typeof x.id === "string");

export function same(a: J, b: J): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (isObj(a) && isObj(b)) {
    const ka = Object.keys(a).filter((k) => a[k] !== undefined);
    const kb = Object.keys(b).filter((k) => b[k] !== undefined);
    return ka.length === kb.length && ka.every((k) => same(a[k], b[k]));
  }
  return false;
}

function mergeById(base: { id: string }[], mine: { id: string }[], theirs: { id: string }[]) {
  const byId = (xs: { id: string }[]) => new Map(xs.map((x) => [x.id, x] as const));
  const b = byId(base), m = byId(mine), t = byId(theirs);
  const out: J[] = [];
  const pick = (id: string) => {
    const bi = b.get(id), mi = m.get(id), ti = t.get(id);
    if (mi && ti) return merge3(bi, mi, ti);
    if (mi) return bi && same(mi, bi) ? undefined : mi; // 서버에서 지웠고 이 기기는 안 바꿈 → 지움
    if (ti) return bi && same(ti, bi) ? undefined : ti; // 이 기기에서 지웠고 서버는 안 바꿈 → 지움
    return undefined;
  };
  // 순서: 서버 순서를 따르고, 이 기기에서 새로 생긴 것은 뒤에 붙인다.
  for (const x of theirs) {
    const v = pick(x.id);
    if (v !== undefined) out.push(v);
  }
  for (const x of mine) {
    if (t.has(x.id)) continue;
    const v = pick(x.id);
    if (v !== undefined) out.push(v);
  }
  return out;
}

export function merge3(base: J, mine: J, theirs: J): J {
  if (same(mine, base)) return theirs;
  if (same(theirs, base)) return mine;
  if (same(mine, theirs)) return mine;
  if ((hasIds(mine) || hasIds(theirs) || hasIds(base)) && [base, mine, theirs].every((x) => x === undefined || Array.isArray(x)))
    return mergeById((base as { id: string }[]) ?? [], (mine as { id: string }[]) ?? [], (theirs as { id: string }[]) ?? []);
  if (isObj(mine) && isObj(theirs)) {
    const b = isObj(base) ? base : {};
    const out: Record<string, J> = {};
    for (const k of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
      const v = merge3(b[k], mine[k], theirs[k]);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  return mine; // 같은 값을 양쪽이 다르게 바꿨으면 이 기기 쪽
}
