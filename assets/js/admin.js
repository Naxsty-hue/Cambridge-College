import { sb, SB_URL, esc, imgUrl, isVid } from "./sb.js";
const $ = (s, r = document) => r.querySelector(s), app = $("#app");
const FIELDS = [["welcome", "Welcome message"], ["history", "School history"], ["vision", "Vision"], ["mission", "Mission"], ["values", "Core values"], ["principal", "Principal and leadership"], ["facilities", "Facilities text"], ["phone", "Phone number"], ["email", "Contact email"], ["address", "Address"], ["hours", "Opening hours"], ["announcement", "Banner announcement (shows on every page)"]];
let role, uid, tab = "applications";
const say = (t, bad) => { const m = $("#msg"); m.textContent = t; m.className = bad ? "err" : "ok"; };
const date = (d) => new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

const { data: { session } } = await sb.auth.getSession();
if (!session) location.replace("/login/");
else {
  uid = session.user.id;
  const { data } = await sb.from("staff").select("role").eq("user_id", uid).maybeSingle();
  if (!data) { app.innerHTML = `<p class="err">This account is not on the staff list. Ask an admin to add you.</p><button class="btn n" id="so">Sign out</button>`; $("#so").onclick = out; }
  else { role = data.role; shell(); go(); }
}
async function out() { await sb.auth.signOut(); location.href = "/login/"; }
function shell() {
  const tabs = ["applications", "enquiries", "news", "events", "gallery", "content", ...(role === "admin" ? ["staff"] : []), "account"];
  app.innerHTML = `<div class="tabs" role="tablist">${tabs.map((t) => `<button data-t="${t}">${t === "content" ? "Site text" : t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</div><p id="msg" role="status"></p><div id="panel"></div>`;
  app.querySelector(".tabs").onclick = (e) => { const t = e.target.dataset.t; if (t) { tab = t; go(); } };
  $("#panel").onclick = click; $("#panel").onchange = change; $("#panel").onsubmit = submit;
}
async function go() {
  [...app.querySelectorAll(".tabs button")].forEach((b) => b.setAttribute("aria-pressed", b.dataset.t === tab));
  say(""); const p = $("#panel"); p.innerHTML = "Loading...";
  const q = (t, o = "created_at") => sb.from(t).select("*").order(o, { ascending: false });
  if (tab === "applications") { const { data } = await q("applications"); p.innerHTML = data.length ? data.map((a) => `<div class="card stack"><div class="kv"><b>Student</b><span>${esc(a.name)}</span><b>Date of birth</b><span>${esc(a.dob)}</span><b>Parent/guardian</b><span>${esc(a.guardian)}</span><b>Email</b><span><a href="mailto:${esc(a.email)}">${esc(a.email)}</a></span><b>Phone</b><span>${esc(a.phone)}</span><b>Programme</b><span>${esc(a.prog)}</span><b>Previous school</b><span>${esc(a.school)}</span><b>Message</b><span>${esc(a.msg)}</span><b>Received</b><span>${date(a.created_at)}</span></div><div class="row"><select data-st="applications|${a.id}">${["pending", "accepted", "rejected"].map((s) => `<option ${s === a.status ? "selected" : ""}>${s}</option>`).join("")}</select><button class="btn s d" data-del="applications|${a.id}">Delete</button></div></div>`).join("") : "<p>No applications yet.</p>"; }
  else if (tab === "enquiries") { const { data } = await q("enquiries"); p.innerHTML = data.length ? data.map((a) => `<div class="card stack"><div class="kv"><b>Name</b><span>${esc(a.name)}</span><b>Email</b><span><a href="mailto:${esc(a.email)}">${esc(a.email)}</a></span><b>Message</b><span>${esc(a.message)}</span><b>Received</b><span>${date(a.created_at)}</span></div><div class="row"><select data-st="enquiries|${a.id}">${["pending", "handled"].map((s) => `<option ${s === a.status ? "selected" : ""}>${s}</option>`).join("")}</select><button class="btn s d" data-del="enquiries|${a.id}">Delete</button></div></div>`).join("") : "<p>No enquiries yet.</p>"; }
  else if (tab === "news") { const { data } = await q("news", "published_on"); p.innerHTML = `<form class="card" data-f="news"><h3>Post news</h3><label for="a">Title</label><input id="a" name="title" required maxlength="200"><label for="b">Text</label><textarea id="b" name="body" required maxlength="20000"></textarea><label for="c">Date</label><input id="c" name="published_on" type="date" required value="${new Date().toISOString().slice(0, 10)}"><br><button class="btn" type="submit">Publish</button></form><h3>Published</h3>${data.map((n) => `<div class="card row"><span><b>${esc(n.title)}</b> <span class="note">${esc(n.published_on)}</span></span><button class="btn s d" data-del="news|${n.id}">Delete</button></div>`).join("") || "<p>None yet.</p>"}`; }
  else if (tab === "events") { const { data } = await q("events", "event_date"); p.innerHTML = `<form class="card" data-f="events"><h3>Add event</h3><label for="a">Title</label><input id="a" name="title" required maxlength="200"><label for="c">Date</label><input id="c" name="event_date" type="date" required><label for="b">Details</label><textarea id="b" name="description" maxlength="3000"></textarea><br><button class="btn" type="submit">Add event</button></form><h3>Events</h3>${data.map((n) => `<div class="card row"><span><b>${esc(n.title)}</b> <span class="note">${esc(n.event_date)}</span></span><button class="btn s d" data-del="events|${n.id}">Delete</button></div>`).join("") || "<p>None yet.</p>"}`; }
  else if (tab === "gallery") { const { data } = await q("gallery"); p.innerHTML = `<form class="card" data-f="gallery"><h3>Upload photos or videos</h3><label for="a">Choose photos (JPEG, PNG or WebP) or videos (MP4 or WebM, up to 50 MB each)</label><input id="a" type="file" accept="image/*,video/mp4,video/webm" multiple required><label for="b">Caption (optional)</label><input id="b" maxlength="300"><br><button class="btn" type="submit">Upload</button></form><h3>Gallery</h3><div class="grid">${data.map((g) => `<div class="card stack">${isVid(g.path) ? `<video class="thumb" src="${esc(imgUrl(g.path))}" controls preload="metadata" playsinline></video>` : `<img class="thumb" src="${esc(imgUrl(g.path))}" alt="${esc(g.caption)}">`}<span>${esc(g.caption)}</span><button class="btn s d" data-del="gallery|${g.id}|${esc(g.path)}">Delete</button></div>`).join("") || "<p>None yet.</p>"}</div>`; }
  else if (tab === "content") { const { data } = await sb.from("site_content").select("*"); const c = Object.fromEntries(data.map((r) => [r.key, r.value])); p.innerHTML = `<form class="card" data-f="content"><h3>Website text</h3><p class="note">Leave a box empty to show the default text.</p>${FIELDS.map(([k, l]) => `<label for="f_${k}">${l}</label><textarea id="f_${k}" name="${k}" maxlength="20000">${esc(c[k] || "")}</textarea>`).join("")}<br><button class="btn" type="submit">Save</button></form>`; }
  else if (tab === "staff") { const { data } = await sb.from("staff").select("*").order("created_at"); p.innerHTML = `<form class="card" data-f="invite"><h3>Invite a person</h3><label for="a">Email</label><input id="a" name="email" type="email" required><label for="b">Level</label><select id="b" name="role"><option value="staff">Staff (daily work only)</option><option value="admin">Admin (can also invite and remove people)</option></select><br><button class="btn" type="submit">Send invite</button></form><h3>People with access</h3>${data.map((s) => `<div class="card row"><span><b>${esc(s.email)}</b></span>${s.user_id === uid ? `<span class="note">You (${esc(s.role)})</span>` : `<select data-role="${s.user_id}">${["staff", "admin"].map((r) => `<option ${r === s.role ? "selected" : ""}>${r}</option>`).join("")}</select><button class="btn s d" data-del="staff|${s.user_id}">Remove</button>`}</div>`).join("")}`; }
  else { p.innerHTML = `<form class="card" data-f="pw"><h3>Change my password</h3><label for="a">New password (at least 10 characters)</label><input id="a" type="password" minlength="10" required autocomplete="new-password"><br><button class="btn" type="submit">Update password</button></form><p><button class="btn n" data-so>Sign out</button></p>`; }
}
async function click(e) {
  const b = e.target.closest("button"); if (!b) return;
  if (b.hasAttribute("data-so")) return out();
  const d = b.dataset.del; if (!d) return;
  const [t, id, path] = d.split("|");
  if (!confirm("Delete this permanently?")) return;
  if (path) await sb.storage.from("gallery").remove([path]);
  const { error } = await sb.from(t).delete().eq(t === "staff" ? "user_id" : "id", id);
  error ? say("Could not delete.", true) : go();
}
async function change(e) {
  const el = e.target;
  if (el.dataset.st) { const [t, id] = el.dataset.st.split("|"); const { error } = await sb.from(t).update({ status: el.value }).eq("id", id); say(error ? "Could not update." : "Saved.", !!error); }
  if (el.dataset.role) { const { error } = await sb.from("staff").update({ role: el.value }).eq("user_id", el.dataset.role); say(error ? "Could not update." : "Level changed.", !!error); }
}
const shrink = (file) => new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); const s = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); c.toBlob((bl) => (bl ? ok(bl) : no()), "image/jpeg", 0.82); }; im.onerror = no; im.src = u; });
async function submit(e) {
  e.preventDefault(); const f = e.target, k = f.dataset.f, fd = Object.fromEntries(new FormData(f)); say("Working...");
  try {
    if (k === "news" || k === "events") { const { error } = await sb.from(k).insert(fd); if (error) throw error; }
    else if (k === "gallery") { let n = 0; for (const file of f.querySelector("input[type=file]").files) { const vid = /^video\/(mp4|webm)$/.test(file.type); if (vid && file.size > 50 * 1024 * 1024) throw new Error(file.name + " is larger than 50 MB. Please compress it first."); if (!vid && !file.type.startsWith("image/")) throw new Error(file.name + " is not a photo or an MP4/WebM video."); const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${vid ? (file.type === "video/webm" ? "webm" : "mp4") : "jpg"}`; const up = await sb.storage.from("gallery").upload(path, vid ? file : await shrink(file), { contentType: vid ? file.type : "image/jpeg" }); if (up.error) throw up.error; const { error } = await sb.from("gallery").insert({ path, caption: f.querySelector("#b").value.trim() }); if (error) throw error; n++; } say(n + " item(s) uploaded."); return go(); }
    else if (k === "content") { const rows = Object.entries(fd).map(([key, value]) => ({ key, value })); const { error } = await sb.from("site_content").upsert(rows); if (error) throw error; return say("Saved. The website now shows your changes."); }
    else if (k === "invite") { const { data: { session: s } } = await sb.auth.getSession(); const r = await fetch(`${SB_URL}/functions/v1/invite-staff`, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + s.access_token }, body: JSON.stringify(fd) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Could not invite"); say("Invite sent."); return go(); }
    else if (k === "pw") { const { error } = await sb.auth.updateUser({ password: f.querySelector("input").value }); if (error) throw error; return say("Password updated."); }
    say("Done."); go();
  } catch (x) { say(x.message || "Something went wrong.", true); }
}
