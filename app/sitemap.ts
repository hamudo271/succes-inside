import type { MetadataRoute } from 'next';
import { getColumns } from '../lib/columns';
import { SITE, OG_IMAGE } from '../lib/seo';

/**
 * 요청마다 만든다 — 관리자가 칼럼을 발행·비공개·삭제하면 다음 요청부터 바로 반영된다.
 * 한 시간 캐시를 두었더니 빌드 때(DB 없음) 만든 자리표시 목록이 배포 후에도 한참 남았다.
 */
export const dynamic = 'force-dynamic';

/**
 * 공개 페이지만 넣는다 — /admin 이하는 색인될 이유가 없다.
 *
 * lastModified는 진짜 아는 것만 적는다. 배포할 때마다 정적 페이지에 오늘 날짜를 찍으면
 * 바뀌지 않은 문서를 바뀌었다고 알리는 셈이라, 구글은 그런 사이트맵의 lastmod를 무시한다.
 * 그래서 칼럼(수정 시각을 실제로 아는 것)에만 붙인다.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: { path: string; priority: number; freq: 'daily' | 'weekly' | 'monthly'; images?: string[] }[] = [
    { path: '', priority: 1, freq: 'weekly', images: [`${SITE}${OG_IMAGE}`, `${SITE}/hero.jpg`] },
    { path: '/interviews', priority: 0.9, freq: 'weekly' },
    { path: '/columns', priority: 0.8, freq: 'weekly' },
    { path: '/programs', priority: 0.7, freq: 'monthly' },
    { path: '/about', priority: 0.6, freq: 'monthly', images: [`${SITE}/about-still.jpg`] },
    { path: '/apply', priority: 0.6, freq: 'monthly' },
  ];

  const columns = await getColumns().catch(() => []);

  return [
    ...pages.map(p => ({
      url: `${SITE}${p.path}`,
      priority: p.priority,
      changeFrequency: p.freq,
      ...(p.images ? { images: p.images } : {}),
    })),
    ...columns.map(c => ({
      url: `${SITE}/columns/${c.id}`,
      priority: 0.5,
      changeFrequency: 'monthly' as const,
      // 고친 적이 없는 글의 마지막 변경은 발행 시각이다.
      lastModified: c.updatedAt ? new Date(c.updatedAt) : c.publishedAt ? new Date(c.publishedAt) : undefined,
      images: [`${SITE}/columns/${c.id}/opengraph-image`],
    })),
  ];
}
