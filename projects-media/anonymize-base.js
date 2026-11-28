// Placeholder data for evidence screenshots.
//
// The app's API answers pass through anonymize() before the app renders them, so screenshots never show real
// people: names, emails, photos and what people wrote become placeholders. The shape stays true, because
// evidence is often about the shape itself (which fields a role receives): a missing key stays missing, a null
// stays null, arrays keep their length, ids and numbers are untouched.
//
// Seeded test personas stay as they are, so the evidence still reads: rows whose id is in keepIds, or whose
// email ends with keepEmailDomain (their ids are then remembered for later answers that carry no email).
//
// The same person always gets the same placeholder (seeded by id), so names agree across shots. When a search
// term is on screen, a placeholder that replaces a matching name still contains the term, so results read as
// matches.
"use strict";

const FIRST = ["Jonas", "Mia", "Elias", "Emma", "Noah", "Hanna", "Paul", "Ben", "Clara", "Finn", "Marie", "Luca", "Sophie", "Felix", "Lina", "Anton", "Ida", "Emil", "Nora", "Jakob", "Ella", "Moritz", "Frieda", "Theo", "Greta", "Leon", "Mila", "Oskar", "Johanna", "Karl"];
const LAST = ["Becker", "Schulz", "Wagner", "Koch", "Richter", "Klein", "Wolf", "Neumann", "Schwarz", "Zimmermann", "Braun", "Hartmann", "Lange", "Werner", "Krause", "Meier", "Lehmann", "Schmid", "Maier", "Herrmann", "Walter", "Mayer", "Huber", "Kaiser", "Fuchs", "Peters", "Lang", "Scholz", "Jung", "Roth"];

// Wider pools, only used to find placeholders that contain a search term.
const FIRST_POOL = [...new Set([...FIRST,
  "Lena", "Helena", "Elena", "Magdalena", "Annalena", "Marlena", "Milena", "Jelena", "Anna", "Hannah", "Susanna", "Marianne",
  "Maria", "Marina", "Martin", "Martina", "Marta", "Markus", "Max", "Maximilian", "Jan", "Jana", "Johann", "Jonah", "Leonie",
  "Leo", "Leonard", "Paula", "Pauline", "Emilia", "Emily", "Eli", "Elif", "Ali", "Alina", "Alex", "Alexander", "Alexandra",
  "Sara", "Sarah", "Lara", "Laura", "Lea", "Leah", "Lia", "Linus", "Lukas", "Luis", "Luisa", "Milan", "Mira", "Miriam",
  "Nina", "Niklas", "Nico", "Nicole", "Ole", "Olivia", "Tim", "Timo", "Tom", "Tobias", "Benjamin", "Ina", "Isa", "Isabel",
  "Jule", "Julia", "Julian", "Julius", "Karla", "Kim", "Lisa", "Liam", "Lotta", "Mats", "Merle", "Nele", "Fiona", "Hugo",
  "Jasper", "Jonathan", "Kian", "Levi", "Rosa", "Ronja", "Samuel", "Selin", "Sofia", "Sophia", "Valentin", "Vincent",
  "Yara", "Zoe", "Amira", "Aylin", "Can", "Deniz", "Emir", "Hamza", "Leyla", "Yusuf", "Daniel", "Daniela", "David",
  "Christian", "Christina", "Stefan", "Stefanie", "Andreas", "Andrea", "Thomas", "Katharina", "Sebastian", "Simon",
  "Simone", "Michael", "Michelle", "Robert", "Roberta", "Peter", "Petra", "Fabian", "Lennart", "Mattis", "Henrik",
  "Henriette", "Carla", "Carlotta", "Charlotte", "Amelie", "Antonia", "Elisa", "Elisabeth", "Victoria", "Viktor"])];
const LAST_POOL = [...new Set([...LAST,
  "Schneider", "Fischer", "Weber", "Meyer", "Schmidt", "Hoffmann", "Schäfer", "Bauer", "König", "Krüger", "Hahn",
  "Vogel", "Friedrich", "Keller", "Günther", "Frank", "Berger", "Winkler", "Lorenz", "Baumann", "Albrecht", "Schumacher",
  "Simon", "Böhm", "Franke", "Ludwig", "Winter", "Kraus", "Martin", "Schulte", "Jäger", "Stein", "Otto", "Sommer",
  "Seidel", "Heinrich", "Brandt", "Haas", "Schreiber", "Graf", "Schulze", "Dietrich", "Ziegler", "Kuhn", "Pohl", "Engel",
  "Horn", "Busch", "Bergmann", "Thomas", "Voigt", "Sauer", "Arnold", "Wolff", "Pfeiffer", "Hansen", "Hermann", "Marx"])];

const FIRST_KEYS = ["firstName", "first_name", "firstname", "givenName", "given_name"];
const LAST_KEYS = ["lastName", "last_name", "lastname", "familyName", "family_name", "surname"];
const FULL_KEYS = ["fullName", "full_name", "fullname", "displayName", "display_name", "publicName", "public_name", "name"];
const EMAIL_KEYS = ["email", "mail", "emailAddress", "email_address"];
const NICK_KEYS = ["nickname", "nick_name"];
const USERNAME_KEYS = ["username", "user_name", "handle"];
// A "name" field is a person's only when the object also carries something only people have.
const PERSON_HINTS = /^(email|mail|emailAddress|email_address|avatar|avatarUrl|avatar_url|photo|profile_picture|profilePicture|initials)$/;

const PHOTO_KEYS = /^(avatar|avatarUrl|avatar_url|avatarPath|avatar_path|profile_picture|profilePicture|profile_photo|profilePhoto|photo|photoUrl|photo_url|picture|image|imageUrl|image_url|thumbnail|thumbnailUrl|thumbnail_url|cover|coverUrl|cover_url)$/;
const TEXT_KEYS = /^(message|body|content|description|text|bio|about|goals?|comment|subject|note|notes|address|street|phone|mobile|iban|bic|birthday|birth_?date|date_of_birth|dateOfBirth|school|city|zip|postal_?code|postcode|motivation|reason|answer|caption|health\w*)$/i;
const FILE_KEYS = /^(files|attachments)$/;
const ENVELOPE_TEXT = /^(message|error)$/;
const EMAIL_RE = /[^\s"'<>@(),;:]+@[^\s"'<>@(),;:]+\.[a-z]{2,}/gi;

// neutral German lines for what members wrote (START's UI is German), the same original always gets the same line
const SAMPLES = [
  "Was für ein inspirierendes Wochenende mit der ganzen Gruppe!",
  "Wir suchen noch zwei Leute für unser Projektteam.",
  "Danke für den tollen Workshop gestern, ich habe viel mitgenommen.",
  "Die Anmeldung für das Sommertreffen ist jetzt offen.",
  "Kleiner Rückblick auf unser letztes Treffen in der Region.",
  "Wer hat Lust, beim nächsten Event mitzuhelfen?",
  "Neue Termine für die Lerngruppe sind jetzt online.",
  "Unser Projekt ist in die nächste Phase gestartet.",
  "Heute haben wir gemeinsam an unseren Präsentationen gearbeitet.",
  "Freue mich schon auf das nächste Netzwerktreffen!",
];
const sampleFor = (orig, key) => {
  const h = hash(orig);
  if (/^(address|street|phone|mobile|iban|bic|zip|postal_?code|postcode|city|school|birthday|birth_?date|date_of_birth|dateOfBirth|health\w*)$/i.test(key)) return "—".replace("—", "-");
  return SAMPLES[h % SAMPLES.length];
};
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const ascii = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss").replace(/[^a-zA-Z]/g, "").toLowerCase();
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
const firstString = (node, keys) => keys.map((k) => node[k]).find((v) => typeof v === "string" && v.trim()) || "";

function createAnonymizer({ keepIds = [], keepEmailDomain = "", search = "" } = {}) {
  const keep = new Set(keepIds.map(String));
  const domain = String(keepEmailDomain || "").toLowerCase();
  let terms = { first: "", last: "" };

  function setSearch(term) {
    const words = String(term || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
    // An email or a phrase with symbols is not a name: nothing to match.
    if (!words.length || words.some((w) => /[^\p{L}\-']/u.test(w))) terms = { first: "", last: "" };
    else terms = { first: words[0], last: words[words.length - 1] };
  }
  setSearch(search);

  function isPerson(node) {
    if (FIRST_KEYS.some((k) => k in node) || LAST_KEYS.some((k) => k in node)) return true;
    return FULL_KEYS.some((k) => typeof node[k] === "string") && Object.keys(node).some((k) => PERSON_HINTS.test(k));
  }

  function isPersona(node) {
    const id = node.id ?? node.user_id ?? node.userId;
    if (id != null && keep.has(String(id))) return true;
    const email = EMAIL_KEYS.map((k) => node[k]).find((v) => typeof v === "string");
    if (domain && email && email.toLowerCase().endsWith(domain)) {
      if (id != null) keep.add(String(id));
      return true;
    }
    return false;
  }

  // A placeholder from the base list, or from the names that contain the search term when the real one did.
  function choose(real, base, pool, term, seed) {
    const r = String(real || "").toLowerCase();
    let list = base;
    if (term && r.includes(term)) {
      const matching = pool.filter((n) => n.toLowerCase().includes(term));
      list = matching.length ? matching : [`${cap(term)}a`, `${cap(term)}o`, `${cap(term)}e`];
    }
    let pick = list[seed % list.length];
    if (pick.toLowerCase() === r && list.length > 1) pick = list[(seed + 1) % list.length];
    return pick;
  }

  function personify(node, out) {
    const seed = hash(node.id ?? node.user_id ?? node.userId ?? node.uuid ?? JSON.stringify(node));
    const realFull = firstString(node, FULL_KEYS);
    const realFirst = firstString(node, FIRST_KEYS) || realFull.split(/\s+/)[0] || "";
    const realLast = firstString(node, LAST_KEYS) || (LAST_KEYS.some((k) => k in node) ? "" : realFull.split(/\s+/).slice(1).join(" "));
    const f = choose(realFirst, FIRST, FIRST_POOL, terms.first, seed);
    const l = choose(realLast, LAST, LAST_POOL, terms.last, seed >>> 5);
    const hasLastKey = LAST_KEYS.some((k) => k in node);
    for (const k of FIRST_KEYS) if (typeof out[k] === "string" && out[k]) out[k] = f;
    for (const k of LAST_KEYS) if (typeof out[k] === "string" && out[k]) out[k] = l; // a null last name stays null
    const hasLast = hasLastKey ? LAST_KEYS.some((k) => typeof out[k] === "string" && out[k]) : /\s/.test(realFull.trim());
    for (const k of FULL_KEYS) if (typeof out[k] === "string" && out[k]) out[k] = hasLast ? `${f} ${l}` : f;
    if (typeof out.initials === "string" && out.initials) {
      out.initials = hasLast ? (f[0] + l[0]).toUpperCase() : f.slice(0, Math.min(2, Math.max(1, node.initials.length))).toUpperCase();
    }
    const tag = seed % 90 + 10;
    for (const k of EMAIL_KEYS) if (typeof out[k] === "string" && out[k]) out[k] = `${ascii(f)}${hasLast ? "." + ascii(l) : ""}${tag}@example.com`;
    for (const k of NICK_KEYS) if (out[k]) out[k] = null;
    for (const k of USERNAME_KEYS) if (typeof out[k] === "string" && out[k]) out[k] = `${ascii(f)}${tag}`;
  }

  function walk(node, key) {
    if (Array.isArray(node)) return key && FILE_KEYS.test(key) ? [] : node.map((n) => walk(n));
    if (node && typeof node === "object") {
      const person = isPerson(node);
      if (person && isPersona(node)) return node;
      const out = {};
      // pictures of things (events, posts, programmes) keep their address; the browser route swaps the
      // picture itself for a neutral one. People's photos are dropped, so the app shows initials.
      for (const [k, v] of Object.entries(node)) out[k] = !person && typeof v === "string" && PHOTO_KEYS.test(k) ? v : walk(v, k);
      if (person) personify(node, out);
      return out;
    }
    if (typeof node === "string") {
      if (key && PHOTO_KEYS.test(key)) return null;
      if (key && TEXT_KEYS.test(key) && node.length > 0) return sampleFor(node, key);
      return node.replace(EMAIL_RE, "someone@example.com");
    }
    return node;
  }

  // The API's own status text ({ message, data } or an error answer) is not something a person wrote, and toasts and
  // validation errors in the evidence depend on it: keep it, minus any email. Everything below it is anonymized.
  function anonymize(json, { status = 200 } = {}) {
    const envelope = json && typeof json === "object" && !Array.isArray(json) && (status >= 400 || "data" in json || "errors" in json);
    if (!envelope) return walk(json);
    const out = {};
    for (const [k, v] of Object.entries(json)) {
      out[k] = ENVELOPE_TEXT.test(k) && typeof v === "string" ? v.replace(EMAIL_RE, "someone@example.com") : walk(v, k);
    }
    return out;
  }

  return {
    anonymize,
    setSearch,
    keptIds: () => [...keep],
  };
}

module.exports = { createAnonymizer };
