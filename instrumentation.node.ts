/**
 * Node 런타임에서만 불린다 — instrumentation.ts가 런타임을 확인한 뒤 동적으로 가져온다.
 * (Edge 번들에 Node API가 섞이지 않게 파일을 나눈다.)
 *
 * 처리되지 않은 오류가 프로세스를 통째로 죽이지 않게 한다. Node는 기본값으로
 * 잡히지 않은 예외·거절된 프로미스에서 종료하고, Railway가 다시 띄우는 동안 사이트가 비어
 * 검색로봇·방문자가 응답 없음이나 'Application not found'를 본다. 기록만 남기고 계속 간다.
 */
export function guardProcess() {
  console.log(`[server] up ${new Date().toISOString()} pid=${process.pid} node=${process.version}`);
  process.on('unhandledRejection', (reason) => {
    console.error('[server] unhandled rejection (kept running):', reason instanceof Error ? reason.stack : reason);
  });
  process.on('uncaughtException', (err) => {
    console.error('[server] uncaught exception (kept running):', err.stack ?? err);
  });
}
