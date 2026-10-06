import { getColumns } from '../../lib/columns';
import { SITE } from '../../lib/seo';
import { CHANNEL } from '../interviews/data';

export const dynamic = 'force-dynamic';

/**
 * 칼럼 RSS — 네이버 서치어드바이저 '요청 → RSS 제출'에 한 번 등록하면 새 글을 주기적으로 가져간다.
 * 본문은 싣지 않고 요약만 — 글은 사이트에서 읽게 한다.
 */
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]!));
const cdata = (s: string) => `<![CDATA[${s.replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;
const rfc822 = (iso: string) => new Date(iso).toUTCString();

export async function GET() {
  const columns = (await getColumns().catch(() => []))
    .filter(c => c.publishedAt)
    .sort((a, b) => (b.publishedAt! > a.publishedAt! ? 1 : -1));
  const latest = columns[0]?.updatedAt ?? columns[0]?.publishedAt ?? new Date().toISOString();

  const items = columns.map(c => `
    <item>
      <title>${cdata(c.seoTitle || c.title)}</title>
      <link>${SITE}/columns/${esc(c.id)}</link>
      <guid isPermaLink="true">${SITE}/columns/${esc(c.id)}</guid>
      <pubDate>${rfc822(c.publishedAt!)}</pubDate>
      <category>${esc(c.cat)}</category>
      <author>${esc(CHANNEL.applyEmail)} (${esc(c.author)})</author>
      <description>${cdata(c.seoDesc || c.excerpt)}</description>
    </item>`).join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>성공인사이드 칼럼</title>
    <link>${SITE}/columns</link>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
    <description>인터뷰 현장에서 본 것을 한 편의 관점으로 씁니다. 창업·마케팅·브랜딩·커리어 — 사장님의 결정을 돕는 칼럼.</description>
    <language>ko</language>
    <lastBuildDate>${rfc822(latest)}</lastBuildDate>
    <image>
      <url>${SITE}/icon-512.png</url>
      <title>성공인사이드 칼럼</title>
      <link>${SITE}/columns</link>
    </image>${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  });
}
