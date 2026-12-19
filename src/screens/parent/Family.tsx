import { useEffect, useMemo, useState } from "react";
import qrcode from "qrcode-generator";
import { RuleError } from "../../lib/logic";
import { createFamily, downloadBackup, joinFamily, joinLink, leaveFamily, listBackups, pull, toast, useSync, type SyncStatus } from "../../lib/store";
import { ConfirmButton, Sheet } from "../../ui";

const errText = (e: unknown) => (e instanceof RuleError ? e.message : "잘 되지 않았어요. 잠시 뒤 다시 해 주세요.");

export function statusText(s: SyncStatus) {
  if (s.phase === "saving") return "가족 기록에 올리는 중…";
  if (s.phase === "offline") return "인터넷 연결을 기다리는 중이에요. 이 기기에 먼저 저장하고, 연결되면 올려요.";
  if (s.phase === "error") return s.msg ?? "가족 기록과 맞추지 못했어요.";
  if (!s.at) return "가족 기록에 연결돼 있어요.";
  const sec = Math.round((Date.now() - s.at) / 1000);
  return "가족 기록과 맞췄어요 · " + (sec < 60 ? "방금" : Math.round(sec / 60) + "분 전");
}

/** 글자를 QR 그림(SVG)으로. 흰 여백을 둘러 휴대폰 카메라가 잘 읽게 한다. */
export function Qr({ text, size = 232 }: { text: string; size?: number }) {
  const path = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += "M" + (c + 4) + " " + (r + 4) + "h1v1h-1z";
    return { d, n: n + 8 };
  }, [text]);
  return (
    <svg className="qr" width={size} height={size} viewBox={"0 0 " + path.n + " " + path.n} role="img" aria-label="연결 QR" shapeRendering="crispEdges">
      <rect width={path.n} height={path.n} fill="#fff" />
      <path d={path.d} fill="#14213d" />
    </svg>
  );
}

/** 받은 연결 주소를 붙여 넣어 가족 기록에 연결(처음 안내와 설정에서 같이 쓴다). */
export function JoinByLink({ onDone }: { onDone?: () => void }) {
  const [v, setV] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!v.trim() || busy) return;
        setBusy(true);
        try {
          await joinFamily(v);
          toast("가족 기록에 연결했어요");
          setV("");
          onDone?.();
        } catch (err) {
          toast(errText(err), "error");
        } finally {
          setBusy(false);
        }
      }}
    >
      <input className="field" value={v} onChange={(e) => setV(e.target.value)} placeholder="https://…#join=…" aria-label="연결 주소" autoComplete="off" enterKeyHint="go" />
      <button className="btn navy block" disabled={!v.trim() || busy}>
        {busy ? "연결하는 중…" : "이 주소로 연결하기"}
      </button>
    </form>
  );
}

export function Family() {
  const sync = useSync();
  const [busy, setBusy] = useState(false);
  const [share, setShare] = useState(false);
  const [backups, setBackups] = useState<{ day: string; version: number }[] | null>(null);
  const on = sync.phase !== "off";
  const [, tick] = useState(0);
  useEffect(() => {
    if (!on) return;
    pull();
    const t = setInterval(() => tick((x) => x + 1), 20_000); // '몇 분 전' 글자 새로 고침
    return () => clearInterval(t);
  }, [on]);

  if (!on)
    return (
      <>
        <p className="p-note">지금은 기록이 이 휴대폰에만 있어요. 가족 기록을 만들면 엄마 휴대폰과 아빠 휴대폰이 같은 칭찬판을 함께 써요.</p>
        <section className="card stack">
          <header className="card-head">
            <h2>처음 쓰는 휴대폰이라면</h2>
          </header>
          <p className="p-note in-card">이 휴대폰의 지금 기록으로 가족 기록을 만들어요. 다른 휴대폰은 여기서 띄우는 QR을 찍어 연결해요.</p>
          <button
            className="btn navy block"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await createFamily();
                toast("가족 기록을 만들었어요");
                setShare(true);
              } catch (err) {
                toast(errText(err), "error");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "만드는 중…" : "가족 기록 만들기"}
          </button>
        </section>
        <section className="card stack">
          <header className="card-head">
            <h2>다른 휴대폰에서 이미 만들었다면</h2>
          </header>
          <p className="p-note in-card">그 휴대폰의 엄마 아빠 → 설정 → 가족에 뜨는 QR을 이 휴대폰 카메라로 찍으세요. 홈 화면에 추가한 앱이라면 그 휴대폰에서 '연결 주소 복사'로 받은 주소를 아래에 붙여 넣으세요. 이 휴대폰의 지금 기록은 가족 기록으로 바뀌어요(지금 기록은 한 벌 남겨 둬요).</p>
          <JoinByLink />
        </section>
        <ShareSheet open={share} onClose={() => setShare(false)} />
      </>
    );

  return (
    <>
      <section className="card stack">
        <header className="card-head">
          <h2>가족 기록</h2>
        </header>
        <p className={"sync-line " + sync.phase} role="status">
          {statusText(sync)}
        </p>
        <button className="btn navy block" onClick={() => setShare(true)}>
          다른 휴대폰 연결하기
        </button>
      </section>
      <section className="card stack">
        <header className="card-head">
          <h2>서버 백업</h2>
        </header>
        <p className="p-note in-card">하루에 한 번, 그날 처음 바뀌기 전 기록을 서버에 남겨요(14일치). 받은 파일은 설정 → 백업 → '백업 파일에서 가져오기'로 되살려요.</p>
        {backups === null ? (
          <button
            className="btn ghost block"
            onClick={async () => {
              try {
                setBackups(await listBackups());
              } catch (err) {
                toast(errText(err), "error");
              }
            }}
          >
            백업 목록 보기
          </button>
        ) : backups.length === 0 ? (
          <p className="p-note in-card">아직 남은 백업이 없어요. 내일부터 하루 한 벌씩 생겨요.</p>
        ) : (
          <ul className="rows">
            {backups.map((b) => (
              <li key={b.day}>
                <button onClick={() => downloadBackup(b.day).catch((err) => toast(errText(err), "error"))}>
                  <span className="grow">
                    <b>{b.day}</b>
                    <small>그날 처음 바뀌기 전 기록</small>
                  </span>
                  <span className="edit-cue">받기</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="card stack">
        <p className="p-note in-card">이 휴대폰만 가족 기록에서 빼요. 이 휴대폰에는 지금 기록이 그대로 남고, 다른 휴대폰과 더는 함께 바뀌지 않아요.</p>
        <ConfirmButton className="btn ghost block" confirm="한 번 더 누르면 이 휴대폰의 연결을 끊어요" onConfirm={() => (leaveFamily(), toast("이 휴대폰의 연결을 끊었어요"))}>
          이 휴대폰 연결 끊기
        </ConfirmButton>
      </section>
      <ShareSheet open={share} onClose={() => setShare(false)} />
    </>
  );
}

function ShareSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const link = open ? joinLink() : "";
  return (
    <Sheet open={open && !!link} onClose={onClose} title="다른 휴대폰 연결하기">
      <div className="stack center">
        <p className="hint">다른 휴대폰의 카메라로 찍으면 같은 칭찬판이 열려요.</p>
        <Qr text={link} />
        <button
          className="btn ghost block"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              toast("연결 주소를 복사했어요. 가족에게만 보내 주세요.");
            } catch {
              toast("복사하지 못했어요. QR을 찍어 주세요.", "error");
            }
          }}
        >
          연결 주소 복사
        </button>
        <p className="p-note in-card">이 QR과 주소가 있으면 누구나 기록을 보고 바꿀 수 있어요. 가족에게만 보여 주세요.</p>
      </div>
    </Sheet>
  );
}
