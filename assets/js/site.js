import { sb, SB_URL, esc, imgUrl, isVid } from "./sb.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fmt = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
$(".menu")?.addEventListener("click", (e) => { const n = $("nav"); const o = n.classList.toggle("open"); e.currentTarget.setAttribute("aria-expanded", o); });

// Editable site text (managed in the staff dashboard)
sb.from("site_content").select("key,value").then(({ data }) => {
  const c = Object.fromEntries((data || []).map((r) => [r.key, r.value]));
  $$("[data-c]").forEach((el) => { const v = c[el.dataset.c]; if (v) el.textContent = v; else if (el.hasAttribute("data-hide-empty")) el.closest(".ci,li,p")?.setAttribute("hidden", ""); });
  if (c.announcement) { const a = document.createElement("div"); a.className = "ann"; a.textContent = c.announcement; document.body.prepend(a); }
});
const news = $("[data-news]"), ev = $("[data-events]"), gal = $("[data-gallery]");
if (news) sb.from("news").select("*").order("published_on", { ascending: false }).limit(+news.dataset.news || 50).then(({ data }) => {
  news.innerHTML = data?.length ? data.map((n) => `<article class="card"><p class="tag">${fmt(n.published_on)}</p><h3>${esc(n.title)}</h3><p>${esc(n.body).replace(/\n/g, "<br>")}</p></article>`).join("") : `<p class="note">No news yet. Please check back soon.</p>`;
});
if (ev) sb.from("events").select("*").gte("event_date", new Date().toISOString().slice(0, 10)).order("event_date").limit(20).then(({ data }) => {
  ev.innerHTML = data?.length ? data.map((n) => `<article class="card"><p class="tag">${fmt(n.event_date)}</p><h3>${esc(n.title)}</h3><p>${esc(n.description)}</p></article>`).join("") : `<p class="note">No upcoming events at the moment.</p>`;
});
if (gal) sb.from("gallery").select("*").order("created_at", { ascending: false }).limit(+gal.dataset.gallery || 60).then(({ data }) => {
  gal.innerHTML = data?.length ? data.map((g) => `<div><figure class="fig">${isVid(g.path) ? `<video src="${esc(imgUrl(g.path))}" controls preload="metadata" playsinline aria-label="${esc(g.caption || "Cambridge College gallery video")}" width="400" height="300"></video>` : `<img src="${esc(imgUrl(g.path))}" alt="${esc(g.caption || "Cambridge College gallery photo")}" loading="lazy" width="400" height="300">`}</figure>${g.caption ? `<p class="cap">${esc(g.caption)}</p>` : ""}</div>`).join("") : `<p class="note">Photos and videos will appear here soon.</p>`;
});

// Forms: sent to the secure submit-form function
const prog = new URLSearchParams(location.search).get("prog");
if (prog && $("#prog")) [...$("#prog").options].forEach((o) => { if (o.value === prog) o.selected = true; });
$$("form[data-form]").forEach((f) => f.addEventListener("submit", async (e) => {
  e.preventDefault();
  const out = $(".out", f), btn = $("button[type=submit]", f);
  const body = Object.fromEntries(new FormData(f)); body.type = f.dataset.form;
  btn.disabled = true; out.className = "out"; out.textContent = "Sending...";
  try {
    const r = await fetch(`${SB_URL}/functions/v1/submit-form`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Something went wrong");
    f.reset(); out.className = "out ok"; out.textContent = "Thank you. We have received your message and will be in touch.";
  } catch (x) { out.className = "out err"; out.textContent = x.message; }
  btn.disabled = false;
}));
