import { tryQuery, dbEnabled } from '../../../lib/db';

export const dynamic = 'force-dynamic';

/**
 * 살아 있는지, 언제 떴는지, 메모리를 얼마나 쓰는지.
 * 밖에서 이 값을 보면 Railway 대시보드 없이도 재시작(uptime이 0 근처로 돌아감)과
 * 메모리 증가를 알 수 있다. 비밀은 없고, 검색엔진에는 숨긴다.
 */
export async function GET() {
  const t = Date.now();
  const db = !dbEnabled ? 'off' : (await tryQuery('select 1')) ? 'ok' : 'error';
  const m = process.memoryUsage();
  const body = {
    ok: db !== 'error',
    uptimeSec: Math.round(process.uptime()),
    startedAt: new Date(Date.now() - process.uptime() * 1000).toISOString(),
    memoryMB: { rss: Math.round(m.rss / 1048576), heapUsed: Math.round(m.heapUsed / 1048576) },
    db,
    dbMs: Date.now() - t,
    node: process.version,
  };
  return Response.json(body, {
    status: body.ok ? 200 : 503,
    headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
  });
}
