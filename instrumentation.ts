/** 서버 프로세스가 뜰 때 한 번 실행된다(Next.js instrumentation). Node 런타임에서만 일한다. */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { guardProcess } = await import('./instrumentation.node');
    guardProcess();
  }
}
