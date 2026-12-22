{
const $ = id => document.getElementById(id), form = $("form"), rows = $("rows"), D = DATA;
const who = `${D.manager.name}(${D.manager.tel})`, won = n => n.toLocaleString("ko-KR") + "원";
document.querySelectorAll("[data-who]").forEach(x => x.innerHTML = `${D.manager.name} <a href="tel:${D.manager.tel}">${D.manager.tel}</a>`);
$("acct").textContent = D.account;

/* 접수 가능 여부 */
const over = Date.now() >= Date.parse(D.earlyEnd + "T23:59:59+09:00");
if (over || !D.applyUrl) {
  form.hidden = true; $("closed").hidden = false;
  $("closedT").textContent = over ? "선입회 신청이 마감되었습니다" : "온라인 신청을 준비하고 있습니다";
  $("closedP").textContent = `문의: ${who}`;
}

/* 명단 */
let dirty = false, mgrRow = null;
const adult = g => g === "교사" || g === "교역자";
const opts = a => a.map(x => `<option>${x}</option>`).join("");
const newRow = () => {
  const r = document.createElement("div"); r.className = "row";
  r.innerHTML = `<span class="num"></span>
  <label class="w">이름<input data-k="name" maxlength="30"></label>
  <label>학년/교사<select data-k="grade"><option value="">선택</option>${opts(["중1", "중2", "중3", "고1", "고2", "고3", "교사", "교역자"])}<option hidden>예비대</option></select></label>
  <label>성별<select data-k="sex"><option value="">선택</option>${opts(["남", "여"])}</select></label>
  <label class="w">특이사항<input data-k="note" maxlength="200"></label>
  <button type="button" class="x" aria-label="이 줄 지우기">×</button>
  <div class="cks"><span class="badge" hidden>담당자</span><label class="s"><input type="radio" name="repPick" data-k="rep">대표자</label><label class="s"><input type="checkbox" data-k="gospel">복음학교</label><label class="s"><input type="checkbox" data-k="uni">예비대</label><label class="a"><input type="checkbox" data-k="stay">상주</label></div>
  <div class="more" hidden><label class="w"><span class="req">연락처</span><input data-k="tel" type="tel" maxlength="30"></label></div>`;
  return r;
};
const addRow = () => { if (rows.children.length < 150) rows.append(newRow()); renum(); return rows.lastElementChild; };
const read = () => [...rows.children].map(r => ({ r, v: Object.fromEntries([...r.querySelectorAll("[data-k]")].map(e => [e.dataset.k, /checkbox|radio/.test(e.type) ? e.checked : e.value.trim()])) }));
const used = ({ r, v }) => r === mgrRow || v.name || v.grade || v.sex || v.note || v.rep || v.gospel || v.uni || v.stay;

function renum() {
  // 담당자가 입회하면 명단 첫 줄에 들어갑니다
  if (form.mgrJoin.value === "O" && !mgrRow) { mgrRow = newRow(); mgrRow.classList.add("mgr"); rows.prepend(mgrRow); }
  if (form.mgrJoin.value !== "O" && mgrRow) { mgrRow.remove(); mgrRow = null; }
  if (mgrRow) {
    const q = k => mgrRow.querySelector(`[data-k=${k}]`);
    q("name").value = form.mgrName.value; q("name").readOnly = true;
    q("grade").value = form.mgrType.value; q("grade").disabled = true;
    q("stay").checked = form.mgrStay.value === "O"; q("stay").disabled = true;
    mgrRow.querySelector(".badge").hidden = false;
  }
  read().forEach(({ r, v }, i) => {
    const q = k => r.querySelector(`[data-k=${k}]`), g = q("grade");
    r.querySelector(".num").textContent = i + 1;
    r.querySelector(".x").hidden = r === mgrRow || rows.children.length < 2;
    const a = adult(v.grade);
    if (a) for (const k of ["rep", "gospel", "uni"]) q(k).checked = false; else if (r !== mgrRow) q("stay").checked = false;
    const uni = q("uni").checked;
    if (r !== mgrRow) { if (uni) g.value = "예비대"; else if (g.value === "예비대") g.value = ""; g.disabled = uni; }
    r.querySelectorAll(".s").forEach(x => x.hidden = a || r === mgrRow);
    r.querySelector(".a").hidden = !a && r !== mgrRow;
    r.querySelector(".more").hidden = !q("rep").checked && !uni;
  });
  const list = read().filter(o => o.v.name), n = f => list.filter(o => f(o.v.grade)).length, t = n(g => g === "교사"), p = n(g => g === "교역자");
  $("count").textContent = `모두 ${list.length}명${t ? ` · 교사 ${t}` : ""}${p ? ` · 교역자 ${p}` : ""}`;
  pay($("payForm"), list.map(o => o.v), form.small.value);
}

/* 재정입회 금액 (금액은 data.js 의 fees 와 deposit, 구글 스크립트의 FEE 와 같아야 합니다) */
function pay(box, list, small) {
  if (!list.length || !small) { box.innerHTML = `<p class="small" style="margin-top:8px">미자립교회 여부와 명단을 적으시면 금액이 나옵니다.</p>`; return; }
  const price = id => D.fees.find(f => f.id === id).price;
  const cheap = small === "O" ? list.length : list.filter(v => adult(v.grade)).length, full = list.length - cheap;
  const total = full * price("early") + cheap * price("small"), now = list.length * D.deposit;
  const how = [full && `${won(price("early"))} × ${full}명`, cheap && `${small === "O" ? "미래자립교회" : "교사·교역자"} ${won(price("small"))} × ${cheap}명`].filter(Boolean).join(" + ");
  box.innerHTML = `<div class="now"><span>선입회 때 입금할 금액<br><small class="small">1인 ${won(D.deposit)} × ${list.length}명</small></span><b>${won(now)}</b></div>
    <div><span>대회 당일에 낼 금액</span><b>${won(total - now)}</b></div>
    <div><span>총 금액<br><small class="small">${how}</small></span><b>${won(total)}</b></div>`;
}

for (let i = 0; i < 5; i++) rows.append(newRow());
renum();
$("add").onclick = () => addRow().querySelector("input").focus();
$("add5").onclick = () => { for (let i = 0; i < 5; i++) addRow(); };
form.addEventListener("click", e => { if (e.target.classList.contains("x")) { e.target.closest(".row").remove(); renum(); } });
form.addEventListener("input", e => {
  dirty = true; e.target.classList.remove("bad"); $("msg").textContent = "";
  if (e.target.type === "radio") form.querySelectorAll(`label.bad:has([name=${e.target.name}])`).forEach(x => x.classList.remove("bad"));
  renum();
});
addEventListener("beforeunload", e => { if (dirty) e.preventDefault(); });

/* 제출 */
const id = crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2);
form.onsubmit = async e => {
  e.preventDefault();
  form.querySelectorAll(".bad").forEach(x => x.classList.remove("bad"));
  const bad = [], miss = el => { el.classList.add("bad"); bad.push(el); };
  form.querySelectorAll("[required]").forEach(i => { if (!i.value.trim() || !i.checkValidity()) miss(i); });
  for (const k of ["small", "mgrType", "mgrJoin", "mgrStay"]) if (!form[k].value) form[k].forEach(x => miss(x.parentNode));
  const list = read().filter(used), kids = list.filter(o => o.r !== mgrRow && !adult(o.v.grade));
  const need = (o, keys) => keys.forEach(k => { if (!o.v[k]) miss(o.r.querySelector(`[data-k=${k}]`)); });
  list.forEach(o => { need(o, o.r === mgrRow ? ["sex"] : ["name", "grade", "sex"]); if (o.v.rep || o.v.uni) need(o, ["tel"]); });
  const noKid = !kids.length, noRep = !kids.some(o => o.v.rep);
  if (noRep) { const t = noKid ? read().find(o => o.r !== mgrRow && !adult(o.v.grade)) : kids[0]; miss(t ? t.r.querySelector("[data-k=rep]").parentNode : $("add")); }
  if (!form.agree1.checked) miss(form.agree1); if (!form.agree2.checked) miss(form.agree2);
  if (bad.length) {
    const first = bad.sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1)[0];
    $("msg").textContent = (noKid ? "명단에 운동원을 적어 주시기 바랍니다. " : noRep ? "명단에서 대표자 1명을 골라 주시기 바랍니다. " : "") + "빠지거나 잘못 적힌 칸이 있습니다. 붉은 칸을 확인해 주시기 바랍니다.";
    first.scrollIntoView({ block: "center" }); (first.querySelector("input") || first).focus({ preventScroll: true }); return;
  }
  const people = list.map(({ r, v }) => ({ name: v.name, grade: v.grade, sex: v.sex, note: v.note, rep: v.rep, gospel: v.gospel, uni: v.uni, stay: v.stay, mgr: r === mgrRow, tel: v.rep || v.uni ? v.tel : "" }));
  const data = { id, website: form.website.value, agree: true, people };
  for (const k of ["church", "churchTel", "small", "mgrName", "mgrRole", "mgrTel", "mgrMail", "mgrType", "mgrJoin", "mgrStay"]) data[k] = form[k].value.trim();
  $("send").disabled = true; $("send").textContent = "보내는 중입니다…"; $("msg").textContent = "";
  try {
    // text/plain 으로 보내야 구글 스크립트가 받을 수 있습니다
    const res = await (await fetch(D.applyUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data) })).json();
    if (!res.ok) throw new Error(res.error || "");
    dirty = false; form.hidden = true; $("done").hidden = false;
    const n = g => people.filter(p => g ? p.grade === g : !adult(p.grade)).length;
    $("doneP").textContent = [data.church, `운동원 ${n()}명`, n("교사") && `교사 ${n("교사")}명`, n("교역자") && `교역자 ${n("교역자")}명`, `접수번호 ${res.no}`].filter(Boolean).join(" · ");
    pay($("payDone"), people, data.small);
    // 선입회 확인 문자: 신청한 교회 이름과 금액이 들어갑니다
    const msg = `[2027 겨울 중고생대회] ${data.church} 선입회 신청(접수번호 ${res.no}, ${people.length}명)과 선입회금 ${won(people.length * D.deposit)} 입금을 마쳤습니다. 선입회 확인 부탁드립니다.`;
    $("smsWho").textContent = `${D.manager.name} (${D.manager.tel})`; $("smsTxt").textContent = "문자 내용: " + msg;
    $("sms").href = `sms:${D.manager.tel}${/iPhone|iPad|Mac/.test(navigator.userAgent) ? "&" : "?"}body=${encodeURIComponent(msg)}`;
    $("doneCard").focus(); scrollTo(0, 0);
  } catch (err) {
    $("msg").textContent = `접수를 확인하지 못했습니다. ${/[가-힣]/.test(err.message) ? err.message + " " : ""}적으신 내용은 그대로 있으니 잠시 뒤 다시 눌러 주시기 바랍니다. 두 번 접수되지 않습니다. 계속 안 되면 ${who}에게 연락해 주시기 바랍니다.`;
  }
  $("send").disabled = false; $("send").textContent = "신청서 제출하기";
};
}
