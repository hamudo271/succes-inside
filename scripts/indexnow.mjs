/**
 * 검색엔진(네이버·Bing)에 주소를 직접 알린다 — 서버 밖에서도 보낼 수 있다(키 파일이 사이트에 있으면 된다).
 *
 *   node scripts/indexnow.mjs --all            사이트맵의 칼럼 전부
 *   node scripts/indexnow.mjs /columns/slug …  지정한 주소만
 */
const SITE = 'https://successinside.kr';
const KEY = process.env.INDEXNOW_KEY || '3fc701777205aecd12b658eee2c5271b';
const args = process.argv.slice(2);
let urls = args.filter(a => a.startsWith('/')).map(p => SITE + p);
if (args.includes('--all')) {
  const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
  urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]).filter(u => u.includes('/columns'));
}
if (!urls.length) { console.error('알릴 주소가 없습니다.'); process.exit(1); }
const keyOk = (await fetch(`${SITE}/${KEY}.txt`)).ok;
console.log(`키 파일 ${SITE}/${KEY}.txt → ${keyOk ? '있음' : '없음 ⚠ (배포됐는지 확인)'}`);
const body = JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls });
for (const [name, url] of [['naver', 'https://searchadvisor.naver.com/indexnow'], ['indexnow(bing)', 'https://api.indexnow.org/indexnow']]) {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body, signal: AbortSignal.timeout(10_000) });
    console.log(`${name}: ${r.status} ${r.status === 200 ? '받음' : r.status === 202 ? '받음(키는 나중에 확인)' : await r.text()}`);
  } catch (e) { console.log(`${name}: 실패 — ${e.message}`); }
}
console.log(`알린 주소 ${urls.length}개:`); urls.forEach(u => console.log('  ' + u));
