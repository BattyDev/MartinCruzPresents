import { get } from "./store.js";
import { esc, logAction, toast } from "./ui.js";

const cleanHandle = (value) =>
  String(value ?? "")
    .trim()
    .replace(/^@+/, "")
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/\/.*$/, "");

export function renderSettings(root) {
  const s = get().settings;
  const contact = s.contact || {};
  const links = s.links || {};
  const about = (s.about || []).join("\n\n");

  root.innerHTML = `<section class="settings-panel">
    <header class="price-head">
      <h2>Settings</h2>
      <p>Update studio contact info, links, turnaround time, and About bio. Changes show in the live preview right away.</p>
    </header>
    <form id="settings-form" class="settings-form">
      <div class="settings-card">
        <h3>Studio &amp; contact</h3>
        <div class="settings-grid">
          <label>Business name<input name="businessName" required maxlength="120" value="${esc(s.businessName || "")}"></label>
          <label>Default turnaround (days)<input name="deliveryDays" type="number" inputmode="numeric" min="1" max="365" required value="${Number(s.deliveryDays || 14)}"></label>
          <label>Email<input name="email" type="email" required value="${esc(contact.email || "")}"></label>
          <label>Phone<input name="phone" type="tel" required value="${esc(contact.phone || "")}"></label>
          <label>Instagram handle<input name="instagram" required maxlength="60" placeholder="martincruzpresents" value="${esc(contact.instagram || "")}"></label>
          <label>Region / travel line<input name="region" maxlength="140" value="${esc(contact.region || "")}"></label>
        </div>
      </div>
      <div class="settings-card">
        <h3>Public links</h3>
        <div class="settings-grid">
          <label class="wide">Highlight reel URL (Instagram)<input name="reel" type="url" placeholder="https://www.instagram.com/reel/..." value="${esc(links.reel || "")}"></label>
          <label class="wide">YouTube playlist URL<input name="youtube" type="url" placeholder="https://www.youtube.com/playlist?list=..." value="${esc(links.youtube || "")}"></label>
        </div>
      </div>
      <div class="settings-card">
        <h3>About bio</h3>
        <label>Paragraphs <small>Separate paragraphs with a blank line</small><textarea name="about" rows="5" maxlength="1500">${esc(about)}</textarea></label>
      </div>
      <div class="settings-actions">
        <button type="submit" class="primary">Save settings</button>
      </div>
    </form>
  </section>`;

  const form = root.querySelector("#settings-form");
  form.onsubmit = (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const current = get().settings;
    const nextAbout = String(data.get("about") || "")
      .split(/\r?\n\s*\r?\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    const next = {
      ...current,
      businessName: String(data.get("businessName") || "").trim() || current.businessName,
      deliveryDays: Math.max(1, Number(data.get("deliveryDays")) || 14),
      contact: {
        ...(current.contact || {}),
        email: String(data.get("email") || "").trim(),
        phone: String(data.get("phone") || "").trim(),
        instagram: cleanHandle(data.get("instagram")),
        region: String(data.get("region") || "").trim(),
      },
      links: {
        ...(current.links || {}),
        reel: String(data.get("reel") || "").trim(),
        youtube: String(data.get("youtube") || "").trim(),
      },
      about: nextAbout,
    };
    logAction("Updated studio settings", { settings: next });
    const brandEl = document.getElementById("business");
    if (brandEl) brandEl.textContent = next.businessName;
    const frame = document.getElementById("live-preview");
    if (frame) frame.src = frame.src;
    toast("Settings saved ✓");
  };
}
