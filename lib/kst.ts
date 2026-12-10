/**
 * 날짜를 한국 시간으로 적는다.
 *
 * 서버(Railway)는 UTC로 돈다. getMonth()·getDate()를 그대로 쓰면 한국 시간 00:00~09:00에
 * 생긴 것은 하루 전 날짜로 찍힌다(오전에 발행한 칼럼이 어제 날짜로 보이고, CSV 시각이 9시간 이르다).
 * 화면·파일에 날짜를 적는 곳은 전부 여기를 거친다.
 */
type Parts = { y: string; m: string; d: string; hh: string; mm: string };

const FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function parts(input: Date | string): Parts {
  const p = Object.fromEntries(FMT.formatToParts(new Date(input)).map(x => [x.type, x.value]));
  return { y: p.year!, m: p.month!, d: p.day!, hh: p.hour!, mm: p.minute! };
}

/** 10월 23일 */
export const kstMonthDay = (v: Date | string) => { const p = parts(v); return `${Number(p.m)}월 ${Number(p.d)}일`; };
/** 2026.10.23 */
export const kstDot = (v: Date | string) => { const p = parts(v); return `${p.y}.${p.m}.${p.d}`; };
/** 2026.10.23 07:05 */
export const kstDotTime = (v: Date | string) => { const p = parts(v); return `${p.y}.${p.m}.${p.d} ${p.hh}:${p.mm}`; };
/** 2026-10-23 07:05 — 엑셀이 날짜로 읽는 모양 */
export const kstStamp = (v: Date | string) => { const p = parts(v); return `${p.y}-${p.m}-${p.d} ${p.hh}:${p.mm}`; };
