import { ask, passKey, digits, dash, kday, el } from './common-2e048dcea8.js';
const TOKEN = 'narang-member', OPEN = 'narang-member-open', INNER = 'practice-session', WHO = 'narang-member-who', FRESH = 30 * 60000, PROG = 'narang-program', GATE = window.__GATE, BOTH = !!GATE.apps.lt;
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* 저장 불가 */ } } };
const ss = { get: () => { try { return JSON.parse(sessionStorage.getItem(OPEN)); } catch { return null; } }, set: (v) => { try { v ? sessionStorage.setItem(OPEN, JSON.stringify(v)) : sessionStorage.removeItem(OPEN); } catch { /* 저장 불가 */ } } };
// 확인용 주소(/test/) : 롱텀은 수강생 열쇠가 아니라 링크 뒤(#k=)에 붙은 열쇠로만 풀린다. 한 번 들어오면 이 컴퓨터가 기억한다
const TEST = 'narang-test';
if (GATE.test && location.hash.startsWith('#k=')) { ls.set(TEST, location.hash.slice(3)); history.replaceState(null, '', location.pathname); }
const root = document.getElementById('gate');
const draw = (...kids) => root.replaceChildren(el('main', { class: 'g gate split' },
  el('div', { class: 'side' }, el('p', { class: 'brand' }, '나랑에듀'), el('p', { class: 'name' }, ...(BOTH ? ['사회복지 실무 ', el('br'), '연습 사이트'] : ['희망이음 ', el('br'), '연습 사이트'])),
    el('p', { class: 'what' }, `${BOTH ? '희망이음과 롱텀을' : '희망이음을'} 업무 순서 그대로 직접 눌러 보며 연습합니다.`),
    el('p', { class: 'legal' }, `교육용 연습 사이트입니다. 실제 희망이음${BOTH ? '·롱텀이 아니며 사회보장정보원, 국민건강보험공단과' : '이 아니며 사회보장정보원과'} 관계없습니다.`)),
  el('div', { class: 'pane' }, el('div', { class: 'box' }, ...kids))));

// 희망이음 로그인 화면에서 같은 번호·비밀번호인지 견줄 값. 비밀번호도, 서버에 보내는 값도 아니다.
const mark = async (k) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('inner|' + k)))].map((x) => x.toString(16).padStart(2, '0')).join('');
const who = () => { try { return JSON.parse(ls.get(WHO)) || {}; } catch { return {}; } };
const keepWho = async (phone, k) => { ls.set(WHO, JSON.stringify({ id: digits(phone), mark: await mark(k) })); };
async function check(id, pw) {
  const w = who(), k = await passKey(id, pw);
  if (w.id) return w.id === id && w.mark === await mark(k) ? '' : '휴대폰 번호 또는 비밀번호가 맞지 않습니다. 이 사이트에 로그인할 때 쓴 것과 똑같이 넣어 주세요.';
  const r = await ask('login', { phone: id, pass: k }); // 이 기능이 생기기 전에 로그인해 둔 사람
  if (!r.ok) return r.msg;
  ls.set(TOKEN, r.token); await keepWho(id, k); window.__MEMBER.id = id; return '';
}
function logout(msg) { ls.set(TOKEN, null); ls.set(WHO, null); ls.set(INNER, null); ss.set(null); prog.set(null); if (msg) sessionStorage.setItem('gate-msg', msg); location.reload(); }

// 안내만 보여 주는 화면(승인 대기 · 기간 끝남 · 연결 안 됨)
function info(title, msg, again) {
  draw(el('h1', {}, title), el('p', { class: 'note' }, msg),
    el('div', { class: 'foot' }, again && el('button', { class: 'main', onclick: again }, '다시 확인'), el('button', { onclick: () => logout() }, '로그인 화면으로')));
}
const TITLE = { wait: '승인을 기다리고 있습니다', end: '수강기간이 끝났습니다', early: '아직 시작 전입니다', stop: '이용할 수 없습니다', net: '연결이 되지 않습니다', error: '잠시 후 다시 해 주세요' };

function form(fields, button, submit) {
  const err = el('p', { class: 'err', role: 'alert' }), b = el('button', { class: 'main', type: 'submit' }, button);
  return el('form', { onsubmit: async (e) => { e.preventDefault(); err.textContent = ''; b.disabled = true; b.textContent = '확인하고 있습니다…'; const m = await submit(); if (m) err.textContent = m; b.disabled = false; b.textContent = button; } }, ...fields, err, b);
}
const field = (label, hint, input) => el('label', { class: 'f' }, el('span', {}, label, hint && el('small', {}, ' ' + hint)), input);
const phoneBox = (v = '') => { const i = el('input', { type: 'tel', inputMode: 'numeric', autocomplete: 'username', placeholder: '010-0000-0000', value: v, maxLength: 13, required: true }); i.addEventListener('input', () => { const d = digits(i.value); if (d.length >= 10) i.value = dash(d); }); return i; };

function showLogin(phone, msg) {
  const p = phoneBox(phone), w = el('input', { type: 'password', autocomplete: 'current-password', required: true });
  draw(el('h1', {}, '수강생 로그인'), el('p', { class: 'muted' }, '가입한 휴대폰 번호와 비밀번호를 넣어 주세요.'), el('p', { class: 'note phone' }, '연습은 컴퓨터(노트북)에서 해 주세요. 휴대폰은 화면이 좁아 버튼이 잘려 보입니다. 가입은 휴대폰으로 하셔도 됩니다.'), el('p', { class: 'note' }, msg || ''),
    form([field('휴대폰 번호', '', p), field('비밀번호', '', w)], '로그인', async () => {
      const k = await passKey(p.value, w.value), r = await ask('login', { phone: p.value, pass: k });
      if (r.ok) { await keepWho(p.value, k); ls.set(TOKEN, r.token); ls.set(INNER, null); prog.set(null); return open(r); }
      if (TITLE[r.code] && !['net', 'error'].includes(r.code)) return void info(TITLE[r.code], r.msg);
      return r.msg;
    }),
    el('div', { class: 'foot' }, '처음 오셨나요?', el('button', { onclick: () => showJoin() }, '회원가입')),
    el('p', { class: 'fine' }, '비밀번호를 잊으셨나요?', el('button', { class: 'link', onclick: () => showReset(p.value) }, '비밀번호 새로 정하기')));
  (phone ? w : p).focus();
}

// 비밀번호를 잊은 사람이 직접 새로 정한다. 가입할 때 쓴 이름과 번호가 맞아야 한다
function showReset(phone) {
  const n = el('input', { autocomplete: 'name', maxLength: 20, required: true }), p = phoneBox(phone), w = el('input', { type: 'password', autocomplete: 'new-password', minLength: 6, required: true }), w2 = el('input', { type: 'password', autocomplete: 'new-password', required: true });
  draw(el('h1', {}, '비밀번호 새로 정하기'), el('p', { class: 'muted' }, '가입할 때 쓴 이름과 휴대폰 번호가 맞으면 바로 바뀝니다.'),
    form([field('이름', '', n), field('휴대폰 번호', '', p), field('새 비밀번호', '(6자 이상)', w), field('새 비밀번호 한 번 더', '', w2)], '비밀번호 바꾸기', async () => {
      const bad = passBad(p, w, w2); if (bad) return bad;
      const r = await ask('reset', { name: n.value, phone: p.value, pass: await passKey(p.value, w.value) });
      if (!r.ok) return r.msg;
      showLogin(dash(p.value), '비밀번호를 바꿨습니다. 새 비밀번호로 로그인하세요.');
    }),
    el('div', { class: 'foot' }, '비밀번호가 생각나셨나요?', el('button', { onclick: () => showLogin(p.value) }, '로그인')));
  n.focus();
}
const passBad = (p, w, w2) => !/^01\d{8,9}$/.test(digits(p.value)) ? '휴대폰 번호를 정확히 입력해 주세요.' : w.value.length < 6 ? '비밀번호는 6자 이상으로 정해 주세요.' : w.value !== w2.value ? '비밀번호 두 개가 서로 다릅니다.' : '';

function showJoin() {
  const n = el('input', { autocomplete: 'name', maxLength: 20, required: true }), p = phoneBox(), w = el('input', { type: 'password', autocomplete: 'new-password', minLength: 6, required: true }), w2 = el('input', { type: 'password', autocomplete: 'new-password', required: true }), a = el('input', { type: 'checkbox' });
  draw(el('h1', {}, '회원가입'), el('p', { class: 'muted' }, '수강 신청할 때 쓴 이름과 휴대폰 번호를 그대로 적어 주세요. 수강생 명단과 맞으면 바로 이용할 수 있습니다.'),
    form([field('이름', '', n), field('휴대폰 번호', '(로그인할 때 아이디로 씁니다)', p), field('비밀번호', '(6자 이상)', w), field('비밀번호 한 번 더', '', w2),
      el('dl', { class: 'terms' }, el('dt', {}, '모으는 정보'), el('dd', {}, '이름, 휴대폰 번호, 비밀번호, 접속 시각'), el('dt', {}, '쓰는 곳'), el('dd', {}, '수강생 확인, 연습 사이트 이용'), el('dt', {}, '보관 기간'), el('dd', {}, '연습 기간이 끝나고 90일까지'), el('dt', {}, '동의 거부'), el('dd', {}, '동의하지 않으면 이용할 수 없습니다.')),
      el('label', { class: 'agree' }, a, '개인정보 수집·이용에 동의합니다')], '가입하기', async () => {
      const bad = passBad(p, w, w2); if (bad) return bad;
      if (!a.checked) return '개인정보 수집·이용에 동의해 주세요.';
      const r = await ask('signup', { name: n.value, phone: p.value, pass: await passKey(p.value, w.value), agree: true });
      if (!r.ok) return r.msg;
      draw(el('h1', {}, r.approved ? '가입이 끝났습니다' : '신청되었습니다'), el('p', { class: 'note' }, r.approved ? '수강생으로 확인되었습니다. 지금 바로 로그인하세요.' : '이름이나 번호가 수강생 명단과 달라 직접 확인하고 있습니다. 승인되면 신청한 휴대폰 번호와 비밀번호로 로그인하세요.'), el('div', { class: 'foot' }, el('button', { class: 'main', onclick: () => showLogin(dash(p.value)) }, '로그인 화면으로')));
    }),
    el('div', { class: 'foot' }, '이미 가입하셨나요?', el('button', { onclick: () => showLogin() }, '로그인')));
  n.focus();
}

// 어느 프로그램을 연습할지 고른다. 고른 것은 이 창을 닫을 때까지 기억한다
const APPS = {
  hope: ['희망이음', '입사·퇴사 신고, 입소·퇴소 보고, 생계비 신청, 인사회계'],
  lt: ['롱텀', '수급자 계약 등록, 급여제공 계획, 한 달 일정, 이동서비스비용'],
};
const prog = { get: () => { try { return location.hash.startsWith('#/erp') ? 'hope' : sessionStorage.getItem(PROG); } catch { return null; } }, set: (v) => { try { v ? sessionStorage.setItem(PROG, v) : sessionStorage.removeItem(PROG); } catch { /* 저장 불가 */ } } };
function leave() { prog.set(null); history.replaceState(null, '', location.pathname); location.reload(); }
function choose(r) {
  ss.set({ key: r.key, name: r.name, end: r.end, at: r.at || Date.now() });
  draw(el('h1', {}, '무엇을 연습할까요?'), el('p', { class: 'muted' }, `${r.name} 님, ${kday(r.end)}까지 둘 다 연습할 수 있습니다.`),
    el('div', { class: 'apps' }, ...Object.entries(APPS).map(([id, [name, what]]) => el('button', { onclick: () => { prog.set(id); open(r); } }, el('b', {}, name), el('span', {}, what)))),
    el('div', { class: 'foot' }, el('button', { onclick: () => logout() }, '로그아웃')));
  root.querySelector('.apps button').focus();
}

// 잠긴 연습 화면 파일을 받아 열쇠로 풀고 실행한다
async function open(r) {
  const id = BOTH ? prog.get() : 'hope', file = GATE.apps[id], secret = GATE.test && id === 'lt' ? ls.get(TEST) : r.key;
  if (!file) return choose(r);
  draw(el('h1', {}, '연습 화면을 여는 중입니다'), el('p', { class: 'muted' }, '잠시만 기다려 주세요.'));
  let app;
  try {
    const raw = new Uint8Array(await (await fetch(file)).arrayBuffer());
    const key = await crypto.subtle.importKey('raw', Uint8Array.from(atob(secret), (c) => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']);
    app = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, key, raw.slice(12))));
  } catch { ss.set(null); prog.set(null); return info(TITLE.net, '연습 화면을 불러오지 못했습니다. 새로고침(F5)한 뒤 다시 해 주세요.', () => location.reload()); }
  ss.set({ key: r.key, name: r.name, end: r.end, at: r.at || Date.now() });
  root.remove(); window.__MEMBER = { id: who().id || '', check, leave };
  document.head.append(el('style', {}, app.css));
  document.body.prepend(el('div', { class: 'member-bar' }, el('b', {}, `${r.name} 님`), el('span', {}, `${kday(r.end)}까지 연습할 수 있습니다${GATE.test ? ' · 확인용 (수강생에게는 안 보임)' : ''}`), BOTH && el('button', { onclick: leave }, `${APPS[id === 'lt' ? 'hope' : 'lt'][0]} 연습으로 바꾸기`), el('button', { onclick: () => logout() }, '회원 로그아웃')));
  await import(URL.createObjectURL(new Blob([app.js], { type: 'text/javascript' })));
  setInterval(recheck, FRESH);
}
// 켜 둔 채로 기간이 끝나거나 중지되면 닫는다. 인터넷이 잠깐 끊긴 것으로는 닫지 않는다.
async function recheck() {
  const r = await ask('check', { token: ls.get(TOKEN) });
  if (r.ok) ss.set({ key: r.key, name: r.name, end: r.end, at: Date.now() });
  else if (!['net', 'error'].includes(r.code)) logout(r.msg);
}
async function start() {
  if (GATE.test && !ls.get(TEST)) return draw(el('h1', {}, '확인용 주소입니다'), el('p', { class: 'note' }, '연습은 수강생 주소에서 해 주세요.'), el('div', { class: 'foot' }, el('button', { class: 'main', onclick: () => { location.href = '../'; } }, '연습 사이트로 가기')));
  const token = ls.get(TOKEN), o = ss.get(), msg = sessionStorage.getItem('gate-msg'); sessionStorage.removeItem('gate-msg');
  if (!token) { ss.set(null); return showLogin('', msg); }
  if (o && Date.now() - o.at < FRESH) return open(o); // 인사회계 창처럼 새로 여는 창은 기다리지 않게
  draw(el('h1', {}, '확인하고 있습니다'), el('p', { class: 'muted' }, '잠시만 기다려 주세요.'));
  const r = await ask('check', { token });
  if (r.ok) return open(r);
  if (r.code === 'token') return logout(r.msg);
  info(TITLE[r.code] || TITLE.error, r.msg, start);
}
window.addEventListener('storage', (e) => { if (e.key === TOKEN && !e.newValue) location.reload(); }); // 한 창에서 로그아웃하면 다른 창도
start();
