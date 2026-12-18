import { get, ready, resetDemo, subscribe } from "../demo/assets/js/store.js";
import { sessionKey, storageKey, workspaceURL } from "../demo/assets/js/site-scope.js";

const $ = (id) => document.getElementById(id);
const photoPrice = '[data-id="photo-coverage"] input[data-price]';
const photoCard = 'article:has([data-pkg="photo-coverage"])';
const selectedPackage = '#inquiry-form select[name="packageId"]';
const clientRow = (id) => '.client-row[data-id="' + CSS.escape(id) + '"]';
const publicPane = { label: "Public site", path: "./" };
const adminPane = (label, tab) => ({ label, path: "admin/", tab });
const chapters = [
  ["welcome", "Overview"],
  ["hero", "Public site"],
  ["admin-login", "Admin"],
  ["sync-inquiry", "How they connect"],
];
const steps = [
  {
    id: "welcome", chapter: 0, title: "Practice with the site",
    summary: "Explore the public site, the studio dashboard, and how changes move between them.",
    a: publicPane,
  },
  {
    id: "hero", chapter: 1, title: "Hero reel",
    summary: "Visitors can watch the highlight reel from the top of the site.",
    detail: "The reel opens with playback controls. The background loop pauses while it plays.",
    tasks: ["Open the reel", "Close the reel"],
    a: publicPane,
  },
  {
    id: "work", chapter: 1, title: "Work gallery",
    summary: "Visitors can inspect individual images in the portfolio.",
    detail: "Use the arrows in the lightbox to move between photos.",
    tasks: ["Open any photo"],
    a: publicPane,
  },
  {
    id: "rates", chapter: 1, title: "Rates and inquiries",
    summary: "A request link carries the selected service into the inquiry form.",
    tasks: ["Click Request this service"],
    a: publicPane,
  },
  {
    id: "admin-login", chapter: 2, title: "Unlock studio admin",
    summary: "Use any four digits to unlock the practice dashboard.",
    tasks: ["Enter a PIN and open the studio"],
    helper: ["Fill 1234", fillPin],
    a: { ...adminPane("Studio login"), logout: true },
  },
  {
    id: "admin-theme", chapter: 2, title: "Theme and appearance",
    summary: "Preview a theme, apply it, or open its Customize controls.",
    detail: "Preview changes the dashboard preview. Use the apply control to update the practice public site.",
    tasks: ["Try a different theme or open Customize"],
    a: adminPane("Studio admin · Themes", "theme"),
  },
  {
    id: "admin-pricing", chapter: 2, title: "Pricing and promos",
    summary: "Prepare a temporary promotion from the Pricing tab.",
    detail: "An active promotion can show a banner and discounted rates on the public page.",
    tasks: ["Open Start a sale"],
    a: adminPane("Studio admin · Pricing", "pricing"),
  },
  {
    id: "admin-clients", chapter: 2, title: "Clients and contracts",
    summary: "Open a sample client to see their agreement and payment controls.",
    tasks: ["Open a sample client", "Toggle the deposit payment"],
    a: adminPane("Studio admin · Clients", "clients"),
  },
  {
    id: "admin-settings", chapter: 2, title: "Studio settings",
    summary: "Edit the About bio and save it to the practice site.",
    tasks: ["Edit and save studio settings"],
    helper: ["Add demo line", addDemoLine],
    a: adminPane("Studio admin · Settings", "settings"),
  },
  {
    id: "sync-inquiry", chapter: 3, title: "Public inquiry → Admin lead",
    summary: "Send a sample inquiry and open the lead that appears in Clients.",
    tasks: ["Send a sample inquiry", "Open the new lead"],
    helper: ["Fill sample inquiry", fillInquiry],
    a: { ...publicPane, label: "Public site · Inquiry" },
    b: adminPane("Studio admin · Clients", "clients"),
  },
  {
    id: "sync-pricing", chapter: 3, title: "Admin pricing → Public rates",
    summary: "Change the Photo coverage price and watch the public card update.",
    detail: "Switch to Settings ↔ About to try the same workflow with the bio.",
    tasks: ["Change the Photo coverage price"],
    helper: ["Try $250", tryPrice],
    a: adminPane("Studio admin · Pricing", "pricing"),
    b: { ...publicPane, label: "Public site · Rates" },
  },
  {
    id: "sync-contract", chapter: 3, title: "Signing room → Admin status",
    summary: "Sign the sample agreement to see the client status change to Signed.",
    tasks: ["Sign the sample agreement"],
    helper: ["Fill signature", fillSignature],
    a: adminPane("Studio admin · Clients", "clients"),
    b: { label: "Client view · Signing room", path: "contract.html?id=sample-label" },
  },
  {
    id: "extras", chapter: 3, title: "Media picker and wrap-up",
    summary: "Try one more action in the media picker, then revisit any step.",
    detail: "Use Work, About, Poster, or Skip to organize your picks.",
    tasks: ["Tag any photo"],
    a: { label: "Media picker", path: "review-media.html" },
  },
];

const scoredSteps = steps.filter((step) => step.tasks && step.id !== "extras");
const panes = ["a", "b"].map((name) => {
  const element = $("pane-" + name);
  return {
    name, element, frame: $("frame-" + name),
    viewport: element.querySelector(".viewport"),
    ring: element.querySelector(".ring"),
    tag: element.querySelector(".callout"),
    syncRing: element.querySelector(".sync-ring"),
  };
});
const [a, b] = panes;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const completed = new Set();
let index = 0;
let run;
let spotlight = true;
let phone = false;
let raf = 0;
let toastTimer;
let syncTimer;

function query(pane, selector) {
  return pane.doc?.querySelector(selector);
}

function option(label, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn";
  button.textContent = label;
  button.onclick = action;
  return button;
}

function externalLink(label, href) {
  const link = document.createElement("a");
  link.className = "btn";
  link.textContent = label + " ↗";
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener";
  return link;
}

function announce(message) {
  $("toast").textContent = message;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("toast").hidden = true; }, 2500);
}

function setMobile(showPreview) {
  document.body.dataset.mobile = showPreview ? "preview" : "guide";
  $("m-guide").setAttribute("aria-pressed", String(!showPreview));
  $("m-preview").setAttribute("aria-pressed", String(showPreview));
  schedule();
}

function showTarget() {
  setMobile(true);
  panes.forEach((pane) => { pane.scrollPending = true; });
  schedule();
}

function targetFor(pane) {
  const primary = pane === a;
  const use = (selector, tag, dim = true) => ({ element: query(pane, selector), tag, dim });
  switch (run.step.id) {
    case "hero": return run.phase ? null : use("#play-reel-btn", "Play the reel");
    case "work": return use("#gallery-grid button", "Open a photo");
    case "rates":
      if (run.phase) return use(selectedPackage, "Pre-filled!", false);
      return query(a, '[data-pkg="video-production"]')
        ? use('#package-list [data-pkg="video-production"]', "Request this service")
        : use("#package-list [data-pkg]", "Request this service");
    case "admin-login":
      return run.phase ? use("#login button", "Open studio") : use("#pin", "Enter any four digits");
    case "admin-theme": return use(".theme-card:nth-child(3)", "Preview or customize");
    case "admin-pricing": return use("[data-sale]", "Open sale wizard");
    case "admin-clients":
      if (query(a, '#studio-sheet[open] [data-action="paid"]')) {
        return use('#studio-sheet[open] [data-action="paid"]', "Toggle deposit payment");
      }
      return use(run.clientId ? clientRow(run.clientId) : ".client-row", "Open a sample client");
    case "admin-settings":
      return run.phase ? use('#settings-form button[type="submit"]', "Save settings")
        : use('#settings-form textarea[name="about"]', "Edit the About bio");
    case "sync-inquiry":
      if (run.phase) return primary ? null : use(clientRow(run.leadId), "Open the new lead");
      return primary ? use("#inquiry-form", "Send an inquiry") : null;
    case "sync-pricing":
      if (run.settings) return primary ? use('#settings-form textarea[name="about"]', "Edit and save", false)
        : use("#about-copy", "Public bio", false);
      return primary ? use(photoPrice, "Edit the price")
        : use(photoCard, "Watch this rate", false);
    case "sync-contract":
      return primary ? use(clientRow("sample-label"), "Watch the status", false)
        : use(run.phase ? '.sign-form button[type="submit"]' : '.sign-form input[name="signer"]', run.phase ? "Sign contract" : "Enter your name");
    case "extras": return use('.card .tags button[data-role="work"]', "Tag a photo");
    default: return null;
  }
}

function position(outline, element, viewport) {
  if (!element?.getClientRects().length || !viewport.clientWidth) return null;
  const rect = element.getBoundingClientRect();
  const width = Math.min(viewport.clientWidth, element.ownerDocument.documentElement.clientWidth);
  const height = viewport.clientHeight;
  const left = Math.max(0, rect.left);
  const top = Math.max(0, rect.top);
  const right = Math.min(width, rect.right);
  const bottom = Math.min(height, rect.bottom);
  if (right <= left || bottom <= top) return null;
  Object.assign(outline.style, {
    left: left + "px", top: top + "px",
    width: right - left + "px", height: bottom - top + "px",
  });
  return { left, top, bottom, width, height };
}

function scrollToElement(element, smooth = false) {
  element?.scrollIntoView({
    block: element.getBoundingClientRect().height > element.ownerDocument.defaultView.innerHeight * .75
      ? "start" : "center",
    behavior: smooth && !reducedMotion.matches ? "smooth" : "instant",
  });
}

function paint() {
  raf = 0;
  if (!run) return;
  readUI();
  for (const pane of panes) {
    if (pane.doc?.documentElement.dataset.guideReady === "true") {
      pane.viewport.removeAttribute("aria-busy");
      if (!run.ready.has(pane)) {
        run.ready.add(pane);
        updateHelper();
      }
    }
    if (pane.tab && query(pane, ".dashboard:not([hidden])")) {
      const tab = query(pane, '[data-tab="' + pane.tab + '"]');
      pane.tab = null;
      tab?.click();
    }
    const target = pane.element.hidden ? null : targetFor(pane);
    const element = target?.element;
    const openDialog = query(pane, "dialog[open]");
    const active = element && (!openDialog || openDialog.contains(element));
    if (pane.scrollPending && active && pane.viewport.clientWidth) {
      pane.scrollPending = false;
      scrollToElement(element);
    }
    const done = completed.has(run.step.id);
    const keepRing = run.step.id === "rates" && run.phase;
    const bounds = spotlight && active && (!done || keepRing)
      ? position(pane.ring, element, pane.viewport) : null;
    pane.ring.hidden = pane.tag.hidden = !bounds;
    if (bounds) {
      pane.ring.classList.toggle("dim", target.dim && !done && !openDialog);
      pane.tag.textContent = target.tag;
      pane.tag.style.left = Math.max(6, Math.min(bounds.left, bounds.width - pane.tag.offsetWidth - 6)) + "px";
      pane.tag.style.top = (bounds.top >= 28 ? bounds.top - 25 : Math.min(bounds.bottom + 3, bounds.height - 24)) + "px";
    }
    const flashTarget = run.flash?.pane === pane ? query(pane, run.flash.selector) : null;
    pane.syncRing.hidden = !position(pane.syncRing, flashTarget, pane.viewport);
  }
}

function schedule() {
  if (!raf) raf = requestAnimationFrame(paint);
}

function phase(value, scroll = false) {
  if (run.phase === value) return;
  run.phase = value;
  if (scroll) panes.forEach((pane) => { pane.scrollPending = true; });
  renderProgress();
  schedule();
}

function complete() {
  if (completed.has(run.step.id)) return;
  completed.add(run.step.id);
  renderProgress();
  schedule();
}

function readUI() {
  switch (run.step.id) {
    case "hero": {
      const open = query(a, "#reel-modal[open]");
      if (open) phase(1);
      else if (run.phase && a.doc) complete();
      break;
    }
    case "work":
      if (query(a, "#lightbox[open]")) complete();
      break;
    case "admin-login":
      if (query(a, ".dashboard:not([hidden])") && sessionStorage.getItem(sessionKey) === "open") complete();
      break;
    case "admin-theme": {
      const selected = query(a, '.theme-card[data-selected="true"] [data-preview]')?.dataset.preview;
      if (selected && run.selectedTheme === undefined) run.selectedTheme = selected;
      if ((selected && selected !== run.selectedTheme) ||
          query(a, ".theme-card details[open], #studio-sheet[open]")) complete();
      break;
    }
    case "admin-pricing":
      if (query(a, '#studio-sheet[open][aria-label*="sale" i]')) complete();
      break;
    case "admin-clients": {
      const paid = query(a, '#studio-sheet[open] [data-action="paid"]');
      if (paid) {
        run.clientId = paid.closest("[data-client-detail]").dataset.clientDetail;
        phase(1, true);
      } else {
        phase(0);
        const clients = get().clients;
        run.clientId = [...(a.doc?.querySelectorAll(".client-row") || [])].find((row) =>
          clients.some((client) => client.id === row.dataset.id && client.status !== "Lead"),
        )?.dataset.id;
      }
      break;
    }
    case "sync-inquiry":
      if (run.leadId && query(b, '#studio-sheet[open] [data-client-detail="' + CSS.escape(run.leadId) + '"]')) complete();
      break;
    case "sync-contract":
      if (get().clients.some((client) => client.id === "sample-label" && client.status === "Signed")) complete();
      break;
  }
}

function watchPane(pane, doc, signal) {
  const observer = new MutationObserver(schedule);
  observer.observe(doc.documentElement, {
    attributes: true, childList: true, subtree: true,
    attributeFilter: ["open", "hidden", "class", "data-selected", "data-guide-ready"],
  });
  signal.addEventListener("abort", () => observer.disconnect(), { once: true });
  doc.addEventListener("scroll", schedule, { capture: true, passive: true, signal });
  doc.addEventListener("load", schedule, { capture: true, signal });
  doc.addEventListener("close", schedule, { capture: true, signal });
  doc.addEventListener("click", (event) => {
    const link = event.target.closest("#package-list [data-pkg]");
    const tag = event.target.closest(".tags button[data-role]");
    queueMicrotask(() => {
      if (signal.aborted) return;
      if (run.step.id === "rates" && link && query(a, selectedPackage)?.value === link.dataset.pkg) {
        phase(1, true);
        complete();
      }
      if (run.step.id === "extras" && tag &&
          query(a, '.tags button.on[data-id="' + CSS.escape(tag.dataset.id) + '"]' +
            '[data-role="' + CSS.escape(tag.dataset.role) + '"]')) complete();
      schedule();
    });
  }, { signal });
  doc.addEventListener("input", (event) => {
    if (run.step.id === "admin-login" && event.target.id === "pin") {
      phase(Number(event.target.validity.valid));
    }
    schedule();
  }, { signal });
  doc.addEventListener("change", (event) => {
    if (run.step.id === "admin-settings" && event.target.matches('textarea[name="about"]')) phase(1);
    if (run.step.id === "sync-contract" && event.target.name === "agree") phase(Number(event.target.checked));
  }, { signal });
}

function configure(pane, config, signal, reload) {
  pane.tab = config?.tab;
  pane.scrollPending = true;
  pane.ring.hidden = pane.tag.hidden = pane.syncRing.hidden = true;
  if (!config) {
    pane.doc = null;
    pane.frame.src = "about:blank";
    return;
  }
  $("label-" + pane.name).textContent = config.label;
  const url = workspaceURL(config.path);
  const auth = config.logout ? "out" : config.tab ? "in" : "";
  const doc = pane.frame.contentDocument;
  if (!reload && pane.doc && pane.doc === doc && doc.URL.split("#")[0] === url && pane.auth === auth) {
    doc.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    watchPane(pane, doc, signal);
    if (!config.tab && run.step.id === "hero") doc.defaultView.scrollTo(0, 0);
    schedule();
    return;
  }
  pane.doc = null;
  pane.auth = auth;
  pane.viewport.setAttribute("aria-busy", "true");
  pane.frame.addEventListener("load", () => {
    const loaded = pane.frame.contentDocument;
    if (!loaded || loaded.URL !== url) return;
    pane.doc = loaded;
    watchPane(pane, loaded, signal);
    schedule();
  }, { signal });
  pane.frame.src = url;
}

function syncFlash(label, pane, selector) {
  clearTimeout(syncTimer);
  run.flash = { pane, selector };
  pane.scrollPending = true;
  $("bridge").textContent = label;
  $("bridge").classList.add("synced");
  syncTimer = setTimeout(() => {
    run.flash = null;
    clearBridge();
    schedule();
  }, 3000);
  schedule();
}

function clearBridge() {
  $("bridge").textContent = "● Watching for changes";
  $("bridge").classList.remove("synced");
}

function trackState(state, external) {
  if (!run || !external) return;
  const prev = run.state;
  run.state = state;
  switch (run.step.id) {
    case "admin-theme":
      if (state.themeId !== prev.themeId) complete();
      break;
    case "admin-clients":
      if (run.phase === 1 && state.clients.some((client) =>
        client.id === run.clientId &&
        Boolean(client.depositPaid) !== Boolean(prev.clients.find((item) => item.id === client.id)?.depositPaid),
      )) complete();
      break;
    case "admin-settings":
      if (JSON.stringify(state.settings) !== JSON.stringify(prev.settings)) complete();
      break;
    case "sync-inquiry": {
      const lead = state.clients.find((client) => client.status === "Lead" &&
        !prev.clients.some((item) => item.id === client.id));
      if (lead) {
        run.leadId = lead.id;
        phase(1, true);
        syncFlash("Synced → new lead", b, clientRow(lead.id));
      }
      break;
    }
    case "sync-pricing":
      if (state.packages.find((pkg) => pkg.id === "photo-coverage")?.price !==
          prev.packages.find((pkg) => pkg.id === "photo-coverage")?.price) {
        complete();
        syncFlash("Synced → public rate", b, photoCard);
      } else if (run.settings && JSON.stringify(state.settings) !== JSON.stringify(prev.settings)) {
        syncFlash("Synced → public bio", b, "#about-copy");
      }
      break;
    case "sync-contract":
      if (state.clients.find((client) => client.id === "sample-label")?.status === "Signed" &&
          prev.clients.find((client) => client.id === "sample-label")?.status !== "Signed") {
        complete();
        syncFlash("Synced ← signed", a, clientRow("sample-label"));
      }
      break;
  }
}

function fillPin() {
  const input = query(a, "#pin");
  if (!input) return false;
  input.value = "1234";
  phase(1, true);
  return true;
}

function addDemoLine() {
  const input = query(a, '#settings-form textarea[name="about"]');
  if (!input) return false;
  const line = "Available for studio sessions by appointment.";
  if (!input.value.includes(line)) input.value = (input.value.trim().slice(0, 1500 - line.length - 2) + "\n\n" + line).trim();
  else input.value = input.value.replace(line, "Ask about weekday studio availability.");
  phase(1, true);
  return true;
}

function fillInquiry() {
  const form = query(a, "#inquiry-form");
  if (!form?.elements.packageId.options.length) return false;
  const sample = {
    name: "Sample Client", email: "sample@example.com", phone: "555-0100",
    date: "Flexible", packageId: "photo-coverage", notes: "I'd like to book a photo session.",
  };
  for (const [name, value] of Object.entries(sample)) form.elements[name].value = value;
  showTarget();
  scrollToElement(form.querySelector("button"));
  a.scrollPending = false;
  return true;
}

function tryPrice() {
  if (run.settings) switchPricing(false);
  const input = query(a, photoPrice);
  if (!input) return false;
  input.value = input.valueAsNumber === 250 ? "200" : "250";
  const EventType = input.ownerDocument.defaultView.Event;
  for (const type of ["input", "change"]) input.dispatchEvent(new EventType(type, { bubbles: true }));
  return true;
}

function fillSignature() {
  const form = query(b, ".sign-form");
  if (!form) return false;
  form.elements.signer.value = "Sample Client";
  form.elements.signer.setCustomValidity("");
  form.elements.agree.checked = true;
  phase(1, true);
  return true;
}

function switchPricing(settings) {
  const tab = query(a, settings ? '[data-tab="settings"]' : '[data-tab="pricing"]');
  if (!tab) return;
  run.settings = settings;
  tab.click();
  $("label-a").textContent = settings ? "Studio admin · Settings" : "Studio admin · Pricing";
  $("label-b").textContent = settings ? "Public site · About" : "Public site · Rates";
  showTarget();
}

function runHelper() {
  setMobile(true);
  if (!run.step.helper[1]()) announce("Give the preview a moment, then try again.");
  schedule();
}

function updateHelper() {
  if (!run.step.helper) return;
  const available = run.ready.has(run.step.id === "sync-contract" ? b : a);
  $("mobile-helper").disabled = !available;
  $("try-actions").querySelector("[data-helper]").disabled = !available;
}

function renderProgress() {
  const step = run.step;
  const done = completed.has(step.id);
  const score = scoredSteps.filter((item) => completed.has(item.id)).length;
  $("score").textContent = score + " / " + scoredSteps.length + " done";
  $("progress-fill").style.width = 100 * score / scoredSteps.length + "%";
  $("step-count").textContent = "Step " + (index + 1) + " of " + steps.length;
  const task = step.tasks?.[Math.min(run.phase, step.tasks.length - 1)];
  $("try-text").textContent = done ? "Task complete." : task || "";
  for (const pill of [$("task-pill"), $("mobile-pill")]) {
    pill.textContent = done ? "✓ Done!" : "○ " + task;
    pill.classList.toggle("done", done);
    pill.title = "Find this task in the preview";
  }
  const nextText = index === steps.length - 1 ? "Restart ↺" : done ? "Continue →" : "Next →";
  for (const next of [$("next-btn"), $("mobile-next")]) {
    next.textContent = nextText;
    next.classList.toggle("continue", done);
  }
  $("mobile-helper").hidden = !step.helper || done ||
    (run.phase && step.id === "sync-inquiry");
  if (step.helper) $("mobile-helper").textContent = step.helper[0];
  $("step-list").replaceChildren(...steps.map((item, at) => {
    const li = document.createElement("li");
    const button = option((at + 1) + ". " + item.title, () => go(at));
    if (at === index) {
      button.classList.add("current");
      button.setAttribute("aria-current", "step");
    }
    if (completed.has(item.id)) {
      const check = document.createElement("span");
      check.className = "checked";
      check.textContent = "✓";
      check.setAttribute("aria-label", "Complete");
      button.append(check);
    }
    li.append(button);
    return li;
  }));
  if (step.id === "extras") {
    $("step-summary").textContent = "You completed " + score + " of " + scoredSteps.length +
      " tour tasks. Try tagging a photo or revisit a step anytime.";
  }
}

function renderStep() {
  const step = run.step;
  const split = Boolean(step.b);
  $("step-kicker").textContent = chapters[step.chapter][1];
  $("step-title").textContent = step.title;
  $("step-summary").textContent = step.summary;
  $("step-detail").textContent = step.detail || "";
  $("step-details").hidden = !step.detail;
  $("step-details").open = false;
  $("try-box").hidden = $("mobile-task").hidden = !step.tasks;
  $("try-actions").replaceChildren();
  $("step-links").replaceChildren();
  if (step.helper) {
    const helper = option(step.helper[0], runHelper);
    helper.dataset.helper = "";
    $("try-actions").append(helper);
    updateHelper();
  }
  if (step.id === "sync-pricing") {
    $("try-actions").append(option("Pricing ↔ Rates", () => switchPricing(false)),
      option("Settings ↔ About", () => switchPricing(true)));
  }
  if (step.id === "welcome") {
    for (const [label, id] of [
      ["Start hands-on tour", "hero"], ["Public site", "hero"],
      ["Admin", "admin-login"], ["Live sync", "sync-inquiry"],
    ]) $("step-links").append(option(label, () => goById(id)));
  }
  if (step.id === "extras") {
    $("step-links").append(externalLink("Public site", "../"), externalLink("Admin", "../admin/"),
      externalLink("Photo credits", "../photo-credits.html"), option("Reset demo", reset));
  }
  $("chapters").replaceChildren(...chapters.map(([id, label], at) => {
    const button = option(label, () => goById(id));
    button.className = at === step.chapter ? "active" : "";
    if (at === step.chapter) button.setAttribute("aria-current", "true");
    return button;
  }));
  $("prev-btn").disabled = index === 0;
  $("stage-url").textContent = split ? step.a.label + " ↔ " + step.b.label : step.a.label + " · Practice";
  $("open-ext").href = workspaceURL(step.a.path);
  b.element.hidden = $("bridge").hidden = !split;
  $("frames").classList.toggle("split", split);
  previewSize(phone);
  $("rail-body").scrollTop = 0;
  renderProgress();
}

function previewSize(usePhone) {
  phone = usePhone;
  const split = Boolean(run.step.b);
  $("frames").classList.toggle("phone", !split && phone);
  for (const [id, active] of [["size-desktop", !phone], ["size-phone", phone]]) {
    $(id).hidden = split;
    $(id).setAttribute("aria-pressed", String(active));
  }
  schedule();
}

function go(at, updateHash = true, reload = false) {
  clearTimeout(syncTimer);
  clearBridge();
  run?.controller.abort();
  const step = steps[at];
  index = at;
  const phaseState = reload && at === run?.index && step.id === "sync-inquiry"
    ? { leadId: run.leadId, phase: run.phase } : { phase: 0 };
  run = { step, index: at, controller: new AbortController(), state: get(), ready: new Set(), ...phaseState };
  if (step.a.logout) sessionStorage.removeItem(sessionKey);
  else if (step.a.tab || step.b?.tab) sessionStorage.setItem(sessionKey, "open");
  if (!step.tasks) setMobile(false);
  renderStep();
  configure(a, step.a, run.controller.signal, reload);
  configure(b, step.b, run.controller.signal, reload);
  if (updateHash && location.hash !== "#" + step.id) history.replaceState(null, "", "#" + step.id);
}

function goById(id, updateHash = true) {
  const at = steps.findIndex((step) => step.id === id);
  if (at >= 0) go(at, updateHash);
  else go(0, updateHash);
}

function reset() {
  if (!confirm("Restore the practice site and clear your tour progress?")) return;
  resetDemo();
  localStorage.removeItem(storageKey("mcp-media-picks-v1"));
  sessionStorage.removeItem(sessionKey);
  completed.clear();
  go(0, true, true);
  announce("Practice site restored");
}

try {
  await ready;
  subscribe(trackState);
  const next = () => go((index + 1) % steps.length);
  $("next-btn").onclick = $("mobile-next").onclick = next;
  $("prev-btn").onclick = () => go(Math.max(0, index - 1));
  $("m-guide").onclick = () => setMobile(false);
  $("m-preview").onclick = () => setMobile(true);
  $("task-pill").onclick = $("mobile-pill").onclick = $("try-now").onclick = showTarget;
  $("mobile-helper").onclick = runHelper;
  $("reset-btn").onclick = reset;
  $("reload-btn").onclick = () => go(index, true, true);
  $("size-desktop").onclick = () => previewSize(false);
  $("size-phone").onclick = () => previewSize(true);
  $("spotlight-btn").onclick = () => {
    spotlight = !spotlight;
    $("spotlight-btn").textContent = spotlight ? "Spotlight: On" : "Spotlight: Off";
    $("spotlight-btn").setAttribute("aria-pressed", String(spotlight));
    schedule();
  };
  window.addEventListener("hashchange", () => goById(location.hash.slice(1), false));
  window.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowRight" && index < steps.length - 1) next();
    if (event.key === "ArrowLeft" && index > 0) go(index - 1);
  });
  const resize = new ResizeObserver(schedule);
  panes.forEach((pane) => resize.observe(pane.viewport));
  goById(location.hash.slice(1));
} catch (error) {
  $("step-title").textContent = "The practice site couldn’t load";
  $("step-summary").textContent = "Refresh this page to try again.";
  console.error(error);
}
