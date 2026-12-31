import { ask, passKey, dash, el } from './common-2e048dcea8.js';
const root = document.getElementById('gate'), KEY = 'narang-admin';
let token = sessionStorage.getItem(KEY), data = null, tab = 'wait', word = '';
const TABS = { wait: ['승인 대기', (m) => m.status === '대기'], on: ['이용 중', (m) => m.status === '승인' && m.end >= data.today], end: ['기간 끝남', (m) => m.status === '승인' && m.end < data.today], off: ['거절·중지·환불', (m) => ['거절', '중지', '종료'].includes(m.status)] };
const COLOR = { 일치: 'good', '이름 다름': 'warn', '번호 다름': 'warn', '기간 끝남': 'warn', 환불: 'bad', '명단에 없음': 'bad' };

function login(msg = '') {
  const w = el('input', { type: 'password', autocomplete: 'current-password', required: true }), err = el('p', { class: 'err', role: 'alert' }, msg), b = el('button', { class: 'main', type: 'submit' }, '들어가기');
  root.replaceChildren(el('main', { class: 'g gate' }, el('div', { class: 'box' }, el('p', { class: 'brand' }, '나랑에듀'), el('h1', {}, '희망이음 연습 회원관리'),
    el('form', { onsubmit: async (e) => { e.preventDefault(); b.disabled = true; const r = await ask('adminLogin', { pass: w.value }); b.disabled = false; if (!r.ok) return void (err.textContent = r.msg); sessionStorage.setItem(KEY, token = r.token); load(); } }, el('label', { class: 'f' }, '관리자 비밀번호', w), err, b))));
  w.focus();
}
function dialog(title, msg, ok, inputProps) {
  return new Promise((res) => {
    const i = inputProps && el('input', { required: true, ...inputProps }), d = el('dialog', {}, el('form', { onsubmit: (e) => { e.preventDefault(); res(i ? i.value : true); d.close(); } }, el('h2', {}, title), el('p', {}, msg), i, el('div', { class: 'btns' }, ok !== '확인' && el('button', { type: 'button', onclick: () => d.close() }, '취소'), el('button', { class: 'main', type: 'submit' }, ok))));
    d.addEventListener('close', () => { d.remove(); res(null); }); root.firstChild.append(d); d.showModal();
  });
}
const busy = (msg) => { const m = root.firstChild; if (m && data) { m.inert = true; m.append(el('div', { class: 'busy', role: 'status' }, msg)); } };
async function load() {
  if (!data) root.replaceChildren(el('main', { class: 'g gate' }, el('p', {}, '명단을 불러오고 있습니다…')));
  const r = await ask('adminList', { token });
  if (r.code === 'token') { sessionStorage.removeItem(KEY); return login(); }
  if (!r.ok) return login(r.msg);
  data = r; render();
}
async function run(what, phones, extra) {
  busy('처리하고 있습니다…');
  const r = await ask('adminDo', { token, what, phones, ...extra });
  if (r.code === 'token') return login('시간이 지나 다시 로그인해야 합니다.');
  await load();
  if (!r.ok) await dialog('처리하지 못했습니다', r.msg, '확인');
  else if (r.skipped.length) await dialog('일부는 처리하지 않았습니다', `처리 ${r.done}명\n건너뜀 ${r.skipped.length}명 : ${r.skipped.join(', ')}`, '확인');
  return r;
}
const nextYear = () => String(+data.today.slice(0, 4) + 5) + data.today.slice(4);
const pickEnd = (m, title, msg) => dialog(title, msg, '저장', { type: 'date', value: m.end || '', min: data.today, max: nextYear() });
async function approve(m) {
  if (m.match === '일치') return run('approve', [m.phone]);
  if (m.match === '이름 다름' && m.end >= data.today) { if (await dialog(`${m.name} 님을 승인할까요?`, `번호는 같지만 시트에는 '${m.hint}'(으)로 적혀 있습니다.\n${m.start} ~ ${m.end}로 승인합니다.`, '승인')) run('approve', [m.phone]); return; }
  const end = await pickEnd({ end: '' }, `${m.name} 님을 승인할까요?`, `시트 대조 결과 : ${m.match}\n그래도 승인하려면 언제까지 쓸 수 있는지 정하세요.`);
  if (end) run('approve', [m.phone], { end });
}
const ACTS = {
  승인: approve,
  거절: async (m) => { if (await dialog(`${m.name} 님 신청을 거절할까요?`, '본인이 다시 신청할 수는 있습니다.', '거절')) run('reject', [m.phone]); },
  중지: async (m) => { if (await dialog(`${m.name} 님을 중지할까요?`, '바로 이용할 수 없게 됩니다. 나중에 다시 풀 수 있습니다.', '중지')) run('stop', [m.phone]); },
  다시풀기: (m) => (m.end && m.status !== '종료' ? run('resume', [m.phone]) : approve(m)),
  기간바꾸기: async (m) => { const end = await pickEnd(m, `${m.name} 님 종료일`, '직접 정하면 시트의 종료일자가 바뀌어도 따라가지 않습니다.'); if (end) run('end', [m.phone], { end }); },
  수강기간과같게: (m) => run('auto', [m.phone]),
  비밀번호초기화: async (m) => {
    const pw = String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000);
    if (!await dialog(`${m.name} 님 비밀번호를 바꿀까요?`, '새 비밀번호 6자리를 만들어 화면에 보여 드립니다.', '바꾸기')) return;
    const r = await run('pass', [m.phone], { pass: await passKey(m.phone, pw) }); if (r && r.ok) dialog('새 비밀번호', `${m.name} 님께 알려 주세요.\n\n${pw}\n\n이 창을 닫으면 다시 볼 수 없습니다.`, '확인');
  },
  삭제: async (m) => { if (await dialog(`${m.name} 님을 삭제할까요?`, '회원정보가 지워지고 되돌릴 수 없습니다. 명단에 있는 사람은 다시 가입하면 자동으로 승인되니, 막으려면 지우지 말고 중지로 두세요.', '삭제')) run('delete', [m.phone]); },
};
const LABEL = { 다시풀기: '다시 풀기', 기간바꾸기: '기간 바꾸기', 수강기간과같게: '수강기간과 같게', 비밀번호초기화: '비밀번호 초기화' };
const canAuto = (m) => m.fixed && ['일치', '이름 다름', '기간 끝남'].includes(m.match) && '수강기간과같게';
const actsOf = (m) => ({ wait: ['승인', '거절'], on: ['기간바꾸기', canAuto(m), '비밀번호초기화', '중지'], end: ['기간바꾸기', canAuto(m), '삭제'], off: ['다시풀기', '삭제'] })[tab].filter(Boolean);

function render() {
  const all = data.list.filter(TABS[tab][1]), rows = el('div', { class: 'tw' });
  const fill = () => {
    const q = word.replace(/[\s-]/g, ''), show = all.filter((m) => !q || m.name.includes(q) || m.phone.includes(q));
    rows.replaceChildren(show.length ? el('table', {}, el('thead', {}, el('tr', {}, ['신청한 때', '이름', '휴대폰', '시트 대조', '이용 기간', '최근 접속', '처리'].map((h) => el('th', {}, h)))), el('tbody', {}, show.map((m) => el('tr', {},
      el('td', {}, m.at.slice(0, 16)), el('td', {}, el('b', {}, m.name)), el('td', {}, dash(m.phone)),
      el('td', {}, el('span', { class: 'tag ' + (COLOR[m.match] || '') }, m.match || '확인 못 함'), m.hint && el('small', {}, `시트 : ${m.hint}`)),
      el('td', {}, m.end ? `${m.start || ''} ~ ${m.end}` : '-', m.fixed && el('small', {}, '직접 정한 기간')), el('td', {}, m.seen ? m.seen.slice(0, 16) : '-'),
      el('td', { class: 'act' }, actsOf(m).map((a) => el('button', { class: a === '승인' && m.match === '일치' ? 'main' : '', onclick: () => ACTS[a](m) }, LABEL[a] || a))))))) : el('p', { class: 'empty' }, q ? '찾는 회원이 없습니다.' : tab === 'wait' ? '직접 확인할 신청이 없습니다.' : '해당하는 회원이 없습니다.'));
  };
  root.replaceChildren(el('main', { class: 'g adm' }, el('div', { class: 'in' },
    el('div', { class: 'top' }, el('div', {}, el('h1', {}, '희망이음 연습 회원관리'), el('p', { class: 'muted' }, '취업강의관리시트와 이름·휴대폰 번호가 같으면 자동으로 승인됩니다. 다른 신청만 승인 대기에 남습니다.')), el('button', { onclick: () => { busy('불러오고 있습니다…'); load(); } }, '새로고침'), el('button', { onclick: () => { sessionStorage.removeItem(KEY); token = data = null; login(); } }, '로그아웃')),
    data.warn && el('p', { class: 'err' }, data.warn),
    el('div', { class: 'tabs', role: 'tablist' }, Object.entries(TABS).map(([k, [n, f]]) => el('button', { role: 'tab', 'aria-selected': String(k === tab), onclick: () => { tab = k; render(); } }, `${n} ${data.list.filter(f).length}`))),
    el('div', { class: 'bar' }, el('input', { type: 'search', placeholder: '이름이나 번호로 찾기', 'aria-label': '이름이나 번호로 찾기', value: word, oninput: (e) => { word = e.target.value; fill(); } }), el('span', { class: 'sp' })), rows)));
  fill();
}
token ? load() : login();
