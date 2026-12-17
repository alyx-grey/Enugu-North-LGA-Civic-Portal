const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mobileMQ = matchMedia("(max-width: 860px)");

const KEYS = {
  theme: "enugu_north_theme_v1",
  lang: "enugu_north_lang_v1",
  tickets: "enugu_north_tickets_v3",
  checks: "enugu_north_checks_v1",
  consent: "enugu_north_consent_v1"
};
const LANGS = ["en", "ig", "pcm"];

// Each stored key belongs to a consent category. Turning a category off stops saving it.
const CATEGORY_KEYS = {
  prefs: [KEYS.theme, KEYS.lang],
  tickets: [KEYS.tickets],
  checks: [KEYS.checks]
};
const CATEGORY_OF = {};
Object.entries(CATEGORY_KEYS).forEach(([cat, keys]) => keys.forEach((k) => { CATEGORY_OF[k] = cat; }));

/* ---------- Storage helpers ---------- */

function readLocal(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  const cat = CATEGORY_OF[key];
  if (cat && consent[cat] === false) return false;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const DEFAULT_CONSENT = { prefs: true, tickets: true, checks: true, comments: true };
let consent = { ...DEFAULT_CONSENT, ...readLocal(KEYS.consent, {}) };

/* ---------- Server connection. Set USE_SERVER to false to run on this device only. ---------- */

const USE_SERVER = true;

async function apiRequest(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  if (USE_SERVER) {
    try {
      const res = await fetch(path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: options.body ? JSON.stringify(options.body) : undefined
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (method !== "GET") throw err;
      console.warn("Server unavailable, using this device's copy:", err.message);
    }
  }
  return localRequest(path, options);
}

function localRequest(path, options) {
  const list = readLocal(KEYS.tickets, []);
  const method = (options.method || "GET").toUpperCase();

  if (path === "/api/tickets" && method === "GET") return list;

  if (path === "/api/tickets" && method === "POST") {
    list.unshift(options.body);
    writeLocal(KEYS.tickets, list);
    return options.body;
  }

  const match = path.match(/^\/api\/tickets\/(.+)$/);
  if (match && method === "GET") return list.find((t) => t.id === match[1]) || null;

  if (path === "/api/comments") return {};

  throw new Error("Unsupported local request: " + method + " " + path);
}

/* ---------- Data (English source text) ---------- */

const SERVICES = [
  {
    id: "origin", tag: "CIVIL RECORDS", tone: "", title: "Certificate of Origin & Birth",
    summary: "Local origin attestation and birth record confirmation.",
    turnaround: "24 hours", fee: "₦2,500", desk: "Registry Wing, Ground Floor",
    payUrl: "https://example.com/pay/origin",
    docs: ["Valid National ID (NIN or Voter Card)", "Birth notification or age declaration", "Ward councillor endorsement"]
  },
  {
    id: "permit", tag: "COMMERCE", tone: "gold", title: "Business & Signage Permit",
    summary: "Annual shop, office, and outdoor signage licence.",
    turnaround: "48 hours", fee: "₦5,000 – ₦25,000", desk: "Revenue & Trade, Block A",
    payUrl: "https://example.com/pay/permit",
    docs: ["CAC registration document", "Tenancy or ownership proof", "Last receipt (if renewing)"]
  },
  {
    id: "sanitation", tag: "ENVIRONMENT", tone: "blue", title: "Sanitation & Waste Clearance",
    summary: "Refuse pickup registration and environmental clearance.",
    turnaround: "Same day", fee: "₦1,500 / month", desk: "Environmental Health, Wing B",
    payUrl: "https://example.com/pay/sanitation",
    docs: ["Property address and ward", "Active phone number", "Waste bin details"]
  },
  {
    id: "health", tag: "HEALTH", tone: "violet", title: "Primary Health & Immunisation",
    summary: "Routine immunisation, antenatal, and clinic care.",
    turnaround: "Walk-in", fee: "Free", desk: "Ward health centres",
    payUrl: "https://example.com/pay/health",
    docs: ["Child immunisation card", "Contact phone number"]
  }
];

// lat, lng and phone are PLACEHOLDERS. Verify each before launch.
const WARDS = {
  "Independence Layout": {
    waste: "Tue & Fri · 7:30 a.m.", clinic: "Independence Layout PHC", councillor: "Hon. Chika Nwosu",
    phone: "+234 809 220 4201", office: "Enugu North LGA Secretariat", address: "Independence Layout, Enugu",
    lat: 6.4475, lng: 7.5105
  },
  "GRA": {
    waste: "Mon & Thu · 7:00 a.m.", clinic: "GRA Civic Health Annex", councillor: "Hon. Emeka Eze",
    phone: "+234 809 220 4202", office: "GRA Zonal Service Desk", address: "Park Lane, GRA, Enugu",
    lat: 6.4519, lng: 7.5159
  },
  "New Haven": {
    waste: "Wed & Sat · 8:00 a.m.", clinic: "New Haven Primary Clinic", councillor: "Hon. Ngozi Ugwu",
    phone: "+234 809 220 4203", office: "New Haven Sub-Desk", address: "Chime Avenue, New Haven, Enugu",
    lat: 6.4598, lng: 7.5094
  },
  "Ogui New Layout": {
    waste: "Daily night sweep · 8:30 p.m.", clinic: "Ogui Urban Health Centre", councillor: "Hon. Musa Danjuma",
    phone: "+234 809 220 4204", office: "Ogui Community Desk", address: "Edinburgh Road, Ogui New Layout, Enugu",
    lat: 6.4619, lng: 7.5031
  }
};

const NOTICES = [
  { id: "n1", category: "alert", date: "DEC 12, 2026", title: "Sanitation & drainage clearance", body: "Active work along major corridors until 11:00 a.m." },
  { id: "n2", category: "event", date: "DEC 19, 2026", title: "Q4 citizen budget town hall", body: "Open resident session at 10:00 a.m. at the Civic Hall." },
  { id: "n3", category: "notice", date: "DEC 10, 2026", title: "2027 permit renewal window", body: "Early renewal open until January 31 without surcharge." }
];

// Sample events. Confirm dates, times, and venues before publishing.
const EVENTS = [
  { date: "2026-12-19", time: "10:00 a.m.", venue: "Civic Hall, Enugu North Secretariat", title: "Q4 citizen budget town hall", desc: "Residents review the 2027 road and streetlight plans and ask questions." },
  { date: "2027-01-16", time: "9:00 a.m.", venue: "Independence Layout PHC", title: "Childhood immunisation week", desc: "Routine vaccinations at the ward health post. Bring the child's immunisation card." }
];

const CONTACTS = [
  { unit: "Emergency dispatch", hours: "24 hours, every day", phone: "112" },
  { unit: "Works & roads", hours: "Mon–Fri · 8:00 a.m. – 4:00 p.m.", phone: "+234 809 220 4100" },
  { unit: "Sanitation unit", hours: "Daily · 6:30 a.m. – 7:00 p.m.", phone: "+234 809 220 4105" },
  { unit: "Civil registry", hours: "Mon–Fri · 8:30 a.m. – 3:30 p.m.", phone: "+234 809 220 4112" }
];

const SEED_TICKETS = [
  { id: "EN-501", ward: "Independence Layout", priority: "Normal", phone: "", details: "Streetlight fault near Bisalla Road", status: "Dispatched" }
];

/* ---------- Translations: keys are the English text. Missing keys fall back to English.
   Igbo and Pidgin are drafts. Have a native speaker review them. ---------- */

const TEXT = {
  ig: {
    "Overview": "Nchịkọta",
    "Services": "Ọrụ",
    "Public Services": "Ọrụ Ọha",
    "Wards & Map": "Ngalaba & Map",
    "Announcements": "Ọkwa Ọhụrụ",
    "Contacts & Tickets": "Nkpọtụ & Tiketi",
    "Light": "Ìhè",
    "Dark": "Ọchịchịrị",
    "Install app": "Wụnye app",
    "Search services, wards, notices": "Chọọ ọrụ, ngalaba, ọkwa",
    "Police · Fire · Ambulance, 24 hours": "Ndị uwe ojii · Ọkụ · Ụgbọ ahụike, awa 24",
    "ENUGU NORTH LOCAL GOVERNMENT": "OCHICHI OBODO ENUGU NORTH",
    "Public services, ward schedules, and live updates.": "Ọrụ ọha, oge ngalaba, na ozi ozugbo.",
    "Check document requirements, find your nearest service office, track a ticket by reference, or switch language anytime.": "Lelee akwụkwọ achọrọ, chọta ọfịs ọrụ kacha nso gị, soro tiketi site n'nọmba, ma ọ bụ gbanwee asụsụ mgbe ọ bụla.",
    "Explore services": "Lelee ọrụ",
    "Find a service office": "Chọta ọfịs ọrụ",
    "WARDS COVERED": "NGALABA",
    "Schedules by neighbourhood": "Oge ọ bụla n'obodo",
    "SECRETARIAT HOURS": "OGE ỌFỊS",
    "8:00 a.m. – 4:00 p.m.": "8:00 ụtụtụ – 4:00 ehihie",
    "Monday to Friday": "Mọnde ruo Fraịde",
    "YOUR TICKETS": "TIKETI GỊ",
    "Saved on this device": "Echekwara n'ngwaọrụ a",
    "Latest announcements": "Ọkwa kacha ọhụrụ",
    "View all": "Lee ihe niile",
    "All events": "Lee mmemme niile",
    "All contacts": "Lee nkpọtụ niile",
    "Upcoming events": "Mmemme na-abịa",
    "Quick contacts": "Nkpọtụ ngwa ngwa",
    "CATALOGUE": "NDEPỤTA ỌRỤ",
    "Select a service to see the fee, turnaround, desk, document checklist, and online payment.": "Pịa ọrụ ọ bụla ka ị hụ ụgwọ, oge, ebe ọ na-aga, ndepụta akwụkwọ, na ịkwụ ụgwọ n'ịntanetị.",
    "NEIGHBOURHOOD": "OBODO",
    "Wards & office map": "Ngalaba & map ọfịs",
    "Choose your ward to see waste collection, the nearest health post, your councillor, and the office on the map.": "Họrọ ngalaba gị ka ị hụ mkpofu, ụlọ ahụike kacha nso, onye kansụl gị, na ọfịs n'map.",
    "FIND A SERVICE OFFICE": "CHỌTA ỌFỊS ỌRỤ",
    "Use my location": "Jiri ebe m nọ",
    "Get directions": "Nweta ntụziaka",
    "The map could not load. Check your internet connection and refresh.": "Map apụghị ibu. Lee njikọ intaneti gị wee megharịa.",
    "BULLETINS": "ỌKWA",
    "Filter by urgency or search by keyword.": "Nyochaa site n'ihe dị mkpa ma ọ bụ chọọ site n'okwu.",
    "All": "Ihe niile",
    "Alerts": "Ọkwa ihe egwu",
    "Town halls": "Mgbakọ obodo",
    "Permits": "Ikike",
    "HELPDESK": "ENYEMAKA",
    "Contacts & tickets": "Nkpọtụ & tiketi",
    "Call a department, track a ticket by reference, or log a new issue.": "Kpọọ ngalaba, soro tiketi site n'nọmba, ma ọ bụ tinye nsogbu ọhụrụ.",
    "TICKET LOOKUP": "ỌCHỌ TIKETI",
    "Track a ticket": "Soro tiketi",
    "Track": "Soro",
    "DIRECTORY": "NDEPỤTA",
    "Department lines": "Nkpọtụ ngalaba",
    "CITIZEN DESK": "ỌNỌ ỌHA",
    "Log an issue": "Tinye nsogbu",
    "Full name": "Aha zuru ezu",
    "Ward": "Ngalaba",
    "Priority": "Ọkwa mkpa",
    "Normal inquiry": "Ajụjụ nkịtị",
    "Urgent (burst pipe, downed line, flooding)": "Ngwa ngwa (ọpọkọ mmiri gbawara, waya dara, mmiri ọ dara)",
    "Phone (optional)": "Ekwentị (nhọrọ)",
    "Details": "Nkọwa",
    "Street, landmark, and what is happening": "Okporo ụzọ, ihe ngosi, na ihe na-eme",
    "Submit and get reference ID": "Zipu ma nweta nọmba nlele",
    "LOGGED TICKETS": "TIKETI EDEBARA",
    "Logged": "Edebara",
    "Dispatched": "Ezipụrụ",
    "Print checklist": "Bipụta ndepụta",
    "Pay fee online": "Kwụọ ụgwọ n'ịntanetị",
    "FEE AND TURNAROUND": "ỤGWỌ NA OGE",
    "DESK": "EBE",
    "DOCUMENT PROGRESS": "ỌGANIHU AKWỤKWỌ",
    "REQUIRED DOCUMENTS": "AKWỤKWỌ ACHỌRỌ",
    "{done} of {total} checked": "{done} n'ime {total} enyochala",
    "READY · all documents confirmed": "DỊ NJIKERE · akwụkwọ niile kwadoro",
    "Checklist →": "Ndepụta →",
    "No services match your search.": "Enweghị ọrụ dabara na ọchọ gị.",
    "WASTE COLLECTION": "ỊCHỊKỌTA MKPOFU",
    "HEALTH POST": "ỤLỌ AHỤIKE",
    "COUNCILLOR": "ONYE KANSỤL",
    "WARD PHONE": "NỌMBA NGALABA",
    "Nearest office: {office}, about {km} km away.": "Ọfịs kacha nso: {office}, ihe dị ka {km} km.",
    "URGENT": "NGWA NGWA",
    "Nothing matches these filters.": "Enweghị ihe dabara na nhọrọ ndị a.",
    "No contacts match.": "Enweghị nkpọtụ dabara.",
    "No tickets saved on this device.": "Enweghị tiketi echekwara n'ngwaọrụ a.",
    "No tickets with status {status}.": "Enweghị tiketi {status}.",
    "No ticket found for \"{ref}\".": "Achọtaghị tiketi maka \"{ref}\".",
    "Enter your name and describe the issue.": "Tinye aha gị wee kọwaa nsogbu ahụ.",
    "Ticket {id} created. Keep this reference.": "Tiketi {id} emepụtara. Chekwaa nlele a.",
    "Could not save the ticket. Please try again.": "Enweghị ike ichekwa tiketi. Biko nwalee ọzọ.",
    "Enter a reference ID first.": "Tinye nọmba nlele tupu.",
    "Location is not available on this device.": "Ebe enweghị na ngwaọrụ a.",
    "The map has not loaded yet.": "Map abụghị ibu ruo ugbu a.",
    "Could not get your location. Allow location access and try again.": "Enweghị ike ịchọta ebe gị. Kwe ka ebe pụta wee nwalee ọzọ.",
    "Comments": "Nkwupụta",
    "No comments yet.": "Enweghị nkwupụta ruo ugbu a.",
    "Your name": "Aha gị",
    "Write a comment": "Dee nkwupụta gị",
    "Post comment": "Bipụta nkwupụta",
    "Comment posted.": "Ebipụtala nkwupụta.",
    "Enter your name and a comment.": "Tinye aha gị na nkwupụta.",
    "Could not post the comment. Please try again.": "Enweghị ike ibipụta nkwupụta a. Biko nwalee ọzọ.",
    "Comments are turned off in privacy settings.": "Nkwupụta akwụsịla n'ntọala nzuzo.",
    "Ticket shown for this visit only. Turn on ticket saving in privacy settings to keep it.": "Tiketi a na-egosi naanị maka ọbịbịa a. Mee ka ichekwa tiketi dị n'ntọala nzuzo iji debe ya."
  },
  pcm: {
    "Overview": "Overview",
    "Services": "Services",
    "Public Services": "Government Services",
    "Wards & Map": "Wards & Map",
    "Announcements": "Notices & Updates",
    "Contacts & Tickets": "Contacts & Ticket",
    "Light": "Light",
    "Dark": "Dark",
    "Install app": "Install app",
    "Search services, wards, notices": "Search services, wards, notice",
    "Police · Fire · Ambulance, 24 hours": "Police · Fire · Ambulance, 24 hours",
    "Public services, ward schedules, and live updates.": "Government service, ward timetable, and fresh update.",
    "Check document requirements, find your nearest service office, track a ticket by reference, or switch language anytime.": "Check wetin you need, find council office wey dey near you, track your ticket, or change language as you like.",
    "Explore services": "See services",
    "Find a service office": "Find council office",
    "WARDS COVERED": "WARDS WEY DEM COVER",
    "Schedules by neighbourhood": "Timetable for each area",
    "SECRETARIAT HOURS": "OFFICE HOURS",
    "8:00 a.m. – 4:00 p.m.": "8:00 a.m. – 4:00 p.m.",
    "Monday to Friday": "Monday to Friday",
    "YOUR TICKETS": "YOUR TICKETS",
    "Saved on this device": "Saved for this device",
    "Latest announcements": "Latest notices",
    "View all": "See all",
    "All events": "See all events",
    "All contacts": "See all contacts",
    "Upcoming events": "Events wey dey come",
    "Quick contacts": "Quick contacts",
    "CATALOGUE": "CATALOGUE",
    "Select a service to see the fee, turnaround, desk, document checklist, and online payment.": "Click any service to see fee, how long e go take, where to go, and document checklist.",
    "NEIGHBOURHOOD": "AREA",
    "Wards & office map": "Wards & office map",
    "Choose your ward to see waste collection, the nearest health post, your councillor, and the office on the map.": "Pick your ward to see rubbish collection day, clinic wey dey near you, your councillor, and office for map.",
    "FIND A SERVICE OFFICE": "FIND SERVICE OFFICE",
    "Use my location": "Use location where you dey",
    "Get directions": "Get directions",
    "The map could not load. Check your internet connection and refresh.": "Map no load. Check your internet and refresh.",
    "BULLETINS": "NOTICE BOARD",
    "Filter by urgency or search by keyword.": "Filter by how urgent e be or search by word.",
    "All": "All",
    "Alerts": "Alerts",
    "Town halls": "Town halls",
    "Permits": "Permits",
    "HELPDESK": "HELPDESK",
    "Contacts & tickets": "Contacts & tickets",
    "Call a department, track a ticket by reference, or log a new issue.": "Call any department, track ticket with reference, or report new issue.",
    "TICKET LOOKUP": "TICKET CHECK",
    "Track a ticket": "Track your ticket",
    "Track": "Track",
    "DIRECTORY": "DIRECTORY",
    "Department lines": "Department lines",
    "CITIZEN DESK": "CITIZEN DESK",
    "Log an issue": "Report issue",
    "Full name": "Full name",
    "Ward": "Ward",
    "Priority": "Priority",
    "Normal inquiry": "Normal question",
    "Urgent (burst pipe, downed line, flooding)": "Urgent (pipe burst, line down, flood)",
    "Phone (optional)": "Phone (optional)",
    "Details": "Details",
    "Street, landmark, and what is happening": "Street, landmark, and wetin dey happen",
    "Submit and get reference ID": "Submit and get reference ID",
    "LOGGED TICKETS": "TICKETS WEY DEM LOG",
    "Logged": "Logged",
    "Dispatched": "Dispatched",
    "Print checklist": "Print checklist",
    "Pay fee online": "Pay fee online",
    "FEE AND TURNAROUND": "FEE AND TIME",
    "DESK": "DESK",
    "DOCUMENT PROGRESS": "DOCUMENT PROGRESS",
    "REQUIRED DOCUMENTS": "DOCUMENTS WEY YOU NEED",
    "{done} of {total} checked": "{done} of {total} don check",
    "READY · all documents confirmed": "READY · all documents don confirm",
    "Checklist →": "Checklist →",
    "No services match your search.": "No service match your search.",
    "WASTE COLLECTION": "RUBBISH COLLECTION",
    "HEALTH POST": "HEALTH POST",
    "COUNCILLOR": "COUNCILLOR",
    "WARD PHONE": "WARD PHONE",
    "Nearest office: {office}, about {km} km away.": "Nearest office: {office}, about {km} km away.",
    "URGENT": "URGENT",
    "Nothing matches these filters.": "Nothing match these filters.",
    "No contacts match.": "No contact match.",
    "No tickets saved on this device.": "No ticket dey save for this device.",
    "No tickets with status {status}.": "No {status} ticket.",
    "No ticket found for \"{ref}\".": "No ticket find for \"{ref}\".",
    "Enter your name and describe the issue.": "Put your name and describe the wahala.",
    "Ticket {id} created. Keep this reference.": "Ticket {id} don create. Keep this reference.",
    "Could not save the ticket. Please try again.": "Ticket no save. Try again.",
    "Enter a reference ID first.": "Put reference ID first.",
    "Location is not available on this device.": "Location no dey available for this device.",
    "The map has not loaded yet.": "Map never load yet.",
    "Could not get your location. Allow location access and try again.": "Location no load. Allow location and try again.",
    "Comments": "Comments",
    "No comments yet.": "Comment no dey yet.",
    "Your name": "Your name",
    "Write a comment": "Write your comment",
    "Post comment": "Post comment",
    "Comment posted.": "Comment don post.",
    "Enter your name and a comment.": "Put your name and comment.",
    "Could not post the comment. Please try again.": "Comment no post. Try again.",
    "Comments are turned off in privacy settings.": "Comments dey off for privacy settings.",
    "Ticket shown for this visit only. Turn on ticket saving in privacy settings to keep it.": "Ticket dey show for this visit only. Turn on ticket saving for privacy settings if you want keep am."
  }
};

/* ---------- State and translation helpers ---------- */

let lang = LANGS.includes(readLocal(KEYS.lang, "en")) ? readLocal(KEYS.lang, "en") : "en";
let theme = readLocal(KEYS.theme, "dark") === "light" ? "light" : "dark";
let wardSel = Object.keys(WARDS)[0];
let catSel = "all";
let ticketFilter = "All";
let svcSel = null;
let map = null;
let markers = {};
let userMarker = null;
let nearestInfo = null;
let lastRef = null;
let openNid = null;
let commentCache = {};

const tr = (text) => (TEXT[lang] && TEXT[lang][text]) || text;
const fmt = (text, vars = {}) => tr(text).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

// Containers that script.js renders itself. The page translator skips these.
const DYNAMIC = [
  "themeBtn", "serviceGrid", "wardPills", "wardInfo", "officeName", "officeAddr", "nearest",
  "latest", "eventsPreview", "eventGrid", "quickContacts", "noticeGrid", "contactList",
  "ticketList", "trackResult", "dTag", "dTitle", "dBody"
];

const originals = new WeakMap();
const placeholders = new Map();

function translatePage() {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);

  nodes.forEach((node) => {
    const el = node.parentElement;
    if (!el || el.tagName === "SCRIPT" || el.tagName === "STYLE") return;
    if (DYNAMIC.some((id) => el.closest("#" + id))) return;
    if (!originals.has(node)) originals.set(node, node.nodeValue);

    const src = originals.get(node);
    if (!src.trim()) return;
    node.nodeValue = src.match(/^\s*/)[0] + tr(src.trim()) + src.match(/\s*$/)[0];
  });

  document.querySelectorAll("[placeholder]").forEach((el) => {
    if (!placeholders.has(el)) placeholders.set(el, el.placeholder);
    el.placeholder = tr(placeholders.get(el));
  });
}

/* ---------- Language and theme ---------- */

function applyTheme(next) {
  if (next) theme = next;
  document.documentElement.dataset.theme = theme;
  writeLocal(KEYS.theme, theme);
  $("themeBtn").textContent = theme === "dark" ? tr("Light") : tr("Dark");
}

function applyLang(next) {
  if (next) lang = next;
  writeLocal(KEYS.lang, lang);
  document.documentElement.lang = lang;
  document.querySelectorAll(".lang button").forEach((b) => b.classList.toggle("active", b.dataset.lang === lang));
  translatePage();
  renderAll();
}

/* ---------- Menu ---------- */

function setMenu(open) {
  document.body.classList.toggle("menu-open", open);
  $("menuToggle").setAttribute("aria-expanded", String(open));
}

setMenu(!mobileMQ.matches);
mobileMQ.addEventListener("change", () => setMenu(!mobileMQ.matches));
$("menuToggle").addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
$("menuClose").addEventListener("click", () => setMenu(false));
$("scrim").addEventListener("click", () => setMenu(false));

/* ---------- Views ---------- */

function show(view) {
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === view));
  document.querySelectorAll("[data-view]").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
  if (mobileMQ.matches) setMenu(false);
  if (view === "wards" && map) setTimeout(() => map.invalidateSize(), 60);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", (e) => {
  e.preventDefault();
  show(b.dataset.view);
}));

/* ---------- Services and checklist drawer ---------- */

function checksFor(serviceId) {
  return readLocal(KEYS.checks, {})[serviceId] || [];
}

function saveChecks(serviceId, values) {
  const all = readLocal(KEYS.checks, {});
  all[serviceId] = values;
  writeLocal(KEYS.checks, all);
}

function renderServices(q = "") {
  const term = q.toLowerCase();
  const list = SERVICES.filter((s) => (s.title + s.summary).toLowerCase().includes(term));
  $("serviceGrid").innerHTML = list.map((s) => `
    <button class="item" data-svc="${esc(s.id)}">
      <span class="tag ${esc(s.tone)}">${esc(tr(s.tag))}</span>
      <h3>${esc(tr(s.title))}</h3>
      <p>${esc(tr(s.summary))}</p>
      <div class="foot"><span>${esc(s.fee)}</span><span>${esc(tr("Checklist →"))}</span></div>
    </button>`).join("") || `<p class="muted">${esc(tr("No services match your search."))}</p>`;
}

$("serviceGrid").addEventListener("click", (e) => {
  const card = e.target.closest("[data-svc]");
  if (card) openDrawer(card.dataset.svc);
});

function renderDrawer() {
  if (!svcSel) return;
  const saved = checksFor(svcSel.id);

  $("dTag").textContent = tr(svcSel.tag);
  $("dTitle").textContent = tr(svcSel.title);
  $("dBody").innerHTML = `
    <p class="muted">${esc(tr(svcSel.summary))}</p>
    <div class="tile"><span class="kicker">${esc(tr("FEE AND TURNAROUND"))}</span><b>${esc(svcSel.fee)} · ${esc(tr(svcSel.turnaround))}</b></div>
    <div class="tile"><span class="kicker">${esc(tr("DESK"))}</span><b>${esc(tr(svcSel.desk))}</b></div>
    <div class="tile">
      <div class="meta"><span class="kicker" style="margin:0">${esc(tr("DOCUMENT PROGRESS"))}</span><span id="dCount" class="mono"></span></div>
      <div class="progress"><span id="dBar"></span></div>
    </div>
    <span class="kicker">${esc(tr("REQUIRED DOCUMENTS"))}</span>
    ${svcSel.docs.map((d, i) => `
      <label class="check">
        <input type="checkbox" data-doc="${i}" ${saved[i] ? "checked" : ""}>
        <span>${esc(tr(d))}</span>
      </label>`).join("")}
    <p id="dReady" class="kicker"></p>`;

  $("dPay").href = svcSel.payUrl;
  updateProgress();
}

function openDrawer(id) {
  svcSel = SERVICES.find((s) => s.id === id);
  renderDrawer();
  $("drawer").classList.add("open");
  $("drawerBg").hidden = false;
  $("drawerBg").classList.add("open");
}

function updateProgress() {
  if (!svcSel) return;
  const boxes = [...$("dBody").querySelectorAll("input[data-doc]")];
  const done = boxes.filter((b) => b.checked).length;
  const pct = boxes.length ? Math.round((done / boxes.length) * 100) : 0;

  $("dCount").textContent = fmt("{done} of {total} checked", { done, total: boxes.length });
  $("dBar").style.width = pct + "%";
  $("dReady").textContent = done === boxes.length ? tr("READY · all documents confirmed") : "";
  saveChecks(svcSel.id, boxes.map((b) => b.checked));
}

function closeDrawer() {
  $("drawer").classList.remove("open");
  $("drawerBg").classList.remove("open");
  $("drawerBg").hidden = true;
}

$("dBody").addEventListener("change", (e) => {
  if (e.target.matches("input[data-doc]")) updateProgress();
});
$("dClose").addEventListener("click", closeDrawer);
$("drawerBg").addEventListener("click", closeDrawer);
$("dPrint").addEventListener("click", () => window.print());

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeDrawer();
    if (mobileMQ.matches) setMenu(false);
  }
});

/* ---------- Wards and office map ---------- */

function officeIcon(active) {
  return L.divIcon({
    className: "",
    html: `<div class="pin ${active ? "active" : ""}"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11]
  });
}

function initMap() {
  if (typeof L === "undefined") {
    $("mapFallback").hidden = false;
    return;
  }
  map = L.map("map", { scrollWheelZoom: false }).setView([6.4540, 7.5110], 14);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);

  Object.entries(WARDS).forEach(([name, w]) => {
    const marker = L.marker([w.lat, w.lng], { icon: officeIcon(false) }).addTo(map);
    marker.bindTooltip(w.office);
    marker.on("click", () => selectWard(name));
    markers[name] = marker;
  });

  window.addEventListener("resize", () => map && map.invalidateSize());
}

function selectWard(name) {
  wardSel = name;
  renderWards();
}

function renderWards(move = true) {
  $("wardPills").innerHTML = Object.keys(WARDS).map((w) =>
    `<button class="pill ${w === wardSel ? "active" : ""}" data-ward="${esc(w)}">${esc(w)}</button>`).join("");

  const d = WARDS[wardSel];
  $("wardInfo").innerHTML = `
    <div class="tile"><span class="kicker">${esc(tr("WASTE COLLECTION"))}</span><b>${esc(tr(d.waste))}</b></div>
    <div class="tile"><span class="kicker">${esc(tr("HEALTH POST"))}</span><b>${esc(d.clinic)}</b></div>
    <div class="tile"><span class="kicker">${esc(tr("COUNCILLOR"))}</span><b>${esc(d.councillor)}</b></div>
    <div class="tile"><span class="kicker">${esc(tr("WARD PHONE"))}</span><a class="ward-phone" href="tel:${esc(d.phone.replace(/\s/g, ""))}">${esc(d.phone)}</a></div>`;

  $("officeName").textContent = d.office;
  $("officeAddr").textContent = d.address;
  $("mapLink").href = `https://www.google.com/maps/dir/?api=1&destination=${d.lat},${d.lng}`;

  if (map) {
    Object.entries(markers).forEach(([name, m]) => m.setIcon(officeIcon(name === wardSel)));
    if (move) map.flyTo([d.lat, d.lng], 15, { duration: 0.6 });
    markers[wardSel].openTooltip();
  }
}

$("wardPills").addEventListener("click", (e) => {
  const b = e.target.closest("[data-ward]");
  if (b) selectWard(b.dataset.ward);
});

function showNearest() {
  if (!nearestInfo) return;
  $("nearest").textContent = fmt("Nearest office: {office}, about {km} km away.", {
    office: WARDS[nearestInfo.name].office,
    km: nearestInfo.km.toFixed(1)
  });
}

$("locateBtn").addEventListener("click", () => {
  if (!navigator.geolocation) return toast("Location is not available on this device.");
  if (!map) return toast("The map has not loaded yet.");

  navigator.geolocation.getCurrentPosition((pos) => {
    const { latitude: lat, longitude: lng } = pos.coords;
    if (!userMarker) {
      userMarker = L.circleMarker([lat, lng], { radius: 8, color: "#38bdf8", fillColor: "#38bdf8", fillOpacity: 0.9 }).addTo(map);
    } else {
      userMarker.setLatLng([lat, lng]);
    }

    let nearest = null;
    let nearestKm = Infinity;
    Object.entries(WARDS).forEach(([name, w]) => {
      const km = map.distance([lat, lng], [w.lat, w.lng]) / 1000;
      if (km < nearestKm) { nearestKm = km; nearest = name; }
    });

    nearestInfo = { name: nearest, km: nearestKm };
    selectWard(nearest);
    map.fitBounds([[lat, lng], [WARDS[nearest].lat, WARDS[nearest].lng]], { padding: [40, 40] });
    showNearest();
  }, () => toast("Could not get your location. Allow location access and try again."), {
    enableHighAccuracy: true,
    timeout: 10000
  });
});

/* ---------- Events ---------- */

function dateLabel(iso) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function eventCard(ev) {
  return `
    <article class="item">
      <div class="meta">
        <span class="tag blue">${esc(dateLabel(ev.date))}</span>
        <small>${esc(ev.time)}</small>
      </div>
      <h3>${esc(tr(ev.title))}</h3>
      <p>${esc(tr(ev.desc))}</p>
      <small>${esc(tr(ev.venue))}</small>
      ${commentsBlock("ev-" + ev.date)}
    </article>`;
}

function renderEvents() {
  const sorted = [...EVENTS].sort((a, b) => a.date.localeCompare(b.date));
  $("eventGrid").innerHTML = sorted.map(eventCard).join("");
  $("eventsPreview").innerHTML = sorted.slice(0, 2).map(eventCard).join("");
}

/* ---------- Quick contacts ---------- */

function contactRow(c) {
  return `
    <div class="row">
      <div><b>${esc(tr(c.unit))}</b><small>${esc(tr(c.hours))}</small></div>
      <a href="tel:${esc(c.phone.replace(/\s/g, ""))}">${esc(c.phone)}</a>
    </div>`;
}

function renderQuickContacts() {
  $("quickContacts").innerHTML = `<div class="rows">${CONTACTS.map(contactRow).join("")}</div>`;
}

/* ---------- Announcements and comments (saved on the server) ---------- */

function commentsFor(id) {
  return commentCache[id] || [];
}

async function loadComments() {
  commentCache = await apiRequest("/api/comments").catch(() => ({}));
}

function commentsBlock(id) {
  const list = commentsFor(id);
  const items = list.map((c) => `
    <div class="row">
      <div><b>${esc(c.name)}</b><small>${esc(c.date)}</small><p>${esc(c.text)}</p></div>
    </div>`).join("") || `<p class="muted">${esc(tr("No comments yet."))}</p>`;

  return `
    <details class="comments" data-nid="${esc(id)}" ${openNid === id ? "open" : ""}>
      <summary>${esc(tr("Comments"))} (${list.length})</summary>
      <div class="rows">${items}</div>
      <form class="cform" data-nid="${esc(id)}">
        <input name="name" placeholder="${esc(tr("Your name"))}" autocomplete="name">
        <textarea name="text" rows="2" placeholder="${esc(tr("Write a comment"))}"></textarea>
        <button class="btn" type="submit">${esc(tr("Post comment"))}</button>
      </form>
    </details>`;
}

const NOTICE_TONE = { alert: "red", event: "blue", notice: "gold" };

function noticeCard(n) {
  const tone = NOTICE_TONE[n.category] || "";
  return `
    <article class="item">
      <div class="meta">
        <span class="tag ${tone}">${esc(tr(n.category.toUpperCase()))}</span>
        <small>${esc(n.date)}</small>
      </div>
      <h3>${esc(tr(n.title))}</h3>
      <p>${esc(tr(n.body))}</p>
      ${commentsBlock(n.id)}
    </article>`;
}

function renderNotices(q = "") {
  const term = q.toLowerCase();
  const list = NOTICES.filter((n) =>
    (catSel === "all" || n.category === catSel) &&
    (n.title + n.body).toLowerCase().includes(term));
  $("noticeGrid").innerHTML = list.map(noticeCard).join("") ||
    `<p class="muted">${esc(tr("Nothing matches these filters."))}</p>`;
}

function renderLatest() {
  $("latest").innerHTML = NOTICES.slice(0, 3).map(noticeCard).join("");
}

$("catPills").addEventListener("click", (e) => {
  const b = e.target.closest("[data-cat]");
  if (!b) return;
  catSel = b.dataset.cat;
  document.querySelectorAll("#catPills .pill").forEach((p) => p.classList.toggle("active", p === b));
  renderNotices($("search").value);
});

document.addEventListener("submit", async (e) => {
  const form = e.target;
  if (!form.matches(".cform")) return;
  e.preventDefault();

  const name = form.elements.name.value.trim();
  const text = form.elements.text.value.trim();
  if (!name || !text) return toast("Enter your name and a comment.");

  const id = form.dataset.nid;
  try {
    await apiRequest("/api/comments", { method: "POST", body: { nid: id, name, text } });
  } catch {
    return toast("Could not post the comment. Please try again.");
  }

  await loadComments();
  openNid = id;
  renderAll();
  toast("Comment posted.");
});

/* ---------- Contacts ---------- */

function renderContacts(q = "") {
  const term = q.toLowerCase();
  const rows = CONTACTS.filter((c) => (c.unit + c.phone).toLowerCase().includes(term));
  $("contactList").innerHTML = rows.map(contactRow).join("") ||
    `<p class="muted">${esc(tr("No contacts match."))}</p>`;
}

/* ---------- Tickets ---------- */

function ticketRow(t) {
  const urgent = t.priority === "Urgent";
  return `
    <div class="row ${urgent ? "urgent" : ""}">
      <div>
        <b class="mono">${esc(t.id)} · ${esc(t.ward)}</b>
        <small>${urgent ? "⚠ " + esc(tr("URGENT")) + " · " : ""}${esc(t.details)}</small>
      </div>
      <span class="tag ${t.status === "Dispatched" ? "blue" : ""}">${esc(tr(t.status))}</span>
    </div>`;
}

async function loadTickets() {
  try {
    const list = await apiRequest("/api/tickets");
    return Array.isArray(list) && list.length ? list : SEED_TICKETS;
  } catch {
    return SEED_TICKETS;
  }
}

async function renderTickets() {
  const all = await loadTickets();
  const list = ticketFilter === "All" ? all : all.filter((t) => t.status === ticketFilter);
  const empty = ticketFilter === "All"
    ? tr("No tickets saved on this device.")
    : fmt("No tickets with status {status}.", { status: tr(ticketFilter) });

  $("kpiTickets").textContent = all.length;
  $("ticketCount").textContent = all.length;
  $("ticketList").innerHTML = list.map(ticketRow).join("") || `<p class="muted">${esc(empty)}</p>`;
}

$("ticketFilters").addEventListener("click", (e) => {
  const b = e.target.closest("[data-filter]");
  if (!b) return;
  ticketFilter = b.dataset.filter;
  document.querySelectorAll("#ticketFilters .pill").forEach((p) => p.classList.toggle("active", p === b));
  renderTickets();
});

$("ticketForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("tName").value.trim();
  const details = $("tDetails").value.trim();
  if (!name || !details) return toast("Enter your name and describe the issue.");

  const existing = await loadTickets();
  let id;
  do { id = "EN-" + (500 + Math.floor(Math.random() * 900)); }
  while (existing.some((t) => t.id === id));

  const ticket = {
    id,
    name,
    ward: $("tWard").value,
    priority: $("tPriority").value,
    phone: $("tPhone").value.trim(),
    details,
    status: "Logged"
  };

  try {
    await apiRequest("/api/tickets", { method: "POST", body: ticket });
  } catch {
    return toast("Could not save the ticket. Please try again.");
  }

  e.target.reset();
  await renderTickets();
  toast("Ticket {id} created. Keep this reference.", { id });
  if (!consent.tickets) toast("Ticket shown for this visit only. Turn on ticket saving in privacy settings to keep it.");
});

async function lookup(ref) {
  lastRef = ref;
  const hit = await apiRequest("/api/tickets/" + encodeURIComponent(ref)).catch(() => null);
  $("trackResult").innerHTML = hit
    ? ticketRow(hit)
    : `<p class="muted">${esc(fmt('No ticket found for "{ref}".', { ref }))}</p>`;
}

$("trackForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const ref = $("trackInput").value.trim().toUpperCase().replace(/^#/, "");
  if (!ref) return toast("Enter a reference ID first.");
  lookup(ref);
});

/* ---------- Privacy settings ---------- */

function openPrivacy() {
  document.querySelectorAll("[data-consent]").forEach((c) => { c.checked = !!consent[c.dataset.consent]; });
  const d = $("privacyDlg");
  if (d.showModal) d.showModal();
  else d.setAttribute("open", "");
}

function closePrivacy() {
  const d = $("privacyDlg");
  if (d.close) d.close();
  else d.removeAttribute("open");
}

function savePrivacy() {
  document.querySelectorAll("[data-consent]").forEach((c) => { consent[c.dataset.consent] = c.checked; });
  writeLocal(KEYS.consent, consent);

  // Turning a choice off removes the data it covers from this device.
  Object.entries(CATEGORY_KEYS).forEach(([cat, keys]) => {
    if (!consent[cat]) keys.forEach((k) => { try { localStorage.removeItem(k); } catch {} });
  });

  closePrivacy();
  toast("Privacy choices saved.");
  renderAll();
}

function wipeData() {
  Object.values(KEYS).forEach((k) => {
    if (k !== KEYS.consent) { try { localStorage.removeItem(k); } catch {} }
  });
  consent = { ...DEFAULT_CONSENT };
  writeLocal(KEYS.consent, consent);
  closePrivacy();
  toast("Your data on this device has been deleted.");
  renderAll();
}

$("openPrivacy").addEventListener("click", openPrivacy);
$("closePrivacy").addEventListener("click", closePrivacy);
$("saveConsent").addEventListener("click", savePrivacy);
$("wipeData").addEventListener("click", wipeData);

/* ---------- Toast ---------- */

function toast(msg, vars) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = fmt(msg, vars);
  $("toasts").appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

/* ---------- Search across the portal ---------- */

$("search").addEventListener("input", (e) => {
  const q = e.target.value;
  renderServices(q);
  renderNotices(q);
  renderContacts(q);
});

/* ---------- Full re-render, used on language change, comment posts, and privacy changes ---------- */

function renderAll() {
  applyTheme();
  const q = $("search").value;
  renderServices(q);
  renderWards(false);
  renderEvents();
  renderQuickContacts();
  renderNotices(q);
  renderLatest();
  renderContacts(q);
  renderDrawer();
  showNearest();
  renderTickets();
  if (lastRef) lookup(lastRef);
}

/* ---------- Install and offline ---------- */

let deferredPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  $("installBtn").hidden = false;
});
$("installBtn").addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  $("installBtn").hidden = true;
});
window.addEventListener("appinstalled", () => { $("installBtn").hidden = true; });

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

/* ---------- Boot ---------- */

$("kpiWards").textContent = Object.keys(WARDS).length;
$("tWard").innerHTML = Object.keys(WARDS).map((w) => `<option>${esc(w)}</option>`).join("");
document.querySelectorAll(".lang button").forEach((b) =>
  b.addEventListener("click", () => applyLang(b.dataset.lang)));
$("themeBtn").addEventListener("click", () => applyTheme(theme === "dark" ? "light" : "dark"));

initMap();
applyTheme();
applyLang();
renderServices();
loadComments().then(renderAll);

/* ---------- Office status (Mon–Fri, 8:00 a.m. – 4:00 p.m.) ---------- */

function updateOpenStatus() {
  const el = $("openStatus");
  if (!el) return;
  const now = new Date();
  const day = now.getDay();
  const mins = now.getHours() * 60 + now.getMinutes();
  const open = day >= 1 && day <= 5 && mins >= 480 && mins < 960;
  el.textContent = open ? "Office open" : "Office closed";
  el.classList.toggle("open", open);
  el.classList.toggle("closed", !open);
}

updateOpenStatus();
setInterval(updateOpenStatus, 60000);