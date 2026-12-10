import type { Metadata } from 'next';
import JsonLd from './components/JsonLd';
import { siteGraph } from '../lib/schema';
import { CHANNEL } from './interviews/data';
import { OG_IMAGE, OG_ALT } from '../lib/seo';
import './globals.css';

const SITE = 'https://successinside.kr';
const TITLE = '성공인사이드 | 사업가의 하루를 기록하는 인터뷰 미디어';
// 검색 결과 설명문 — 브랜드명으로 시작해야 '성공인사이드' 검색과 이 페이지가 바로 이어진다.
const DESC = `성공인사이드는 사장님의 하루를 따라가 결정의 이유를 기록하는 인터뷰 미디어입니다. ` +
  `${CHANNEL.since}년 ${CHANNEL.origin}에서 시작해 ${CHANNEL.interviews}명이 출연했고, 숏폼까지 합쳐 ${CHANNEL.channelViewsText} 번 재생됐습니다.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: TITLE, template: '%s | 성공인사이드' },
  description: DESC,
  applicationName: '성공인사이드',
  alternates: { canonical: '/', types: { 'application/rss+xml': [{ url: '/rss.xml', title: '성공인사이드 칼럼' }] } },
  keywords: ['성공인사이드', '사업가 인터뷰', '자영업', '창업', '브랜드 자산', '인터뷰 미디어'],
  // 검색 결과에 큰 썸네일과 긴 발췌를 허용한다 — 리치 결과 자격 조건이다.
  robots: {
    index: true, follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
  // 서치 어드바이저·서치 콘솔 소유 확인 코드 — 2026-09-16 등록. 공개 HTML에 실리는 값이라 코드에 둬도 된다.
  // 다시 발급받으면 환경변수로 덮어쓸 수 있다.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || 'f2tP9CpjTZyNT7HDMWTHwS8UW2BFMh1WwunEKpG00sc',
    other: { 'naver-site-verification': process.env.NAVER_SITE_VERIFICATION || '00c17cfc96ecc84967bef90df32cdcc1da6af4ed' },
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: '48x48' },
    ],
    apple: '/apple-touch-icon.png',
  },
  manifest: '/manifest.webmanifest',
  openGraph: {
    type: 'website',
    siteName: '성공인사이드',
    locale: 'ko_KR',
    url: SITE,
    title: TITLE,
    description: DESC,
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: OG_ALT }],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESC,
    images: [OG_IMAGE],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-scroll-behavior — 전역 smooth 스크롤 때문에 글을 넘기면 1초 동안 미끄러지다 72px 아래(고정 머리 높이)에서
    // 멈췄다. 이 표시가 있어야 Next가 페이지 이동 순간에만 smooth를 끄고 맨 위로 바로 보낸다.
    <html lang="ko" data-scroll-behavior="smooth">
      <head>
        {/* 모든 페이지가 쓰는 서브셋 — 먼저 받아두면 글자가 늦게 바뀌는 일이 줄어든다 */}
        <link rel="preload" href="/fonts/pretendard-subset.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        {/* 썸네일이 전부 여기서 온다. 연결을 미리 열어 두면 첫 이미지가 그만큼 빨리 뜬다 */}
        <link rel="preconnect" href="https://i.ytimg.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://i.ytimg.com" />
        {/* 서브셋에 없는 글자용 폰트 폴백 */}
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
      </head>
      <body>
        {siteGraph().map(d => <JsonLd key={d['@type']} data={d} />)}
        {children}
      </body>
    </html>
  );
}
