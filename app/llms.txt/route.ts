import { getColumns } from '../../lib/columns';
import { SITE } from '../../lib/seo';
import { CHANNEL, interviews, watchUrl } from '../interviews/data';

export const dynamic = 'force-dynamic';

/**
 * /llms.txt — AI가 사이트를 읽을 때 참고하는 요약(llmstxt.org 형식의 마크다운).
 * 칼럼은 DB에서 읽으므로 새 글을 발행하면 목록에 자동으로 붙는다.
 * 공식 표준은 아니다 — 읽는 쪽이 있으면 도움이 되고, 없어도 해가 없다.
 */
const one = (s: string) => s.replace(/\s+/g, ' ').trim();

export async function GET() {
  const columns = (await getColumns().catch(() => []))
    .filter(c => c.publishedAt)
    .sort((a, b) => (b.publishedAt! > a.publishedAt! ? 1 : -1));
  const top = [...interviews].sort((a, b) => b.views - a.views).slice(0, 15);

  const md = `# 성공인사이드 (Success Inside)

> 성공인사이드는 사장님의 하루를 따라가 결정의 이유를 기록하는 한국의 사업가 인터뷰 미디어입니다. 2023년 광주에서 시작해 전국의 사장님 ${CHANNEL.interviews}명을 인터뷰했고, 유튜브 채널 구독자는 ${CHANNEL.subscribers} 명입니다. 인터뷰 영상과 그 내용을 글로 옮긴 칼럼, 인터뷰 사례로 배우는 교육과정을 제공합니다.

- 다루는 주제: 소상공인·자영업 창업 사례, 요식업·뷰티·자동차·피트니스·전문직 등 업종별 사장님 인터뷰
- 언어: 한국어
- 출연·제휴 문의: ${CHANNEL.applyEmail}

## 주요 페이지

- [인터뷰 아카이브](${SITE}/interviews): 사장님 ${CHANNEL.interviews}명의 인터뷰 영상 전체 목록(업종별)
- [칼럼](${SITE}/columns): 인터뷰 현장에서 본 것을 글로 정리한 칼럼 ${columns.length}편
- [교육과정](${SITE}/programs): 인터뷰 사례를 교재로 쓰는 정기 과정과 VOD 과정
- [소개](${SITE}/about): 성공인사이드가 하는 일, 진행 과정, 자주 묻는 질문
- [출연 신청](${SITE}/apply): 인터뷰 출연·교육 과정·기타 문의

## 칼럼

${columns.map(c => `- [${one(c.title)}](${SITE}/columns/${c.id}): ${one(c.seoDesc || c.excerpt)}`).join('\n')}

## 많이 본 인터뷰 영상

${top.map(v => `- [${one(v.title)}](${watchUrl(v.id)}): ${v.cat} · 조회 ${v.viewsText}회`).join('\n')}

## 공식 채널

- [유튜브](${CHANNEL.url})
- [인스타그램](${CHANNEL.instagram})
- [틱톡](${CHANNEL.tiktok})
- [칼럼 RSS](${SITE}/rss.xml)
- [사이트맵](${SITE}/sitemap.xml)
`;

  return new Response(md, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
