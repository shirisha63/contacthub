const STORAGE_KEY = "contactHubContacts";
const palette = ["#6c5ce7", "#e58b55", "#269b83", "#d36b91", "#4c8dc9", "#9a70c9", "#b18a3e", "#3d9ca8"];

const contactGrid = document.getElementById("contactGrid");
const emptyState = document.getElementById("emptyState");
const contactModal = document.getElementById("contactModal");
const contactForm = document.getElementById("contactForm");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const importFile = document.getElementById("importFile");

let contacts = loadContacts();
let toastTimer;

function loadContacts() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveContacts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
  renderContacts();
}

function initials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  return parts
    .slice(0, 2)
    .map(part => part[0].toUpperCase())
    .join("") || "?";
}
function avatarColor(name) {
  const score = [...name].reduce((total, char) => total + char.charCodeAt(0), 0);
  return palette[score % palette.length];
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function updateStats() {
  document.getElementById("totalStat").textContent = contacts.length;
  document.getElementById("emailStat").textContent = contacts.filter(c => c.email).length;
  document.getElementById("phoneStat").textContent = contacts.filter(c => c.phone).length;
  document.getElementById("navCount").textContent = contacts.length;
  document.getElementById("headingCount").textContent = contacts.length;
}

function renderContacts() {
  const query = searchInput.value.trim().toLowerCase();
  let filtered = contacts.filter(contact =>
    [contact.name, contact.email, contact.phone, contact.company, contact.notes]
      .some(value => String(value || "").toLowerCase().includes(query))
  );

  if (sortSelect.value === "name") filtered.sort((a, b) => a.name.localeCompare(b.name));
  if (sortSelect.value === "newest") filtered.sort((a, b) => b.createdAt - a.createdAt);
  if (sortSelect.value === "oldest") filtered.sort((a, b) => a.createdAt - b.createdAt);

  contactGrid.innerHTML = filtered.map(contact => `
    <article class="contact-card">
      <div class="card-top">
        <div class="avatar" style="background:${avatarColor(contact.name)}">${escapeHTML(initials(contact.name))}</div>
        <div class="person-info">
          <h3 title="${escapeHTML(contact.name)}">${escapeHTML(contact.name)}</h3>
          <p>${escapeHTML(contact.company || "Personal contact")}</p>
        </div>
        <button class="card-menu" data-action="edit" data-id="${escapeHTML(contact.id)}" aria-label="Edit ${escapeHTML(contact.name)}">⋯</button>
      </div>
      <div class="contact-meta">
        <div class="meta-row"><span>✉</span><span>${escapeHTML(contact.email || "No email added")}</span></div>
        <div class="meta-row"><span>☎</span><span>${escapeHTML(contact.phone || "No phone added")}</span></div>
        ${contact.notes ? `<div class="meta-row"><span>▤</span><span>${escapeHTML(contact.notes)}</span></div>` : ""}
      </div>
      <div class="card-actions">
        <button class="small-action" data-action="edit" data-id="${escapeHTML(contact.id)}">Edit</button>
        <button class="small-action delete" data-action="delete" data-id="${escapeHTML(contact.id)}">Delete</button>
      </div>
    </article>
  `).join("");

  const hasResults = filtered.length > 0;
  emptyState.style.display = hasResults ? "none" : "block";
  contactGrid.style.display = hasResults ? "grid" : "none";
  if (query && !hasResults) emptyState.querySelector("h3").textContent = "No matching contacts";
  else emptyState.querySelector("h3").textContent = "No contacts found";
  updateStats();
}

function openModal(contact = null) {
  contactForm.reset();
  document.getElementById("contactId").value = contact?.id || "";
  document.getElementById("modalTitle").textContent = contact ? "Edit contact" : "Add new contact";
  document.getElementById("nameInput").value = contact?.name || "";
  document.getElementById("emailInput").value = contact?.email || "";
  document.getElementById("phoneInput").value = contact?.phone || "";
  document.getElementById("companyInput").value = contact?.company || "";
  document.getElementById("notesInput").value = contact?.notes || "";
  updateAvatarPreview();
  contactModal.classList.add("show");
  contactModal.setAttribute("aria-hidden", "false");
  document.getElementById("nameInput").focus();
}

function closeModal() {
  contactModal.classList.remove("show");
  contactModal.setAttribute("aria-hidden", "true");
}

function updateAvatarPreview() {
  const name = document.getElementById("nameInput").value.trim();
  const preview = document.getElementById("avatarPreview");
  preview.textContent = initials(name);
  preview.style.background = avatarColor(name || "Contact");
}

document.getElementById("addContactBtn").addEventListener("click", (event) => {
  event.preventDefault();
  openModal();
});
document.getElementById("emptyAddBtn").addEventListener("click", () => openModal());
document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);
document.getElementById("nameInput").addEventListener("input", updateAvatarPreview);

contactModal.addEventListener("click", event => {
  if (event.target === contactModal) closeModal();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeModal();
});

contactForm.addEventListener("submit", event => {
  event.preventDefault();
  const id = document.getElementById("contactId").value;
  const name = document.getElementById("nameInput").value.trim();
  const email = document.getElementById("emailInput").value.trim();
  const phone = document.getElementById("phoneInput").value.trim();

  if (!name) return showToast("Please enter a contact name.");
  if (!email && !phone) return showToast("Add at least an email address or phone number.");

  const existing = contacts.find(contact => contact.id === id);
  const record = {
    id: id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
    name,
    email,
    phone,
    company: document.getElementById("companyInput").value.trim(),
    notes: document.getElementById("notesInput").value.trim(),
    createdAt: existing?.createdAt || Date.now()
  };

  if (existing) {
    contacts = contacts.map(contact => contact.id === id ? record : contact);
    showToast("Contact updated successfully.");
  } else {
    contacts.push(record);
    showToast("Contact added successfully.");
  }

  saveContacts();
  closeModal();
});

contactGrid.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const contact = contacts.find(item => item.id === button.dataset.id);
  if (!contact) return;

  if (button.dataset.action === "edit") openModal(contact);
  if (button.dataset.action === "delete") {
    if (confirm(`Delete ${contact.name} from your contacts?`)) {
      contacts = contacts.filter(item => item.id !== contact.id);
      saveContacts();
      showToast("Contact deleted.");
    }
  }
});

searchInput.addEventListener("input", renderContacts);
sortSelect.addEventListener("change", renderContacts);
document.getElementById("allContactsNav").addEventListener("click", () => {
  searchInput.value = "";
  sortSelect.value = "name";
  renderContacts();
});

document.getElementById("exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(contacts, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "contacthub-contacts.json";
  link.click();
  URL.revokeObjectURL(url);
  showToast("Contacts exported as JSON.");
});

document.getElementById("importBtn").addEventListener("click", () => importFile.click());

importFile.addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const imported = JSON.parse(await file.text());
    if (!Array.isArray(imported)) throw new Error("JSON file must contain an array of contacts.");

    const valid = imported.filter(item => item && typeof item.name === "string" && item.name.trim())
      .map(item => ({
        id: String(item.id || (crypto.randomUUID ? crypto.randomUUID() : Date.now() + Math.random())),
        name: item.name.trim(),
        email: String(item.email || ""),
        phone: String(item.phone || ""),
        company: String(item.company || ""),
        notes: String(item.notes || ""),
        createdAt: Number(item.createdAt) || Date.now()
      }));

    if (!valid.length) throw new Error("No valid contacts were found in this file.");
    const existingIds = new Set(contacts.map(contact => contact.id));
    const unique = valid.map(contact => {
      if (existingIds.has(contact.id)) contact.id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random());
      existingIds.add(contact.id);
      return contact;
    });
    contacts = [...contacts, ...unique];
    saveContacts();
    showToast(`${unique.length} contact(s) imported.`);
  } catch (error) {
    showToast(error.message || "Could not import this JSON file.");
  } finally {
    importFile.value = "";
  }
});

renderContacts();