{
const $ = id => document.getElementById(id), D = DATA;
const won = n => n.toLocaleString("ko-KR") + "원";
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;

/* 제목: 흩어진 글자가 모입니다 */
$("title").insertAdjacentHTML("beforeend", LETTERS.map(([x, y, w], i) => {
  const a = i * 2.4, s = 90 + (i * 53) % 130;
  return `<img alt="" src="images/t${String(i + 1).padStart(2, "0")}.webp" style="left:${x}%;top:${y}%;width:${w}%;--x:${Math.round(Math.cos(a) * s)}px;--y:${Math.round(Math.sin(a) * s + 60)}px;--r:${(i * 37) % 70 - 35}deg">`;
}).join(""));

/* 디데이 (한국 시간 기준) */
{
  const day = s => Date.parse(s + "T00:00:00Z") / 864e5, now = Math.floor((Date.now() + 324e5) / 864e5);
  const early = day(D.earlyEnd) - now, open = day(D.start) - now, n = d => d ? "D-" + d : "D-DAY";
  $("dday").textContent = early >= 0 ? `선입회 마감 ${n(early)}` : open > 0 ? `대회까지 ${n(open)}` : now <= day(D.end) ? `대회 ${1 - open}일차` : "함께해 주셔서 감사합니다";
}

/* 시간표 */
$("tabs").innerHTML = `<button data-day="all" aria-pressed="true">전체<small>4일</small></button>` + D.days.map((d, i) => `<button data-day="${i + 1}" aria-pressed="false">${i + 1}일차<small>${d}</small></button>`).join("");
$("tabs").onclick = e => {
  const b = e.target.closest("button"); if (!b) return;
  $("grid").dataset.d = b.dataset.day;
  for (const x of $("tabs").children) x.setAttribute("aria-pressed", x === b);
};
{
  const [H0, H1] = D.hours, box = ([a, b]) => `--a:${a - H0};--n:${b - a}`;
  const icon = {
    party: '<path d="M4 20l5-13 8 8zM14 6c0-2 1-3 3-3M18 10c2-1 3 0 3 1M14 10l5-5M20 5h.01M12 3h.01"/>',
    home: '<path d="M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-6h4v6"/>',
  };
  const card = e => {
    if (e.kind === "note") return `<div class="ev note" style="${box(e.at)}"><svg viewBox="0 0 24 24" aria-hidden="true">${icon[e.icon]}</svg><b>${e.name}</b><small>${e.sub}</small></div>`;
    const len = e.at[1] - e.at[0], tag = e.to ? "a" : "div";
    return `<${tag} class="ev ${e.kind}${len < .8 ? " slim" : ""}" style="${box(e.at)}"${e.to ? ` href="#${e.to}"` : ""}>${e.time ? `<time>${e.time}</time>` : ""}<b>${e.name}</b>${e.sub ? `<small>${e.sub}</small>` : ""}${e.to ? '<i aria-hidden="true"></i><span class="sr">설명 보기</span>' : ""}</${tag}>`;
  };
  $("grid").style.setProperty("--len", H1 - H0);
  $("grid").innerHTML = `<div class="axis" aria-hidden="true">${Array.from({ length: H1 - H0 }, (_, i) => `<span style="--a:${i}">${String(H0 + i).padStart(2, "0")}</span>`).join("")}</div>` +
    D.table.map((day, i) => `<div class="day d${i + 1}"><h3>${i + 1}일차<small>${D.days[i]}</small></h3><div class="col">${day.map(card).join("")}</div></div>`).join("");
}

/* 강사 · 찬양 · 입회비 */
$("progs").innerHTML = D.programs.map(p => `<article class="prog${p.main ? " lead-sp" : ""}" id="${p.id}">
  ${p.when ? `<span class="chip">${p.when}</span>` : ""}<h3>${p.name}</h3>${p.text ? `<p>${p.text}</p>` : ""}
  ${p.talks ? `<ul class="talks">${p.talks.map(([n, t, v]) => `<li>${n ? `<em>${n}</em>` : ""}<strong>${t}</strong><span>${v}</span></li>`).join("")}</ul>` : ""}
  ${p.who ? `<div class="who"><img src="images/${p.who.img}.webp" alt="${p.who.name}" loading="lazy"><div><span class="tag">${p.who.tag}</span><strong>${p.who.name}</strong><p>${p.who.org}</p></div></div>` : ""}
  ${p.praise ? `<div class="praise"><img src="images/braga.webp" alt="브라가 찬양팀 단체 사진" loading="lazy"><p><span class="tag">찬양</span><strong>브라가 찬양팀</strong></p><a href="#songs">찬양 목록 보기 →</a></div>` : ""}
  ${p.tip ? `<p class="tip">${p.tip}</p>` : ""}
  <p class="go">${p.more ? `<a href="${p.more[0]}">${p.more[1]} →</a>` : ""}<a href="#timetable">시간표로 ↑</a></p></article>`).join("");
$("yt").href = D.playlist;
$("songlist").innerHTML = D.songs.map(g => `<div><h3><small>${g.when}</small>${g.name}</h3><ol>${g.list.map(([t, by]) => `<li><b>${t}</b><span>${by}</span></li>`).join("")}</ol></div>`).join("");
$("fees").innerHTML = D.fees.map(f => `<li class="card">${f.name}<strong>${f.price / 1e4}만원</strong><span class="small">${f.note}</span></li>`).join("");

/* 입회비 계산 */
$("calc").innerHTML = D.fees.map(f => `<div><label for="n-${f.id}">${f.name}<small>${won(f.price)}</small></label><input id="n-${f.id}" type="number" inputmode="numeric" min="0" max="999" placeholder="0"><span>명</span></div>`).join("");
const sum = () => {
  const n = Object.fromEntries(D.fees.map(f => [f.id, Math.max(0, Math.floor(+$("n-" + f.id).value || 0))]));
  const all = n.early + n.day + n.small, total = D.fees.reduce((a, f) => a + n[f.id] * f.price, 0), now = (n.early + n.small) * D.deposit;
  $("sum").innerHTML = all ? `<span class="small">선입회 때 입금할 금액</span><br><span class="big">${won(now)}</span><br>대회 당일에 낼 금액 <b>${won(total - now)}</b><br>총 금액 <b>${won(total)}</b> (${all}명)` : "인원을 입력하면 금액이 나옵니다.";
};
$("calc").oninput = sum; sum();

$("online").hidden = !D.applyUrl || Date.now() >= Date.parse(D.earlyEnd + "T23:59:59+09:00");

/* 메일 · 문자 */
$("mailtxt").textContent = D.mail; $("acct").textContent = D.account; $("mgr").textContent = `${D.manager.name} (${D.manager.tel})`;
const fill = () => {
  const c = $("church").value.trim() || "OO교회", e = encodeURIComponent;
  const msg = `[2027 겨울 중고생대회] ${c} 입회 원서 제출과 입금을 마쳤습니다. 선입회 확인 부탁드립니다.`;
  $("mail").href = `mailto:${D.mail}?subject=${e(`[2027 겨울 중고생대회] ${c} 입회 원서`)}`;
  $("sms").href = `sms:${D.manager.tel}${/iPhone|iPad|Mac/.test(navigator.userAgent) ? "&" : "?"}body=${e(msg)}`;
  $("smstxt").textContent = "문자 내용: " + msg;
};
$("church").oninput = fill; fill();

/* 복사 · 공유 */
let timer;
const toast = t => { $("toast").textContent = t; $("toast").classList.add("on"); clearTimeout(timer); timer = setTimeout(() => $("toast").classList.remove("on"), 2200); };
const copy = async (t, ok) => { try { await navigator.clipboard.writeText(t); toast(ok); } catch { toast("복사하지 못했습니다. 길게 눌러 복사해 주세요."); } };
const texts = { mail: [D.mail, "메일 주소를 복사했습니다"], account: ["농협 " + D.account, "계좌번호를 복사했습니다"], address: ["경남 창녕군 장마면 창녕장마로 301", "주소를 복사했습니다"] };
document.querySelectorAll("[data-copy]").forEach(b => b.onclick = () => copy(...texts[b.dataset.copy]));
$("share").onclick = async () => {
  if (navigator.share) try { return await navigator.share({ title: document.title, url: location.href }); } catch (e) { if (e.name === "AbortError") return; }
  copy(location.href, "페이지 주소를 복사했습니다");
};

/* 메뉴 현재 위치 */
const links = [...document.querySelectorAll("nav a")];
const spy = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  links.forEach(a => { const on = a.hash === "#" + e.target.id; a.classList.toggle("on", on); if (on) a.parentNode.scrollTo({ left: a.offsetLeft - innerWidth / 2 + 40, behavior: "smooth" }); });
}), { rootMargin: "-35% 0px -60%" });
document.querySelectorAll("section").forEach(s => spy.observe(s));

/* 눈 */
if (!calm) {
  const cv = $("snow"), g = cv.getContext("2d"); let W, H;
  const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; }; size(); addEventListener("resize", size);
  const fl = Array.from({ length: 46 }, (_, i) => ({ x: Math.random(), y: Math.random(), r: i % 9 ? 1.5 + Math.random() * 3.5 : 13 + Math.random() * 12, v: .25 + Math.random() * .5, p: Math.random() * 6 }));
  let last = 0;
  const draw = t => {
    requestAnimationFrame(draw); if (t - last < 33) return; last = t;
    g.clearRect(0, 0, W, H); g.fillStyle = g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 1.6; g.lineCap = "round";
    for (const f of fl) {
      f.y += f.v / 500; if (f.y > 1.05) f.y = -.05;
      const x = f.x * W + Math.sin(t / 2600 + f.p) * 18, y = f.y * H;
      if (f.r < 9) { g.beginPath(); g.arc(x, y, f.r, 0, 7); g.fill(); continue; }
      g.save(); g.translate(x, y); g.rotate(t / 9000 + f.p); g.beginPath();
      for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); const r = f.r; g.moveTo(0, 0); g.lineTo(0, r); for (const q of [.5, .75]) { g.moveTo(-r * .2, r * (q + .18)); g.lineTo(0, r * q); g.lineTo(r * .2, r * (q + .18)); } }
      g.stroke(); g.restore();
    }
  };
  requestAnimationFrame(draw);
}
}
