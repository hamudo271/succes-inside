import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, ArrowUpRight, Clock } from 'lucide-react';
import SiteHeader from '../../components/SiteHeader';
import SiteFooter from '../../components/SiteFooter';
import Para from '../Para';
import { plainText } from '../../../lib/inline';
import { getColumns, getColumn, getColumnPreview, neighbors } from '../../../lib/columns';
import { SITE, serpTitle, fitDescription } from '../../../lib/seo';
import { ORG_ID, SITE_ID, breadcrumb } from '../../../lib/schema';
import CtaBand from '../../components/CtaBand';
import '../columns.css';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

/** 관리자가 쓴 검색 제목·설명·키워드가 그대로 <head>로 나간다. 비어 있으면 제목·요약. */
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const post = await getColumn(id);
  if (!post) {
    // 발행 전 글을 관리자가 열어 본 경우. 색인은 절대 시키지 않는다.
    const draft = await getColumnPreview(id);
    return draft
      ? { title: `[미리보기] ${draft.seoTitle || draft.title}`, robots: { index: false, follow: false } }
      : { title: '칼럼을 찾을 수 없습니다', robots: { index: false } };
  }

  const title = post.seoTitle || post.title;
  // 검색 결과 한도에 맞춘 값 — 설명은 문장 끝에서 자르고, 제목은 넘치면 브랜드 꼬리를 뗀다
  const description = fitDescription(post.seoDesc || post.excerpt);
  const serp = serpTitle(title);
  const url = `/columns/${post.id}`;
  return {
    title: serp.suffixed ? title : { absolute: serp.text },
    description,
    keywords: post.keywords?.length ? post.keywords : undefined,
    alternates: { canonical: url },
    openGraph: {
      type: 'article', url, title, description,
      siteName: '성공인사이드', locale: 'ko_KR',
      publishedTime: post.publishedAt, modifiedTime: post.updatedAt,
      authors: [post.author], section: post.cat, tags: post.keywords,
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function ColumnDetail({ params }: Params) {
  const { id } = await params;
  const published = await getColumn(id);
  // 공개된 글이 없을 때만 초안을 찾는다 — 관리자가 아니면 여기서도 null이 돌아온다.
  const post = published ?? await getColumnPreview(id);
  if (!post) notFound();
  const draft = !published;

  // 하단 '이어서 읽기' — 목록 차례의 바로 앞뒤 글. (전에는 같은 분류 최신 두 편을 골라, 분류가 거의 다
  // '창업'이라 모든 글 하단에 같은 두 편만 나오고 그 둘 사이를 맴돌았다.)
  const { newer, older } = neighbors(await getColumns(), post.id);

  // 구조화 데이터 — 구글·네이버가 글의 정체(기사, 작성자, 날짜, 위치)를 읽는다.
  const url = `${SITE}/columns/${post.id}`;
  const wordCount = [...post.intro, ...post.sections.flatMap(s => s.ps), post.outro]
    .map(plainText).join(' ').replace(/\s+/g, '').length;
  // 레이아웃이 이미 Organization을 @id로 정의했으므로 여기서는 참조만 한다 — 그래프에 같은 주체가 두 번 생기지 않게.
  const author = post.author === '성공인사이드'
    ? { '@id': ORG_ID }
    : { '@type': 'Person', name: post.author, jobTitle: post.role || undefined };
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: post.title,
        description: post.seoDesc || post.excerpt,
        image: { '@type': 'ImageObject', url: `${url}/opengraph-image`, width: 1200, height: 630 },
        datePublished: post.publishedAt,
        dateModified: post.updatedAt ?? post.publishedAt,
        author,
        publisher: { '@id': ORG_ID },
        isPartOf: { '@id': SITE_ID },
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        articleSection: post.cat,
        keywords: post.keywords?.length ? post.keywords.join(', ') : undefined,
        inLanguage: 'ko-KR',
        wordCount,
      },
      // 다른 페이지와 같은 이름('홈')으로 — 공용 함수를 쓴다
      breadcrumb([{ name: '칼럼', path: '/columns' }, { name: post.title, path: `/columns/${post.id}` }]),
    ],
  };

  return <>
    {!draft && <script
      type="application/ld+json"
      // JSON 안의 '<'를 이스케이프해 </script> 주입을 막는다.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }}
    />}
    <SiteHeader active="columns" />
    <main>
      {draft && (
        <div className="clDraftBar">
          <b>발행 전 미리보기</b>
          <span>관리자에게만 보입니다. 검색에도 잡히지 않습니다.</span>
          <Link href="/admin">관리자로 돌아가기</Link>
        </div>
      )}
      <article>
        <div className="wrap clArtHero">
          <Link className="clBack" href="/columns"><ArrowLeft size={15} /> 칼럼 목록</Link>
          <span className="clTag">{post.cat}</span>
          <h1>{post.title}</h1>
          <p className="clLead">{post.excerpt}</p>
          <div className="clArtMeta">
            <div className="clByline"><b>{post.author}</b><small>{post.role}</small></div>
            <small className="clMeta">
              <time dateTime={post.publishedAt}>{post.date}</time> · <Clock size={11} /> {post.read}
            </small>
          </div>
        </div>

        <div className="wrap"><div className="clArt">
          {post.intro.map((p, i) => <Para key={i} text={p} />)}
          <div className="clPull"><i>“</i><p>{post.quote}</p></div>
          {post.sections.map((s, si) => <section key={si}>
            <h2>{s.h}</h2>
            {s.ps.map((p, i) => <Para key={i} text={p} />)}
          </section>)}
          {post.outro && <Para className="clOutro" text={post.outro} />}

          <div className="clWriterCard">
            <div>
              <b>{post.author}</b><small>{post.role}</small>
              <p>인터뷰 현장에서 본 것을 매주 한 편의 관점으로 씁니다.</p>
            </div>
            <Link href="/columns">다른 칼럼 보기 <ArrowUpRight size={14} /></Link>
          </div>
        </div></div>
      </article>

      {/* 라벨은 목록 위치('이전/다음')가 아니라 시간으로 — 최신순 목록에서 '이전 글'에 더 늦은 날짜가 붙어 오류처럼 보였다 */}
      {!draft && (
        <nav className="wrap clSection" aria-label="더 최근 글과 지난 글">
          <div className="clHead"><small>발행일 순서대로</small><h2>이어서 읽기</h2></div>
          <div className="clPager">
            {newer ? (
              <Link className="clPage prev" href={`/columns/${newer.id}`} rel="prev">
                <small><ArrowLeft size={13} /> 더 최근 글 · {newer.date}</small>
                <h3>{newer.title}</h3>
                <p>{newer.excerpt}</p>
              </Link>
            ) : (
              <Link className="clPage prev edge" href="/columns">
                <small><ArrowLeft size={13} /> 가장 최근 글입니다</small>
                <h3>칼럼 목록으로</h3>
              </Link>
            )}
            {older ? (
              <Link className="clPage next" href={`/columns/${older.id}`} rel="next">
                <small>지난 글 · {older.date} <ArrowRight size={13} /></small>
                <h3>{older.title}</h3>
                <p>{older.excerpt}</p>
              </Link>
            ) : (
              <Link className="clPage next edge" href="/columns">
                <small>첫 칼럼입니다 <ArrowRight size={13} /></small>
                <h3>칼럼 목록으로</h3>
              </Link>
            )}
          </div>
        </nav>
      )}

      <CtaBand
        title={<>읽는 쪽에서{' '}<br />기록되는 쪽으로.</>}
        sub="칼럼은 남의 결정입니다. 사장님의 결정도 인터뷰로 남길 수 있습니다. 출연을 신청하면 일주일 안에 회신드립니다."
        href="/apply" label="출연 신청하기"
        secondary={<a className="btnGhost" href="#subscribe">새 칼럼 메일로 받기</a>}
        facts={[{ k: '검토 회신', v: '보통 일주일' }, { k: '촬영', v: '하루 동행' }, { k: '비용', v: '상담 후 안내' }]}
      />
    </main>
    <SiteFooter />
  </>;
}
