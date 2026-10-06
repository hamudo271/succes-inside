import 'server-only';
import { SITE } from './seo';

/**
 * IndexNow — 글이 생기거나 바뀌거나 사라졌을 때 검색엔진에 직접 알린다.
 * 네이버(2023년 7월부터)와 Bing이 받는다. 구글은 받지 않는다 — 구글은 사이트맵과 서치콘솔.
 *
 * 인증은 사이트에 올려 둔 키 파일 하나다: /<key>.txt 안에 키가 들어 있다.
 * 키는 공개돼도 되는 값이다(그 파일을 누구나 읽는다). 알림 자체는 어디서 보내도 된다.
 */
export const INDEXNOW_KEY = process.env.INDEXNOW_KEY || '3fc701777205aecd12b658eee2c5271b';
const KEY_LOCATION = `${SITE}/${INDEXNOW_KEY}.txt`;

const ENDPOINTS = [
  { name: 'naver', url: 'https://searchadvisor.naver.com/indexnow' },
  { name: 'indexnow', url: 'https://api.indexnow.org/indexnow' },   // Bing·Yandex 등이 공유
];

export type IndexNowResult = { ok: boolean; detail: string };

/** 주소 목록을 알린다. 실패해도 던지지 않는다 — 알림은 저장의 부속이지 조건이 아니다. */
export async function notifyIndexNow(urls: string[]): Promise<IndexNowResult> {
  const list = Array.from(new Set(urls.filter(u => u.startsWith(SITE))));
  if (!list.length) return { ok: true, detail: 'nothing' };
  const body = JSON.stringify({ host: new URL(SITE).host, key: INDEXNOW_KEY, keyLocation: KEY_LOCATION, urlList: list });
  const results = await Promise.allSettled(ENDPOINTS.map(async e => {
    const res = await fetch(e.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body,
      signal: AbortSignal.timeout(8_000),
    });
    // 200 = 받음, 202 = 받았고 키는 나중에 확인. 둘 다 성공.
    if (res.status !== 200 && res.status !== 202) throw new Error(`${e.name} ${res.status}`);
    return `${e.name} ${res.status}`;
  }));
  const okNaver = results[0]!.status === 'fulfilled';
  const detail = results.map(r => (r.status === 'fulfilled' ? r.value : `✗ ${(r.reason as Error).message}`)).join(', ');
  if (!okNaver) console.error('[indexnow] naver failed:', detail);
  return { ok: okNaver, detail };
}

/** 칼럼 한 편의 변화를 알린다 — 그 글과, 글 목록. 주소가 바뀌었으면 옛 주소도(이제 404라는 걸 알게). */
export function columnUrls(slug: string, oldSlug?: string | null): string[] {
  const urls = [`${SITE}/columns/${slug}`, `${SITE}/columns`];
  if (oldSlug && oldSlug !== slug) urls.push(`${SITE}/columns/${oldSlug}`);
  return urls;
}
