// 검색 최적화 공용 규칙 — 편집기(브라우저)와 저장 액션(서버)이 같은 계산을 쓴다.
// 'server-only'를 붙이지 않는다: 클라이언트 편집기에서도 미리보기에 쓴다.

export const SITE = 'https://successinside.kr';
/** app/layout.tsx의 title.template과 같아야 한다 — 검색 결과에 실제로 붙는 꼬리. */
export const TITLE_SUFFIX = ' | 성공인사이드';

/**
 * 사이트 공통 공유 이미지 — scripts/og-image.mjs로 만든다.
 * 그림을 다시 만들면 v를 올린다. 주소가 같으면 카카오톡·페이스북·Cloudflare가 옛 그림을 계속 준다.
 */
export const OG_IMAGE = '/og.jpg?v=2';
/** 이미지 속 헤드라인 그대로 — 대체 텍스트는 그림이 말하는 것을 옮긴다. */
export const OG_ALT = '전국의 사장님들의 노하우를 성공인사이드에서 확인 가능합니다.';

/** 구글은 약 600px, 네이버는 한글 30자 안팎에서 제목을 자른다. 한글 30자 ≈ 폭 60. */
export const TITLE_MAX = 60;
/** 설명은 폭 80~160 (한글 40~80자). 너무 짧으면 검색엔진이 본문을 임의로 뽑는다. */
export const DESC_MIN = 80;
export const DESC_MAX = 160;

/**
 * 제목 끝에 사람이 적어 넣은 사이트명을 뗀다 — "… | 성공인사이드", "…｜성공인사이드", "… - 성공인사이드".
 * 꼬리는 layout의 title.template이 붙이므로, 적어 두면 검색 결과에 두 번 나온다.
 */
/** 제목의 흔한 입력 실수 — 쉼표·마침표 앞 띄어쓰기('창업 , 15억'), 겹친 공백 — 를 화면에 내기 전에 다듬는다.
 *  DB 원문은 그대로 두고 보여 줄 때만. 한국어 문장부호 앞에는 띄어쓰기가 오지 않는다. */
export function tidyTitle(title: string): string {
  return title.replace(/\s+([,.!?])/g, '$1').replace(/\s{2,}/g, ' ').trim();
}

export function stripSiteName(title: string): string {
  let t = title.trim();
  for (;;) {
    const next = t.replace(/\s*[|｜\-–—·:]\s*성공\s*인사이드\s*$/i, '').trim();
    if (next === t) return t;
    t = next;
  }
}

/** 검색 결과처럼 폭 기준으로 자르고 말줄임표를 붙인다. */
export function clipWidth(s: string, max: number): string {
  if (textWidth(s) <= max) return s;
  let out = '';
  for (const ch of s) {
    if (textWidth(out + ch) > max - 2) break;
    out += ch;
  }
  return out.trimEnd() + '…';
}

/**
 * 검색 결과에 실제로 나갈 제목. 브랜드 꼬리(' | 성공인사이드')까지 붙여도 한도 안이면 붙이고,
 * 넘치면 꼬리를 뗀다 — 어차피 잘려 안 보일 꼬리 대신 글 제목을 한 글자라도 더 보이게.
 */
export function serpTitle(title: string): { text: string; suffixed: boolean } {
  const t = title.trim();
  return textWidth(t + TITLE_SUFFIX) <= TITLE_MAX ? { text: t + TITLE_SUFFIX, suffixed: true } : { text: t, suffixed: false };
}

/**
 * 검색 결과 설명을 한도 안으로. 길면 한도 안의 마지막 문장 끝에서 자르고, 문장 끝이 너무 앞이면
 * 마지막 띄어쓰기에서 자르고 말줄임표. 검색엔진이 단어 중간에서 자르는 것보다 낫다.
 */
export function fitDescription(desc: string, max = DESC_MAX): string {
  const d = desc.replace(/\s+/g, ' ').trim();
  if (textWidth(d) <= max) return d;
  let cut = '', lastSentence = '', lastSpace = '';
  for (const ch of d) {
    if (textWidth(cut + ch) > max) break;
    cut += ch;
    if (/[.!?。]/.test(ch)) lastSentence = cut;
    if (ch === ' ') lastSpace = cut;
  }
  if (lastSentence && textWidth(lastSentence) >= DESC_MIN) return lastSentence.trim();
  const base = (lastSpace || cut).trimEnd().replace(/[,·…\-–—:;]+$/, '');
  return clipWidth(base + '…', max);
}

export function slugify(input: string, fallback = ''): string {
  const s = input.trim().toLowerCase()
    .replace(/[^a-z0-9가-힣\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  return s || fallback;
}

/** "a, b ,c" → ['a','b','c'] — 중복 제거, 최대 10개, 각 40자. 첫 번째가 핵심 키워드. */
export function parseKeywords(raw: string): string[] {
  const out: string[] = [];
  for (const k of raw.split(/[,\n]/)) {
    const t = k.trim().slice(0, 40);
    if (t && !out.includes(t)) out.push(t);
    if (out.length >= 10) break;
  }
  return out;
}

/**
 * 하위 페이지 메타데이터. Next.js는 자식이 openGraph를 정의하면 부모 것을 통째로 갈아치우므로,
 * og:image·siteName·locale이 조용히 사라진다. 여기서 기본값을 함께 얹어 그 구멍을 막는다.
 */
export function pageMeta(o: { path: string; title: string; description: string; keywords?: string[] }) {
  const full = `${o.title}${TITLE_SUFFIX}`;
  return {
    title: o.title,
    description: o.description,
    ...(o.keywords ? { keywords: o.keywords } : {}),
    alternates: { canonical: o.path },
    openGraph: {
      type: 'website' as const,
      siteName: '성공인사이드',
      locale: 'ko_KR',
      url: o.path,
      title: full,
      description: o.description,
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: OG_ALT }],
    },
    twitter: { card: 'summary_large_image' as const, title: full, description: o.description, images: [OG_IMAGE] },
  };
}

/** 검색 결과에서 차지하는 폭. 한글·한자 등 전각 글자는 2, 나머지는 1로 센다. */
export function textWidth(s: string): number {
  let w = 0;
  for (const ch of s) w += /[ᄀ-ᇿ　-鿿가-힯＀-￯]/.test(ch) ? 2 : 1;
  return w;
}
