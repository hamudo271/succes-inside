import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PenLine, LogOut, Eye, EyeOff, Trash2, Star, ExternalLink, MailOpen, Mail, Users, UserCog, Download, ImageMinus, RefreshCw } from 'lucide-react';
import { getSessionUser } from '../../lib/auth';
import { getAllColumnsForAdmin, getApplications, getSubscriberStats, getImageStats } from '../../lib/columns';
import ConfirmSubmit from './ConfirmSubmit';
import { logoutAction, deleteColumnAction, togglePublishAction, toggleApplicationReadAction, deleteApplicationAction, cleanupImagesAction, reindexAllAction } from './actions';

export const dynamic = 'force-dynamic';

const fmt = (s: string) => {
  const d = new Date(s);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
};

export default async function AdminHome({
  searchParams,
}: { searchParams: Promise<{ deleted?: string; cleaned?: string; reindexed?: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect('/admin/login');

  const sp = await searchParams;
  const [rows, apps, subs, imgs] = await Promise.all([getAllColumnsForAdmin(), getApplications(), getSubscriberStats(), getImageStats()]);
  const unread = apps.filter(a => !a.read).length;

  return (
    <main className="admWrap">
      <header className="admTop">
        <div>
          <span className="admBrand">성공인사이드 관리자</span>
          <h1>칼럼 관리</h1>
        </div>
        <div className="admTopActions">
          <Link className="admUser" href="/admin/account" title="계정 설정"><UserCog size={13} /> {user.username}</Link>
          <Link className="admBtn" href="/admin/new"><PenLine size={15} /> 새 칼럼</Link>
          {/* 발행할 때마다 자동으로 알리지만, 밀린 글이 있거나 색인이 안 잡히면 전부 다시 */}
          <form action={reindexAllAction}>
            <button className="admBtn ghost" type="submit" title="공개된 칼럼 전부를 네이버·Bing에 다시 알립니다"><RefreshCw size={15} /> 색인 다시 알리기</button>
          </form>
          <form action={logoutAction}>
            <button className="admBtn ghost" type="submit"><LogOut size={15} /> 로그아웃</button>
          </form>
        </div>
      </header>

      {sp.deleted && <p className="admFlash">삭제했습니다.</p>}
      {sp.reindexed !== undefined && <p className="admFlash">{Number(sp.reindexed) >= 0 ? `공개 칼럼 ${sp.reindexed}편을 네이버·Bing에 알렸습니다. 색인까지는 보통 며칠 걸립니다.` : '검색엔진 알림이 실패했습니다. 잠시 뒤 다시 눌러 주세요.'}</p>}
      {sp.cleaned !== undefined && <p className="admFlash">{Number(sp.cleaned) > 0 ? `안 쓰는 사진 ${sp.cleaned}장을 지웠습니다.` : '지울 사진이 없습니다 — 올린 사진이 전부 본문에 쓰이고 있습니다.'}</p>}

      {rows.length === 0 ? (
        <div className="admEmpty">
          <p>아직 작성한 칼럼이 없습니다.</p>
          <p className="sub">
            지금 <code>/columns</code>에는 초기 예시 글이 보이고 있으며,
            여기서 첫 글을 발행하면 그 글로 대체됩니다.
          </p>
          <Link className="admBtn" href="/admin/new"><PenLine size={15} /> 첫 칼럼 쓰기</Link>
        </div>
      ) : (
        <div className="admTable">
          <div className="admRow admHead">
            <span>제목</span><span>카테고리</span><span>글쓴이</span><span>수정일</span><span>상태</span><span />
          </div>
          {rows.map(r => (
            <div className="admRow" key={r.id}>
              <span className="admTitle">
                {r.featured && <i className="admStar" title="대표 글"><Star size={12} fill="currentColor" /></i>}
                <Link href={`/admin/edit/${r.id}`}>{r.title}</Link>
              </span>
              <span>{r.cat}</span>
              <span>{r.author}</span>
              <span className="admDim">{fmt(r.updated_at)}</span>
              <span>
                <em className={r.published ? 'admPill on' : 'admPill'}>
                  {r.published ? '공개' : '비공개'}
                </em>
              </span>
              <span className="admRowActions">
                <a href={`/columns/${r.slug}`} target="_blank" rel="noreferrer"
                   title={r.published ? '사이트에서 보기' : '발행 전 미리보기'}>
                  <ExternalLink size={15} />
                </a>
                <form action={togglePublishAction}>
                  <input type="hidden" name="id" value={r.id} />
                  <button type="submit" title={r.published ? '비공개로 전환' : '공개로 전환'}>
                    {r.published ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </form>
                <form action={deleteColumnAction}>
                  <input type="hidden" name="id" value={r.id} />
                  <ConfirmSubmit className="danger" title="삭제" message={`‘${r.title}’ 칼럼을 삭제할까요? 되돌릴 수 없습니다.`}>
                    <Trash2 size={15} />
                  </ConfirmSubmit>
                </form>
              </span>
            </div>
          ))}
        </div>
      )}

      <section className="admBlock">
        <div className="admBlockHead">
          <h2>출연·문의 신청 {unread > 0 && <em className="admBadge">{unread} 새 신청</em>}</h2>
          <div className="admBlockTools">
            <span className="admDim"><Users size={13} /> 뉴스레터 구독자 {subs.count.toLocaleString()}명</span>
            {subs.count > 0 && (
              <a className="admLink" href="/admin/export/subscribers" download>
                <Download size={13} /> 구독자 CSV
              </a>
            )}
            {apps.length > 0 && (
              <a className="admLink" href="/admin/export/applications" download>
                <Download size={13} /> 신청 CSV
              </a>
            )}
            {/* 올린 사진 — 본문에 안 쓰인 것만 지운다. 초안까지 포함해 보므로 안전하지만, 그래도 한 번 묻는다 */}
            {imgs.total > 0 && (
              <form action={cleanupImagesAction} className="admImgTool">
                <span className="admDim">사진 {imgs.total}장 · {(imgs.totalBytes / 1048576).toFixed(1)}MB</span>
                {imgs.unused > 0 && (
                  <ConfirmSubmit className="admLink" title="어떤 글 본문에도 없는 사진을 지웁니다"
                                 message={`본문에 쓰이지 않은 사진 ${imgs.unused}장(${(imgs.unusedBytes / 1048576).toFixed(1)}MB)을 지울까요? 아직 본문에 안 넣고 올려만 둔 사진도 지워집니다.`}>
                    <ImageMinus size={13} /> 안 쓰는 사진 {imgs.unused}장 정리
                  </ConfirmSubmit>
                )}
              </form>
            )}
          </div>
        </div>
        {apps.length === 0 ? (
          <p className="admEmptyLine">아직 접수된 신청이 없습니다. 사이트의 ‘출연 신청’ 버튼으로 들어온 신청이 여기에 쌓입니다.</p>
        ) : (
          <div className="admApps">{apps.map(a => (
            <details className={a.read ? 'admApp read' : 'admApp'} key={a.id}>
              <summary>
                <em className="admPill">{a.type}</em>
                <b>{a.name}</b>
                {a.business && <span className="admDim">{a.business}</span>}
                <span className="admDim right">{fmt(a.created_at)}</span>
              </summary>
              <div className="admAppBody">
                <p className="admAppContact">
                  연락처 — {/^[^\s@]+@[^\s@]+$/.test(a.contact)
                    ? <a href={`mailto:${a.contact}`}>{a.contact}</a>
                    : /^[\d+\-() ]{7,}$/.test(a.contact)
                      ? <a href={`tel:${a.contact.replace(/[^\d+]/g, '')}`}>{a.contact}</a>
                      : a.contact}
                </p>
                <p className="admAppMsg">{a.message}</p>
                <div className="admAppActions">
                  <form action={toggleApplicationReadAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" className="admBtn ghost">
                      {a.read ? <><Mail size={14} /> 안 읽음으로</> : <><MailOpen size={14} /> 읽음 처리</>}
                    </button>
                  </form>
                  <form action={deleteApplicationAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <ConfirmSubmit className="admBtn ghost danger" message={`${a.name}님의 신청을 삭제할까요? 되돌릴 수 없습니다.`}>
                      <Trash2 size={14} /> 삭제
                    </ConfirmSubmit>
                  </form>
                </div>
              </div>
            </details>
          ))}</div>
        )}
      </section>
    </main>
  );
}
