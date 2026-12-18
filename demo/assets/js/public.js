import { get, ready, subscribe } from "./store.js";
import { siteURL } from "./site-scope.js";
import { descriptions } from "./sample-photos.js";
import { applyTheme, activeTheme } from "./themes.js";
import {
  activeSale,
  quote,
  countdown,
  money,
  discountLabel,
  priceLabel,
} from "./pricing.js";
import { createLead } from "./contracts.js";
import { openSheet, esc, closeSheet } from "./ui.js";
const $ = (id) => document.getElementById(id);
const embedded = window.self !== window.top;
document.documentElement.classList.toggle("embedded", embedded);
let override = new URLSearchParams(location.search).get("preview"),
  current,
  photoIndex = 0,
  galleryKey = "",
  lastTick = "";
function showPhoto(index) {
  const list = current.images.gallery;
  if (!list.length) return;
  photoIndex = ((index % list.length) + list.length) % list.length;
  $("light-photo").src = siteURL(list[photoIndex]);
  $("light-photo").alt =
    descriptions[list[photoIndex]] || current.name + " photograph";
  $("light-count").textContent = photoIndex + 1 + " / " + list.length;
}
function render() {
  const s = get();
  current = s.themes.find((t) => t.id === override) || activeTheme(s);
  applyTheme(current);
  const headline = current.headline.trim();
  $("headline").innerHTML = esc(headline).replace(/\n/g, "<br>");
  for (const id of ["tagline", "subline", "cta"]) {
    const el = $(id);
    if (el) el.textContent = current[id].replace(/\s*→$/, "");
  }
  const brand = s.settings.businessName;
  const suffix = brand.match(/\s+(Photography|Presents)$/i);
  document.querySelector(".studio-name").textContent = suffix
    ? brand.slice(0, suffix.index).trim()
    : brand;
  const brandSuffix = document.querySelector(".brand small");
  if (brandSuffix && suffix) brandSuffix.textContent = suffix[1];
  const heroImg = $("hero-img");
  if (heroImg && current.images.hero) {
    heroImg.src = siteURL(current.images.hero);
    heroImg.alt = "";
  }
  const galleryTheme = $("gallery-theme");
  if (galleryTheme) galleryTheme.textContent = current.name;
  const key = JSON.stringify(current.images.gallery);
  if (key !== galleryKey) {
    galleryKey = key;
    $("gallery-grid").innerHTML = current.images.gallery
      .map(
        (src, i) =>
          '<button type="button" aria-label="Open gallery photo ' +
          (i + 1) +
          " · " +
          esc(descriptions[src] || current.name) +
          '"><img src="' +
          esc(siteURL(src)) +
          '" alt="' +
          esc(descriptions[src] || current.name + " session photograph") +
          '"></button>',
      )
      .join("");
    if ($("lightbox").open) showPhoto(photoIndex);
  }
  const sale = activeSale(s);
  $("banner").hidden = !sale;
  $("banner").textContent = sale
    ? (sale.banner || sale.name + " — " + discountLabel(sale)) +
      (sale.countdown ? " · " + countdown(sale) : "")
    : "";
  const packages = s.packages.filter((p) => p.visible);
  $("package-list").innerHTML = packages
    .map((p) => {
      const q = quote(p, s);
      return (
        '<article class="package-card">' +
        (q.sale ? '<span class="badge">Sale</span> ' : "") +
        (p.featured ? '<span class="badge">Featured</span>' : "") +
        "<h3>" +
        esc(p.name) +
        "</h3><p>" +
        esc(p.description) +
        '</p><div class="price">' +
        (q.sale && !p.quoteOnly
          ? "<del>" + money(q.original) + "</del> "
          : "") +
        esc(priceLabel(p, s)) +
        (p.unit && !p.quoteOnly
          ? " <small>/ " + esc(p.unit) + "</small>"
          : "") +
        "</div><ul>" +
        p.includes.map((i) => "<li>" + esc(i) + "</li>").join("") +
        '</ul><a href="#inquiry" data-pkg="' +
        esc(p.id) +
        '">Request this service</a></article>'
      );
    })
    .join("");
  const choice = $("inquiry-package").value;
  $("inquiry-package").innerHTML =
    '<option value="">Select a package</option>' +
    packages
      .map(
        (p) =>
          '<option value="' +
          esc(p.id) +
          '">' +
          esc(p.name) +
          " · " +
          esc(priceLabel(p, s)) +
          "</option>",
      )
      .join("");
  if (packages.some((p) => p.id === choice))
    $("inquiry-package").value = choice;
  $("copyright").textContent =
    "© " + new Date().getFullYear() + " " + s.settings.businessName;
  $("theme-switch").hidden = !s.settings.showSwitcher || embedded;
  const packagesVisible = s.packages.filter((p) => p.visible);
  const rateLine = (id, label) => {
    const p = packagesVisible.find((x) => x.id === id);
    if (!p || p.quoteOnly) return "";
    const amount = money(quote(p, s).price);
    return p.pricePrefix
      ? label + " from " + amount
      : label + " " + amount;
  };
  const rates = $("hero-rates");
  if (rates) {
    const bits = [
      rateLine("photo-coverage", "Photo"),
      rateLine("video-production", "Video"),
      rateLine("gfx-promo", "GFX"),
    ].filter(Boolean);
    rates.innerHTML = bits
      .map(
        (text, i) =>
          '<a href="#packages">' +
          esc(text) +
          "</a>" +
          (i < bits.length - 1 ? '<span aria-hidden="true"> · </span>' : ""),
      )
      .join("");
  }
  const contact = s.settings.contact;
  const igUrl = contact?.instagram
    ? "https://www.instagram.com/" + encodeURIComponent(contact.instagram) + "/"
    : "";
  const ig = $("hero-ig");
  if (igUrl && ig) ig.href = igUrl;
  if (igUrl) {
    document.querySelectorAll("[data-ig-link]").forEach((a) => (a.href = igUrl));
  }
  const links = s.settings.links || {};
  if (links.reel) {
    document
      .querySelectorAll("[data-reel-link]")
      .forEach((a) => (a.href = links.reel));
  }
  if (links.youtube) {
    document
      .querySelectorAll("[data-yt-link]")
      .forEach((a) => (a.href = links.youtube));
  }
  const aboutCopy = $("about-copy");
  if (aboutCopy && Array.isArray(s.settings.about) && s.settings.about.length) {
    aboutCopy.innerHTML = s.settings.about
      .map((p) => "<p>" + esc(p) + "</p>")
      .join("");
  }
  const facts = $("contact-facts");
  if (contact && facts) {
    facts.innerHTML =
      (contact.region ? "<li>" + esc(contact.region) + "</li>" : "") +
      '<li><a href="mailto:' +
      esc(contact.email) +
      '">' +
      esc(contact.email) +
      "</a></li>" +
      '<li><a href="tel:' +
      esc(contact.phone.replace(/\D/g, "")) +
      '">' +
      esc(contact.phone) +
      "</a></li>" +
      '<li><a href="https://www.instagram.com/' +
      esc(contact.instagram) +
      '/" target="_blank" rel="noopener noreferrer">@' +
      esc(contact.instagram) +
      "</a></li>";
  }
}
await ready;
const overlay = document.createElement("div");
overlay.className = "seasonal-overlay";
overlay.setAttribute("aria-hidden", "true");
document.querySelector(".hero").prepend(overlay);
render();
subscribe(render);
setInterval(() => {
  const s = get(),
    sale = activeSale(s),
    key = new Date().toDateString() + "|" + (sale?.id || "");
  if (key !== lastTick) {
    lastTick = key;
    render();
  } else if (sale?.countdown)
    $("banner").textContent =
      (sale.banner || sale.name + " — " + discountLabel(sale)) +
      " · " +
      countdown(sale);
}, 1000);
$("menu").onclick = () => {
  const open = $("main-nav").classList.toggle("open");
  $("menu").setAttribute("aria-expanded", open);
};
$("main-nav").onclick = () => {
  $("main-nav").classList.remove("open");
  $("menu").setAttribute("aria-expanded", false);
};
$("theme-switch").onclick = () => {
  const dialog = openSheet(
    "Preview themes",
    '<div class="palette-grid"><button data-id="" aria-pressed="' +
      !override +
      '">Use live theme</button>' +
      get()
        .themes.map(
          (t) =>
            '<button data-id="' +
            esc(t.id) +
            '" aria-pressed="' +
            (t.id === override) +
            '">' +
            esc(t.emoji) +
            "　" +
            esc(t.name) +
            "</button>",
        )
        .join("") +
      "</div>",
  );
  dialog.querySelectorAll("[data-id]").forEach(
    (b) =>
      (b.onclick = () => {
        override = b.dataset.id;
        render();
        closeSheet();
      }),
  );
};
$("gallery-grid").onclick = (e) => {
  const b = e.target.closest("button");
  if (b) {
    showPhoto([...b.parentNode.children].indexOf(b));
    $("lightbox").showModal();
  }
};
$("previous").onclick = () => showPhoto(photoIndex - 1);
$("next").onclick = () => showPhoto(photoIndex + 1);
$("close-light").onclick = () => $("lightbox").close();
$("lightbox").onkeydown = (e) => {
  if (e.key === "ArrowLeft") showPhoto(photoIndex - 1);
  if (e.key === "ArrowRight") showPhoto(photoIndex + 1);
};
$("package-list").onclick = (e) => {
  const link = e.target.closest("[data-pkg]");
  if (link) $("inquiry-package").value = link.dataset.pkg;
};
$("inquiry-form").onsubmit = (e) => {
  e.preventDefault();
  createLead(Object.fromEntries(new FormData(e.currentTarget)));
  e.currentTarget.reset();
  $("thanks").hidden = false;
  $("thanks").focus();
};
const heroVideo = $("hero-video");
const reduceMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (heroVideo && reduceMotion()) {
  heroVideo.pause();
  heroVideo.removeAttribute("autoplay");
}
const reelModal = $("reel-modal");
const reel = $("showreel");
const playReelBtn = $("play-reel-btn");
const closeReelBtn = $("close-reel");
if (reelModal && reel && playReelBtn) {
  playReelBtn.onclick = () => {
    if (heroVideo) heroVideo.pause();
    reelModal.showModal();
    if (reel.ended) reel.currentTime = 0;
    reel.play().catch(() => {});
  };
  if (closeReelBtn) closeReelBtn.onclick = () => reelModal.close();
  reelModal.onclick = (e) => {
    if (e.target === reelModal) reelModal.close();
  };
  const bookLink = reelModal.querySelector(".reel-book-link");
  if (bookLink) bookLink.onclick = () => reelModal.close();
  reelModal.addEventListener("close", () => {
    reel.pause();
    if (heroVideo && !reduceMotion()) {
      heroVideo.play().catch(() => {});
    }
  });
}
document.documentElement.dataset.guideReady = "true";
