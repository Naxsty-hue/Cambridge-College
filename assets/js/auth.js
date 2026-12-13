import { sb } from "./sb.js";
const $ = (s) => document.querySelector(s), out = $(".out");
const say = (t, bad) => { out.textContent = t; out.className = "out " + (bad ? "err" : "ok"); };
const lf = $("#login");
if (lf) {
  lf.addEventListener("submit", async (e) => {
    e.preventDefault(); say("Signing in...");
    const { error } = await sb.auth.signInWithPassword({ email: $("#email").value.trim(), password: $("#pw").value });
    if (error) return say("Incorrect email or password.", true);
    location.href = "/admin/";
  });
  $("#forgot").addEventListener("click", async () => {
    const email = $("#email").value.trim();
    if (!email) return say("Type your email above first, then click Forgot password.", true);
    await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/set-password/" });
    say("If that email belongs to a staff account, a reset link has been sent.");
  });
}
const sp = $("#setpw");
if (sp) {
  let ready = false;
  const show = (s) => { if (s && !ready) { ready = true; sp.hidden = false; $("#wait").hidden = true; } };
  sb.auth.onAuthStateChange((_e, s) => show(s));
  sb.auth.getSession().then(({ data }) => show(data.session));
  setTimeout(() => { if (!ready) $("#wait").textContent = "This link has expired or was already used. Go to the login page and use Forgot password to get a new one."; }, 4000);
  sp.addEventListener("submit", async (e) => {
    e.preventDefault();
    const p = $("#np").value;
    if (p.length < 10) return say("Use at least 10 characters.", true);
    if (p !== $("#np2").value) return say("The two passwords don't match.", true);
    const { error } = await sb.auth.updateUser({ password: p });
    if (error) return say(error.message, true);
    say("Password saved. Taking you to the dashboard..."); setTimeout(() => (location.href = "/admin/"), 1200);
  });
}
