import { get, subscribe } from "./store.js";
import { esc, toast, openSheet, closeSheet } from "./ui.js";
import { money, priceLabel, quote } from "./pricing.js";
import {
  contractHTML,
  dateLabel,
  deleteClient,
  emailHTML,
  findClient,
  makeSnapshot,
  recordSend,
  restoreClient,
  saveDraft,
  setClientStatus,
  sign,
  signingLink,
  statuses,
  toggleDepositPaid,
} from "./contracts.js";

let listRoot,
  selectedStatus = "All",
  searchText = "";
const e = (value) => esc(String(value ?? ""));
const cleanIg = (value) =>
  String(value ?? "")
    .trim()
    .replace(/^@+/, "")
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/\/.*$/, "");
const chip = (status, paid = false) =>
  '<span class="client-chips">' +
  (paid ? '<span class="client-status client-paid">Paid</span>' : "") +
  '<span class="client-status state-' +
  status.toLowerCase() +
  '">' +
  e(status) +
  "</span></span>";
const packageName = (c) =>
  c.snapshot?.packageName ||
  get().packages.find((p) => p.id === c.packageId)?.name ||
  "Package to be confirmed";
const button = (id, label, primary = false) =>
  '<button type="button" class="' +
  (primary ? "client-primary" : "client-button") +
  '" data-action="' +
  id +
  '">' +
  label +
  "</button>";
const on = (root, action, handler) =>
  root
    .querySelector('[data-action="' + action + '"]')
    ?.addEventListener("click", handler);

function paintRows() {
  const list = listRoot?.querySelector("#client-rows");
  if (!list) return;
  const query = searchText.trim().toLowerCase();
  const clients = get().clients.filter(
    (c) =>
      (selectedStatus === "All" || c.status === selectedStatus) &&
      (c.name + " " + c.email + " " + (c.instagram || "") + " " + packageName(c))
        .toLowerCase()
        .includes(query),
  );
  list.innerHTML =
    clients
      .map(
        (c) =>
          '<button type="button" class="client-row" data-id="' +
          e(c.id) +
          '"><span class="client-row-copy"><strong>' +
          e(c.name) +
          "</strong><span>" +
          e(packageName(c)) +
          " · " +
          dateLabel(c.date) +
          (c.instagram ? " · @" + e(c.instagram) : "") +
          "</span></span>" +
          chip(c.status, c.depositPaid) +
          "</button>",
      )
      .join("") || '<p class="client-empty">No clients match this search.</p>';
  list
    .querySelectorAll("[data-id]")
    .forEach((row) => (row.onclick = () => detail(row.dataset.id)));
  const count = listRoot.querySelector("[data-count]");
  if (count) count.textContent = get().outbox.length;
}

export function renderClients(root) {
  listRoot = root;
  root.innerHTML =
    '<section class="clients-panel"><div class="client-head"><h2>Clients &amp; contracts</h2>' +
    button("new", "+ New client", true) +
    '</div><label class="client-search">Search clients<input type="search" placeholder="Name, email or package" value="' +
    e(searchText) +
    '"></label><div class="client-filters" aria-label="Filter clients by status">' +
    ["All", ...statuses]
      .map(
        (status) =>
          '<button type="button" data-filter="' +
          status +
          '" aria-pressed="' +
          (status === selectedStatus) +
          '">' +
          status +
          "</button>",
      )
      .join("") +
    '</div><div id="client-rows" class="client-rows"></div><div class="client-outbox"><div><h3>Demo outbox</h3><p>Nothing actually sent.</p></div>' +
    button("outbox", "View outbox (<span data-count></span>)") +
    "</div></section>";
  paintRows();
  root.querySelector("input").oninput = (event) => {
    searchText = event.target.value;
    paintRows();
  };
  root.querySelectorAll("[data-filter]").forEach(
    (filter) =>
      (filter.onclick = () => {
        selectedStatus = filter.dataset.filter;
        root
          .querySelectorAll("[data-filter]")
          .forEach((b) => b.setAttribute("aria-pressed", String(b === filter)));
        paintRows();
      }),
  );
  on(root, "new", () => editClient());
  on(root, "outbox", outbox);
}

subscribe(() => paintRows());

function outbox() {
  const mails = get().outbox;
  const sheet = openSheet(
    "Demo outbox",
    '<p>Nothing actually sent.</p><div class="client-rows">' +
      (mails
        .map(
          (mail) =>
            '<button type="button" class="client-row" data-mail="' +
            e(mail.id) +
            '"><span class="client-row-copy"><strong>' +
            e(mail.subject) +
            "</strong><span>" +
            e(mail.to) +
            " · " +
            dateLabel(mail.at, true) +
            "</span></span></button>",
        )
        .join("") ||
        '<p class="client-empty">Your sample emails will appear here after you send a contract.</p>') +
      "</div>",
  );
  sheet.querySelectorAll("[data-mail]").forEach(
    (el) =>
      (el.onclick = () => {
        const mail = mails.find((m) => m.id === el.dataset.mail);
        const preview = openSheet(
          "Demo email",
          emailHTML(mail) + button("back", "Back to outbox"),
        );
        on(preview, "back", outbox);
      }),
  );
}

function input(label, key, type, value, options = "", hint = "") {
  return (
    '<label class="client-field">' +
    label +
    '<input name="' +
    key +
    '" type="' +
    type +
    '" value="' +
    e(value) +
    '" ' +
    options +
    ">" +
    (hint ? '<small class="client-hint">' + e(hint) + "</small>" : "") +
    '<small class="client-error" data-error="' +
    key +
    '" aria-live="polite"></small></label>'
  );
}

function editClient(initial = {}, existingId = null) {
  const state = get();
  const packages = state.packages;
  if (!packages.length) {
    toast("Add a package in Pricing first.");
    return;
  }
  const selected =
    packages.find((p) => p.id === initial.packageId) || packages[0];
  const initialCustom =
    initial.customPrice ?? (selected.quoteOnly ? initial.snapshot?.price : null);
  const snapshot = makeSnapshot(selected.id, initialCustom);
  const rawDate = String(initial.date ?? "").trim();
  const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : "";
  const dateHint =
    rawDate && !isoDate ? `Client wrote: “${rawDate}”` : "";
  const sheet = openSheet(
    existingId ? "Client details" : "New client & contract",
    '<form id="client-editor"><p class="client-step">1 of 3 · Client details</p><div class="client-fields">' +
      input(
        "Client name",
        "name",
        "text",
        initial.name,
        'required maxlength="140" autocomplete="name"',
      ) +
      input(
        "Email",
        "email",
        "email",
        initial.email,
        'required autocomplete="email"',
      ) +
      input(
        "Phone",
        "phone",
        "tel",
        initial.phone,
        'required autocomplete="tel"',
      ) +
      input(
        "Instagram handle",
        "instagram",
        "text",
        initial.instagram,
        'maxlength="60" placeholder="@handle (optional)"',
      ) +
      input(
        "Shoot location",
        "location",
        "text",
        initial.location,
        "required",
      ) +
      input("Shoot date", "date", "date", isoDate, "required", dateHint) +
      input("Start time", "time", "time", initial.time, "required") +
      '<label class="client-field">Package<select name="packageId">' +
      packages
        .map(
          (p) =>
            '<option value="' +
            e(p.id) +
            '" ' +
            (p.id === selected.id ? "selected" : "") +
            ">" +
            e(p.name) +
            " · " +
            e(priceLabel(p, state)) +
            (p.visible === false ? " (studio only)" : "") +
            "</option>",
        )
        .join("") +
      "</select></label>" +
      '<div data-custom-wrap' +
      (selected.quoteOnly ? "" : " hidden") +
      ">" +
      input(
        "Custom total (USD)",
        "customPrice",
        "number",
        initialCustom ?? "",
        'min="0" step="0.01" inputmode="decimal" placeholder="Leave blank if TBD"',
      ) +
      "</div>" +
      input(
        "Deposit (USD)",
        "deposit",
        "number",
        initial.deposit ??
          (snapshot.price == null ? "" : snapshot.price / 2),
        (snapshot.price == null
          ? 'min="0" step="0.01" inputmode="decimal" placeholder="Enter custom total first"'
          : 'required min="0" max="' +
            snapshot.price +
            '" step="0.01" inputmode="decimal"') +
          (snapshot.price == null ? " disabled" : ""),
      ) +
      input(
        "Turnaround (days)",
        "deliveryDays",
        "number",
        initial.deliveryDays ?? "",
        'min="1" max="365" inputmode="numeric" placeholder="Default: ' +
          Number(state.settings.deliveryDays || 14) +
          ' days"',
      ) +
      '<label class="client-field wide">Deliverables &amp; revisions<textarea name="deliverables" rows="2" placeholder="e.g. 1 full edit, 3 vertical reels, 2 revision rounds">' +
      e(initial.deliverables) +
      "</textarea></label>" +
      '<label class="client-field wide">Project notes<textarea name="notes" rows="3">' +
      e(initial.notes) +
      "</textarea></label></div>" +
      '<label class="client-check"><input type="checkbox" name="optOut" ' +
      (initial.optOut ? "checked" : "") +
      ">Client opts out of portfolio and marketing use</label>" +
      '<button type="submit" class="client-primary">Preview contract</button></form>',
  );
  const form = sheet.querySelector("#client-editor");
  const fields = form.elements;
  const customWrap = form.querySelector("[data-custom-wrap]");
  let depositTouched = initial.deposit != null;
  function syncDeposit(resetDeposit = false) {
    const pkg = get().packages.find((p) => p.id === fields.packageId.value);
    const isQuote = Boolean(pkg?.quoteOnly);
    customWrap.hidden = !isQuote;
    const rawCustom = fields.customPrice.value.trim();
    const snap = makeSnapshot(
      fields.packageId.value,
      isQuote && rawCustom !== "" ? Number(rawCustom) : null,
    );
    if (snap?.price == null) {
      fields.deposit.value = "";
      fields.deposit.disabled = true;
      fields.deposit.removeAttribute("required");
      fields.deposit.removeAttribute("max");
      fields.deposit.placeholder = "Enter custom total first";
      return;
    }
    fields.deposit.disabled = false;
    fields.deposit.required = true;
    fields.deposit.max = snap.price;
    if (resetDeposit || !depositTouched || fields.deposit.value === "") {
      fields.deposit.value = snap.price / 2;
    }
    fields.deposit.placeholder = "";
  }
  fields.packageId.onchange = () => {
    depositTouched = false;
    syncDeposit(true);
  };
  fields.customPrice.oninput = () => syncDeposit(false);
  fields.deposit.oninput = () => {
    depositTouched = fields.deposit.value.trim() !== "";
  };
  function validate(field) {
    let message = "";
    const value = field.value.trim();
    if (
      field.name === "email" &&
      (!value || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    )
      message = "Enter an email like name@example.com.";
    if (
      field.name === "phone" &&
      (!/^[+\d() .-]+$/.test(value) ||
        !/^\d{7,15}$/.test(value.replace(/\D/g, "")))
    )
      message = "Enter a phone number with 7 to 15 digits.";
    if (["name", "location"].includes(field.name) && !value)
      message =
        "Please enter " +
        (field.name === "name"
          ? "the client’s name."
          : "the shoot location.");
    field.setCustomValidity(message);
    field.setAttribute("aria-invalid", String(!!message));
    sheet.querySelector('[data-error="' + field.name + '"]').textContent =
      message;
  }
  for (const key of ["name", "location", "phone", "email"]) {
    fields[key].onblur = fields[key].oninput = () => validate(fields[key]);
    fields[key].oninvalid = () => validate(fields[key]);
  }
  form.onsubmit = (event) => {
    event.preventDefault();
    ["name", "location", "email", "phone"].forEach((key) =>
      validate(fields[key]),
    );
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    ["name", "email", "phone", "location"].forEach(
      (k) => (values[k] = values[k].trim()),
    );
    const pkg = get().packages.find((p) => p.id === values.packageId);
    const rawCustom = String(fields.customPrice.value ?? "").trim();
    values.customPrice =
      pkg?.quoteOnly && rawCustom !== "" ? Number(rawCustom) : null;
    const rawDeposit = String(values.deposit ?? "").trim();
    values.deposit = rawDeposit === "" ? null : Number(rawDeposit);
    const rawDays = String(values.deliveryDays ?? "").trim();
    values.deliveryDays = rawDays === "" ? null : Number(rawDays);
    values.instagram = cleanIg(values.instagram);
    values.deliverables = String(values.deliverables ?? "").trim();
    values.optOut = fields.optOut.checked;
    const id = saveDraft(values, existingId).id;
    preview(id);
  };
}

async function preview(id) {
  const client = findClient(id);
  if (!client) return;
  const content = await contractHTML(client);
  const sheet = openSheet(
    "Preview contract",
    '<p class="client-step">2 of 3 · Review the filled agreement</p>' +
      content +
      '<div class="client-actions">' +
      button("edit", "Edit details") +
      button("send", "Continue to email", true) +
      "</div>",
  );
  on(sheet, "edit", () => editClient(client, id));
  on(sheet, "send", () => compose(id));
}

function compose(id) {
  const client = findClient(id);
  if (!client) return;
  const sheet = openSheet(
    "Email contract",
    '<form id="mail-form"><p class="client-step">3 of 3 · Demo email</p>' +
      input("To", "to", "email", client.email, "required") +
      input(
        "Subject",
        "subject",
        "text",
        "Your project agreement — " + get().settings.businessName,
        "required",
      ) +
      '<label class="client-field">Message<textarea name="message" rows="6" required>' +
      e(
        "Hi " +
          client.name +
          ",\n\nHere’s the agreement for your " +
          packageName(client) +
          " project. Please review it and sign when you’re ready.\n\nThank you,\n" +
          get().settings.businessName,
      ) +
      '</textarea></label><p>The signing link is included in this demo email.</p><button class="client-primary">Email contract</button><p role="status" id="mail-status"></p></form>',
  );
  const form = sheet.querySelector("form");
  form.onsubmit = async (event) => {
    event.preventDefault();
    const submit = form.querySelector("button");
    if (submit.disabled) return;
    const mail = Object.fromEntries(new FormData(form));
    submit.disabled = true;
    submit.textContent = "Sending…";
    await new Promise((done) => setTimeout(done, 1500));
    if (!recordSend(id, mail)) {
      if (form.isConnected)
        form.querySelector("#mail-status").textContent =
          "This contract is no longer available to send.";
      return;
    }
    toast("✓ Sent to " + mail.to);
    if (sheet.open && form.isConnected) detail(id);
  };
}

async function detail(id) {
  const c = findClient(id);
  if (!c) return;
  const draft = c.status === "Draft",
    lead = c.status === "Lead",
    signed = c.status === "Signed",
    postSigned = ["Signed", "Booked", "Delivered", "Cancelled"].includes(
      c.status,
    );
  const agreement = lead ? "" : await contractHTML(c);
  const igHandle = cleanIg(c.instagram);
  const sheet = openSheet(
    c.name,
    '<div data-client-detail="' +
      e(id) +
      '" data-status="' +
      e(c.status) +
      '" data-paid="' +
      String(!!c.depositPaid) +
      '">' +
      chip(c.status, c.depositPaid) +
      "<h3>" +
      e(packageName(c)) +
      "</h3><p>" +
      dateLabel(c.date) +
      (c.time ? " · " + e(c.time) : "") +
      "</p>" +
      '<dl class="client-facts"><dt>Email</dt><dd>' +
      e(c.email) +
      "</dd><dt>Phone</dt><dd>" +
      e(c.phone || "To be confirmed") +
      "</dd>" +
      (igHandle
        ? '<dt>Instagram</dt><dd><a href="https://www.instagram.com/' +
          encodeURIComponent(igHandle) +
          '/" target="_blank" rel="noopener noreferrer">@' +
          e(igHandle) +
          "</a></dd>"
        : "") +
      "<dt>Location</dt><dd>" +
      e(c.location || "To be confirmed") +
      "</dd>" +
      (c.snapshot?.price != null
        ? "<dt>Total / deposit</dt><dd>" +
          e(money(c.snapshot.price)) +
          " · deposit " +
          e(money(c.deposit ?? c.snapshot.price / 2)) +
          (c.depositPaid ? " (paid)" : "") +
          "</dd>"
        : "") +
      (c.deliverables
        ? "<dt>Deliverables</dt><dd>" + e(c.deliverables) + "</dd>"
        : "") +
      (c.deliveryDays
        ? "<dt>Turnaround</dt><dd>" + e(c.deliveryDays) + " days</dd>"
        : "") +
      (c.notes ? "<dt>Notes</dt><dd>" + e(c.notes) + "</dd>" : "") +
      '</dl><div class="client-actions">' +
      (lead || draft
        ? button("edit", lead ? "Create contract" : "Edit details", true)
        : "") +
      (draft ? button("preview", "Preview contract") : "") +
      (!lead && !postSigned
        ? button("send", draft ? "Email contract" : "Resend contract")
        : "") +
      (!lead ? button("copy", "Copy signing link") : "") +
      (["Sent", "Viewed"].includes(c.status)
        ? button("sign", "Simulate client signing")
        : "") +
      (!lead
        ? button(
            "paid",
            c.depositPaid ? "Unmark deposit paid" : "Mark deposit paid",
          )
        : "") +
      (signed ? button("status-Booked", "Mark booked", true) : "") +
      (["Signed", "Booked"].includes(c.status)
        ? button("status-Delivered", "Mark delivered")
        : "") +
      (c.status !== "Cancelled"
        ? button("status-Cancelled", "Cancel project")
        : button("status-Lead", "Reopen as lead")) +
      button("duplicate", "Duplicate for new shoot") +
      (!lead
        ? button("print", "Download PDF") + button("deposit", "Request deposit")
        : "") +
      '<button type="button" class="client-button client-danger" data-action="delete">Delete client</button>' +
      "</div>" +
      '<h3>Timeline</h3><ol class="client-timeline">' +
      (c.timeline || [])
        .map(
          (step) =>
            "<li><b>" +
            e(step.label) +
            "</b><time>" +
            dateLabel(step.at, true) +
            "</time></li>",
        )
        .join("") +
      "</ol>" +
      (agreement
        ? '<details class="detail-contract"><summary>Sample agreement</summary>' +
          agreement +
          "</details>"
        : "") +
      "</div>",
  );
  on(sheet, "edit", () => editClient(c, id));
  on(sheet, "preview", () => preview(id));
  on(sheet, "send", () => compose(id));
  on(sheet, "sign", () => {
    sign(id, c.name, "Simulated by studio");
    toast("Sample contract signed");
  });
  on(sheet, "paid", () => {
    const updated = toggleDepositPaid(id);
    if (updated) toast(updated.depositPaid ? "Deposit marked paid ✓" : "Deposit unmarked");
  });
  for (const nextStatus of ["Booked", "Delivered", "Cancelled", "Lead"]) {
    on(sheet, "status-" + nextStatus, () => {
      if (
        nextStatus === "Cancelled" &&
        !confirm("Mark " + c.name + " as cancelled?")
      )
        return;
      setClientStatus(id, nextStatus);
      toast("Marked " + nextStatus);
    });
  }
  on(sheet, "delete", () => {
    if (!confirm("Delete " + c.name + " from your clients?")) return;
    const res = deleteClient(id);
    if (!res) return;
    closeSheet();
    toast("Client deleted", "Undo", () => {
      restoreClient(res.removed, res.index);
      toast("Client restored");
    });
  });
  on(sheet, "duplicate", () =>
    editClient({
      ...c,
      date: "",
      time: "",
      deposit: null,
      depositPaid: false,
    }),
  );
  on(sheet, "deposit", () =>
    toast("Sample payment link · example.com/deposit/" + id),
  );
  on(sheet, "print", () => {
    sheet.querySelector("details").open = true;
    window.print();
  });
  on(sheet, "copy", async () => {
    try {
      await navigator.clipboard.writeText(signingLink(id));
      toast("Signing link copied");
    } catch {
      const linkSheet = openSheet(
        "Copy signing link",
        '<label class="client-field">Signing link<input readonly value="' +
          e(signingLink(id)) +
          '"></label>',
      );
      linkSheet.querySelector("input").select();
    }
  });
}

subscribe(() => {
  const node = document.querySelector("dialog[open] [data-client-detail]");
  if (!node) return;
  const current = findClient(node.dataset.clientDetail);
  if (!current) closeSheet();
  else if (
    node.dataset.status !== current.status ||
    node.dataset.paid !== String(!!current.depositPaid)
  )
    detail(current.id);
});
