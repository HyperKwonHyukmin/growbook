/** 받침에 맞는 조사: josa("피카츄", "이/가") → "피카츄가", josa("토게틱", "으로/로") → "토게틱으로" */
export function josa(word: string, pair: "이/가" | "은/는" | "을/를" | "과/와" | "으로/로" | "아/야") {
  const [withB, without] = pair.split("/");
  const c = word.charCodeAt(word.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return word + without;
  const b = (c - 0xac00) % 28;
  if (pair === "으로/로" && b === 8) return word + "로"; // ㄹ 받침
  return word + (b ? withB : without);
}
