// pocketDogam 캐시(PokeAPI 원본)에서 이름·타입·진화 관계만 뽑아 src/data/pokemon.json 을 만든다.
// 그림은 넣지 않는다: 이 사이트는 공개 주소(GitHub Pages)라 그림 파일을 올리면 재배포가 된다.
// 화면은 PokeAPI 그림 저장소 주소를 직접 불러온다(src/lib/pokemon.ts).
// 실행: npm run pokemon   (캐시 위치를 바꾸려면 POKE_CACHE=경로)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = [process.env.POKE_CACHE, join(ROOT, "..", "pocketDogam", "cache")].find((p) => p && existsSync(p));
if (!CACHE) throw new Error("pocketDogam/cache 를 찾지 못했습니다. POKE_CACHE 로 경로를 알려 주세요.");

const idOf = (url) => Number(url.replace(/\/$/, "").split("/").pop());
const load = (kind, id) => JSON.parse(readFileSync(join(CACHE, kind, id + ".json"), "utf8"));

const rows = [];
for (let id = 1; id <= 1025; id++) {
  const sp = load("species", id);
  const pk = load("pokemon", id);
  const ko = sp.names.find((n) => n.language.name === "ko")?.name ?? sp.name;
  rows.push({
    id,
    ko,
    types: pk.types.map((t) => t.type.name),
    from: sp.evolves_from_species ? idOf(sp.evolves_from_species.url) : null,
    baby: sp.is_baby || undefined,
    rare: sp.is_legendary || sp.is_mythical || undefined,
  });
}
// 다음 진화(갈래 포함)를 거꾸로 채운다. 1025번 밖에서 오는 진화는 없다.
const byId = new Map(rows.map((r) => [r.id, r]));
for (const r of rows) if (r.from && byId.has(r.from)) (byId.get(r.from).to ??= []).push(r.id);

mkdirSync(join(ROOT, "src", "data"), { recursive: true });
writeFileSync(join(ROOT, "src", "data", "pokemon.json"), JSON.stringify(rows));
console.log(rows.length + "마리 →", "src/data/pokemon.json");
