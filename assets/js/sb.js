import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
export const SB_URL = "https://gnruueytujuhxvikokzt.supabase.co";
const SB_KEY = "sb_publishable_cT42O-Q_5KjGyXIExMFFTg_pELvtdu9"; // publishable key: safe in the browser
export const sb = createClient(SB_URL, SB_KEY);
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const isVid = (p) => /\.(mp4|webm)$/i.test(String(p));
export const imgUrl = (p) => sb.storage.from("gallery").getPublicUrl(p).data.publicUrl;
