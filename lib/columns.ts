import 'server-only';
import { tryQuery } from './db';
import { getSessionUser } from './auth';
import { columns as staticColumns, type ColumnPost } from '../app/columns/data';
import { parseKeywords, stripSiteName, tidyTitle } from './seo';
import { kstMonthDay } from './kst';

export type { ColumnPost };

type Row = {
  slug: string; cat: string; title: string; excerpt: string; quote: string;
  author: string; role: string; read_min: number; featured: boolean;
  published_at: string | null; created_at: string; updated_at: string;
  seo_title: string; seo_desc: string; keywords: string;
  body: { intro?: string[]; sections?: { h: string; ps: string[] }[]; outro?: string };
};

const AVATAR = ['#d4550f', '#ff6b2c', '#c2865a', '#8a5a3b', '#57524b', '#e0824a', '#4a4540'];
/** 글쓴이 이름에서 항상 같은 아바타 색이 나오도록 고정 매핑 */
function colorFor(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR[h % AVATAR.length]!;
}

function toPost(r: Row): ColumnPost {
  const d = new Date(r.published_at ?? r.created_at);
  return {
    id: r.slug,
    cat: r.cat,
    title: tidyTitle(stripSiteName(r.title)),
    excerpt: r.excerpt,
    quote: r.quote,
    author: r.author,
    role: r.role,
    init: r.author.trim().slice(0, 1) || '·',
    color: colorFor(r.author),
    date: kstMonthDay(d),   // 서버는 UTC — 한국 오전에 발행한 글이 어제 날짜로 보이지 않게
    read: `${r.read_min}분`,
    featured: r.featured,
    intro: r.body?.intro ?? [],
    sections: r.body?.sections ?? [],
    outro: r.body?.outro ?? '',
    seoTitle: tidyTitle(stripSiteName(r.seo_title || '')) || undefined,
    seoDesc: r.seo_desc || undefined,
    keywords: parseKeywords(r.keywords ?? ''),
    publishedAt: r.published_at ? new Date(r.published_at).toISOString() : undefined,
    updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : undefined,
  };
}

const SELECT = `select slug, cat, title, excerpt, quote, author, role, read_min,
                       featured, published_at, created_at, updated_at,
                       seo_title, seo_desc, keywords, body
                  from columns`;

/** 공개된 칼럼 목록. DB가 없거나 글이 없으면 기존 정적 데이터를 그대로 쓴다. */
export async function getColumns(): Promise<ColumnPost[]> {
  const rows = await tryQuery<Row>(
    `${SELECT} where published = true
      order by featured desc, coalesce(published_at, created_at) desc, id desc`,
  );
  if (!rows || rows.length === 0) return staticColumns;
  return rows.map(toPost);
}

/** 발행일 최신순(같으면 주소순) — 목록의 '전체 칼럼'과 같은 차례. */
function byNewest(a: ColumnPost, b: ColumnPost): number {
  return (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '') || a.id.localeCompare(b.id);
}

/**
 * 상세 하단의 '이전 글 / 다음 글'. 목록 차례에서 바로 앞(더 최근)과 바로 뒤(더 지난) 한 편씩.
 * 다음 글만 눌러 가면 48편을 한 번씩 다 지나 가장 오래된 글에서 끝난다 — 몇 편 사이를 맴돌지 않는다.
 * 목록에 없는 글(발행 전 미리보기)이면 둘 다 null.
 */
export function neighbors(all: ColumnPost[], id: string): { newer: ColumnPost | null; older: ColumnPost | null } {
  const ordered = [...all].sort(byNewest);
  const i = ordered.findIndex(c => c.id === id);
  if (i < 0) return { newer: null, older: null };
  return { newer: ordered[i - 1] ?? null, older: ordered[i + 1] ?? null };
}

export async function getColumn(slug: string): Promise<ColumnPost | null> {
  const rows = await tryQuery<Row>(`${SELECT} where slug = $1 and published = true limit 1`, [slug]);
  if (rows && rows.length) return toPost(rows[0]!);
  if (rows && rows.length === 0) {
    // DB는 살아 있는데 이 슬러그가 없다. 진짜 글이 한 편이라도 있으면 자리표시 글은 404여야 한다 —
    // 목록에는 없는데 주소로는 열리는 글이 검색엔진에 색인되면 안 된다.
    const any = await tryQuery<{ n: number }>(`select count(*)::int as n from columns where published = true`);
    if (any && any[0]!.n > 0) return null;
  }
  return staticColumns.find(c => c.id === slug) ?? null;
}

/**
 * 발행 전 글 미리보기.
 * 로그인한 관리자에게만 돌려준다 — 주소를 아는 사람이 초안을 읽을 수 있으면 미리보기가 아니라 유출이다.
 * 공개된 글이 없을 때만 부르므로, 평소 방문에는 세션 조회가 일어나지 않는다.
 */
export async function getColumnPreview(slug: string): Promise<ColumnPost | null> {
  if (!await getSessionUser()) return null;
  const rows = await tryQuery<Row>(`${SELECT} where slug = $1 limit 1`, [slug]);
  return rows?.length ? toPost(rows[0]!) : null;
}

/** 관리자용 — 미공개 글까지 전부 */
export async function getAllColumnsForAdmin() {
  return (await tryQuery<Row & { id: number; published: boolean; updated_at: string }>(
    `select id, slug, cat, title, author, published, featured, updated_at, created_at, published_at
       from columns order by updated_at desc`,
  )) ?? [];
}

export async function getColumnForEdit(id: number) {
  const rows = await tryQuery<Row & { id: number; published: boolean }>(
    `select id, slug, cat, title, excerpt, quote, author, role, read_min,
            published, featured, seo_title, seo_desc, keywords, body, published_at, updated_at
       from columns where id = $1 limit 1`,
    [id],
  );
  return rows?.[0] ?? null;
}

/** 올린 사진 현황 — 전체와, 어떤 글 본문에도 없는 것. */
export async function getImageStats() {
  const rows = await tryQuery<{ total: number; total_bytes: number; unused: number; unused_bytes: number }>(
    `select count(*)::int as total, coalesce(sum(size), 0)::bigint as total_bytes,
            count(*) filter (where not used)::int as unused,
            coalesce(sum(size) filter (where not used), 0)::bigint as unused_bytes
       from (select i.size,
                    exists (select 1 from columns c where c.body::text like '%/img/' || i.key || '.webp%') as used
               from images i) t`,
  );
  const r = rows?.[0];
  return { total: r?.total ?? 0, totalBytes: Number(r?.total_bytes ?? 0), unused: r?.unused ?? 0, unusedBytes: Number(r?.unused_bytes ?? 0) };
}

/* ─────────── 관리자: 출연 신청·구독 현황 ─────────── */

export type ApplicationRow = {
  id: number; type: string; name: string; business: string;
  contact: string; message: string; read: boolean; created_at: string;
};

export async function getApplications(): Promise<ApplicationRow[]> {
  return (await tryQuery<ApplicationRow>(
    `select id, type, name, business, contact, message, read, created_at
       from applications order by read asc, created_at desc limit 50`,
  )) ?? [];
}

export async function getSubscriberStats() {
  const rows = await tryQuery<{ n: string; recent: string | null }>(
    `select count(*)::text as n, max(created_at)::text as recent from subscribers`,
  );
  return rows?.[0] ? { count: Number(rows[0].n), recent: rows[0].recent } : { count: 0, recent: null };
}
