// 회원 화면과 관리자 화면이 함께 쓰는 도구
export const API = window.__GATE.api;
export async function ask(action, data) {
  let r;
  try { r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, ...data }) }); return await r.json(); }
  catch { return { ok: false, code: 'net', msg: '연결이 되지 않습니다. 인터넷을 확인하고 다시 눌러 주세요.' }; }
}
// 비밀번호 원문은 이 컴퓨터를 떠나지 않는다. 되돌릴 수 없는 값으로 바꿔 보낸다.
export async function passKey(phone, pw) {
  const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('narang-practice|' + digits(phone)), iterations: 210000 }, k, 256);
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
export const digits = (v) => String(v).replace(/\D/g, '');
export const dash = (v) => digits(v).replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3');
export const kday = (d) => (d ? `${+d.slice(0, 4)}년 ${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일` : '');
// 글자는 항상 textContent로 넣는다(이름 칸에 코드가 들어와도 실행되지 않게)
export function el(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) k === 'class' ? (n.className = v) : k.startsWith('on') ? n.addEventListener(k.slice(2), v) : k.includes('-') || k === 'role' ? n.setAttribute(k, v) : (n[k] = v);
  n.append(...kids.flat().filter((x) => x != null && x !== false)); return n;
}
