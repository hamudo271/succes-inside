import { CHANNEL } from '../interviews/data';

/**
 * 이메일 주소를 Cloudflare가 건드리지 않게 그린다.
 *
 * Cloudflare의 '이메일 주소 난독화'가 켜져 있으면 HTML 속 주소를 [email protected] 링크로 바꿔 끼운다.
 * 그러면 React가 서버 HTML과 자기가 그릴 화면이 다르다고 보고(#418) 페이지 전체를 브라우저에서
 * 다시 그렸다 — 모든 페이지에서. Cloudflare가 약속한 <!--email_off--> 표시로 감싸 그 구간만 빼 둔다.
 * React는 주석을 만들 수 없어 dangerouslySetInnerHTML로 넣는다. 값은 고정 상수라 주입 위험이 없다.
 */
const ADDR = CHANNEL.applyEmail;

export default function Email({ link = false }: { link?: boolean }) {
  const inner = link ? `<a href="mailto:${ADDR}">${ADDR}</a>` : ADDR;
  return <span dangerouslySetInnerHTML={{ __html: `<!--email_off-->${inner}<!--/email_off-->` }} />;
}
