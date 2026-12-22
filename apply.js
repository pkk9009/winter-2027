{
const $ = id => document.getElementById(id), form = $("form"), D = DATA;
const who = `${D.manager.name}(${D.manager.tel})`;
document.querySelectorAll("[data-who]").forEach(x => x.innerHTML = `${D.manager.name} <a href="tel:${D.manager.tel}">${D.manager.tel}</a>`); $("acct").textContent = D.account;

/* 접수 가능 여부 */
const over = Date.now() >= Date.parse(D.earlyEnd + "T23:59:59+09:00");
if (over || !D.applyUrl) {
  form.hidden = true; $("closed").hidden = false;
  $("closedT").textContent = over ? "선입회 신청이 마감되었습니다" : "온라인 신청을 준비하고 있습니다";
  $("closedP").textContent = `문의: ${who}`;
}

/* 명단 줄 */
let dirty = false;
const sex = `<option value="">선택</option><option>남</option><option>여</option>`;
const grades = ["중1", "중2", "중3", "고1", "고2", "고3"].map(g => `<option>${g}</option>`).join("");
const addKid = () => {
  if ($("rows").children.length >= 150) return $("rows").lastElementChild;
  const r = document.createElement("div"); r.className = "row";
  r.innerHTML = `<span class="num"></span>
  <label class="w">이름<input data-k="name" maxlength="30"></label>
  <label>학년<select data-k="grade"><option value="">선택</option>${grades}<option hidden>예비대</option></select></label>
  <label>성별<select data-k="sex">${sex}</select></label>
  <label class="w">특이사항<input data-k="note" maxlength="200"></label>
  <button type="button" class="x" aria-label="이 줄 지우기">×</button>
  <div class="cks"><label><input type="radio" name="repPick" data-k="rep">대표자</label><label><input type="checkbox" data-k="gospel">복음학교</label><label><input type="checkbox" data-k="uni">예비대</label></div>
  <div class="more" hidden><label class="w"><span class="req">연락처</span><input data-k="tel" type="tel" maxlength="30"></label><label class="u"><span class="req">나이</span><input data-k="age" inputmode="numeric" maxlength="3" value="20"></label><label class="u"><span class="req">진학 예정 학교</span><input data-k="school" maxlength="60"></label><p class="u small">예비대 운동원 본인에게 개인정보 제공 동의를 받아 주시기 바랍니다.</p></div>`;
  $("rows").append(r); renum(); return r;
};
const read = () => [...$("rows").children].map(r => ({ r, v: Object.fromEntries([...r.querySelectorAll("[data-k]")].map(e => [e.dataset.k, /checkbox|radio/.test(e.type) ? e.checked : e.value.trim()])) }));
const used = ({ v }) => v.name || v.grade || v.sex || v.note || v.rep || v.gospel || v.uni;
function renum() {
  read().forEach(({ r, v }, i) => {
    const q = k => r.querySelector(`[data-k=${k}]`), g = q("grade");
    r.querySelector(".num").textContent = i + 1; r.querySelector(".x").hidden = $("rows").children.length < 2;
    if (v.uni) g.value = "예비대"; else if (g.value === "예비대") g.value = "";
    g.disabled = v.uni;
    r.querySelector(".more").hidden = !v.rep && !v.uni;
    r.querySelectorAll(".u").forEach(x => x.hidden = !v.uni);
  });
  $("count").textContent = `모두 ${read().filter(o => o.v.name).length}명`;
}
for (let i = 0; i < 5; i++) addKid();
$("add").onclick = () => addKid().querySelector("input").focus();
$("add5").onclick = () => { for (let i = 0; i < 5; i++) addKid(); };
form.addEventListener("click", e => { if (e.target.classList.contains("x")) { e.target.closest(".row").remove(); renum(); } });

form.addEventListener("input", e => { dirty = true; e.target.classList.remove("bad"); if (e.target.type === "radio") form.querySelectorAll(`label.bad:has([name=${e.target.name}])`).forEach(x => x.classList.remove("bad")); $("msg").textContent = ""; renum(); });
addEventListener("beforeunload", e => { if (dirty) e.preventDefault(); });

/* 제출 */
const id = crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2);
form.onsubmit = async e => {
  e.preventDefault();
  form.querySelectorAll(".bad").forEach(x => x.classList.remove("bad"));
  const bad = [], miss = el => { el.classList.add("bad"); bad.push(el); };
  form.querySelectorAll("[required]").forEach(i => { if (!i.value.trim() || !i.checkValidity()) miss(i); });
  if (!form.small.value) miss(form.small[0].closest(".pick").firstElementChild);
  let kids = read().filter(used); if (!kids.length) kids = read().slice(0, 1);
  const need = (o, keys) => keys.forEach(k => { if (!o.v[k]) miss(o.r.querySelector(`[data-k=${k}]`)); });
  kids.forEach(o => { need(o, ["name", "grade", "sex"]); if (o.v.rep || o.v.uni) need(o, ["tel"]); if (o.v.uni) need(o, ["age", "school"]); });
  const noRep = !kids.some(o => o.v.rep); if (noRep) miss(kids[0].r.querySelector("[data-k=rep]").parentNode);
  if (!form.agree1.checked) miss(form.agree1); if (!form.agree2.checked) miss(form.agree2);
  if (bad.length) {
    const first = bad.sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1)[0];
    $("msg").textContent = (noRep ? "명단에서 대표자 1명을 골라 주시기 바랍니다. " : "") + "빠지거나 잘못 적힌 칸이 있습니다. 붉은 칸을 확인해 주시기 바랍니다.";
    first.scrollIntoView({ block: "center" }); (first.matches("input,select") ? first : first.querySelector("input")).focus({ preventScroll: true }); return;
  }
  const data = { id, website: form.website.value, agree: true, small: form.small.value, kids: kids.map(({ v }) => ({ ...v, tel: v.rep || v.uni ? v.tel : "", age: v.uni ? v.age : "", school: v.uni ? v.school : "" })) };
  for (const k of ["church", "churchTel", "mgrName", "mgrRole", "mgrTel", "mgrMail"]) data[k] = form[k].value.trim();
  $("send").disabled = true; $("send").textContent = "보내는 중입니다…"; $("msg").textContent = "";
  try {
    // text/plain 으로 보내야 구글 스크립트가 받을 수 있습니다
    const res = await (await fetch(D.applyUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data) })).json();
    if (!res.ok) throw new Error(res.error || "");
    dirty = false; form.hidden = true; $("done").hidden = false;
    $("doneP").textContent = `${data.church} · 운동원 ${data.kids.length}명${data.kids.some(k => k.uni) ? ` (예비대 ${data.kids.filter(k => k.uni).length}명)` : ""} · 접수번호 ${res.no}`;
    $("doneCard").focus(); scrollTo(0, 0);
  } catch (err) {
    $("msg").textContent = `접수를 확인하지 못했습니다. ${/[가-힣]/.test(err.message) ? err.message + " " : ""}적으신 내용은 그대로 있으니 잠시 뒤 다시 눌러 주시기 바랍니다. 두 번 접수되지 않습니다. 계속 안 되면 ${who}에게 연락해 주시기 바랍니다.`;
  }
  $("send").disabled = false; $("send").textContent = "신청서 제출하기";
};
}
