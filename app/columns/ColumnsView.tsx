'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Clock } from 'lucide-react';
import CtaBand from '../components/CtaBand';
import CountUp from '../components/CountUp';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import { CHANNEL } from '../interviews/data';
import { catTabs } from './cats';
import './columns.css';


import type { ColumnPost } from './data';

/** 목록 카드에 쓰는 칸만 — 본문은 상세 페이지에서. */
export type ColumnCard = Pick<ColumnPost, 'id' | 'cat' | 'title' | 'excerpt' | 'quote' | 'date' | 'read'>;

export default function ColumnsView({ featured, list }: { featured: ColumnCard; list: ColumnCard[] }) {
  const [cat, setCat] = useState('전체');
  const filtered = useMemo(() => list.filter(c => cat === '전체' || c.cat === cat), [cat, list]);

  // 히어로에 세울 문장 셋 — 이번 주 칼럼은 바로 아래에서 다시 나오므로 뺀다
  const voices = list.filter(c => c.quote).slice(0, 3);
  const all = useMemo(() => [featured, ...list], [featured, list]);
  // 탭은 발행된 글의 카테고리로 — 편집기에서 새 이름을 쓰면 여기 탭도 생긴다.
  const cats = useMemo(() => catTabs(all.map(c => c.cat)), [all]);
  const catCount = new Set(all.map(c => c.cat)).size;
  const avgRead = Math.round(all.reduce((n, c) => n + (parseInt(c.read, 10) || 0), 0) / all.length);

  return <>
    <SiteHeader active="columns" />
    <main>
      <section className="clHero">
        <div className="clHeroGlow" aria-hidden="true" />
        <div className="wrap clHeroInner">
          <div className="clHeroText">
            <span className="eyebrow">성공인사이드 칼럼</span>
            <h1>인터뷰에서 본 것만{' '}<br /><em>씁니다.</em></h1>
            <p>인터뷰에서 마주친 장면 하나가 한 편이 됩니다. 책상에서 지어낸 조언은 쓰지 않습니다.</p>
            <div className="clHeroBtns">
              <Link className="btnPrimary" href={`/columns/${featured.id}`}>이번 주 칼럼 읽기 <ArrowUpRight size={17} /></Link>
              <a className="btnGhost" href="#subscribe">메일로 받아보기</a>
            </div>
          </div>

          {/* 지난 칼럼에서 남은 문장들 — 목록에는 요약만 보이니 여기서만 읽을 수 있다 */}
          <div className="clVoices">
            <small className="clVoicesLabel">지난 칼럼의 문장</small>
            {voices.map(c => (
              <Link key={c.id} className="clVoice" href={`/columns/${c.id}`}>
                <i aria-hidden="true">“</i>
                <span>
                  <b>{c.quote}</b>
                  <em>{c.cat}</em>
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="wrap"><dl className="clHeroFacts">
          <div><dt>발행 칼럼</dt><dd><CountUp text={`${all.length}편`} /></dd></div>
          <div><dt>다루는 주제</dt><dd><CountUp text={`${catCount}개`} delay={90} /></dd></div>
          <div><dt>인터뷰 현장</dt><dd><CountUp text={`${CHANNEL.interviews}곳`} delay={180} /></dd></div>
          <div><dt>평균 읽는 시간</dt><dd><CountUp text={`${avgRead}분`} delay={270} /></dd></div>
        </dl></div>
      </section>

      {/* 이번 주 칼럼 — 상자 없이 hairline 사이의 에디토리얼 스프레드 */}
      <section className="wrap"><div className="clFeature">
        <div className="clFeatureBody">
          <div className="clMetaLine"><b>이번 주 칼럼</b><span>{featured.cat}</span><span>{featured.date}</span><span><Clock size={11} /> {featured.read}</span></div>
          <h2><Link href={`/columns/${featured.id}`}>{featured.title}</Link></h2>
          <p>{featured.excerpt}</p>
          <Link className="clRead" href={`/columns/${featured.id}`}>읽어보기 <ArrowUpRight size={16} /></Link>
        </div>
        <blockquote className="clFeatureQuote">
          <i aria-hidden="true">“</i>
          <p>{featured.quote}</p>
          <small>이번 주의 문장</small>
        </blockquote>
      </div></section>

      <section className="wrap clSection">
        <div className="clHead"><small>전체 기록</small><h2>전체 칼럼</h2></div>
        <div className="clCats">{cats.map(c => <button key={c} className={c === cat ? 'active' : ''} onClick={() => setCat(c)}>{c}</button>)}</div>
        <div className="clGrid">{filtered.map(c => <Link className="clCard" key={c.id} href={`/columns/${c.id}`}>
          <div className="clMetaLine"><span>{c.cat}</span><span>{c.date}</span><span><Clock size={11} /> {c.read}</span></div>
          <h3>{c.title}</h3>
          <p>{c.excerpt}</p>
          <span className="clMore">읽어보기 <ArrowUpRight size={13} /></span>
        </Link>)}</div>
        {!filtered.length && <div className="clEmpty">이 카테고리의 칼럼이 아직 없습니다.</div>}
      </section>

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
