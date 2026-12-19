const pages = [
  "Εξώφυλλο",
  "Η φιλοσοφία",
  "Περιεχόμενα",
  "Καφές και ροφήματα",
  "Καφέδες",
  "Σοκολάτα, τσάι, χυμοί",
  "Milkshakes",
  "Bubble tea και γρανίτες",
  "Mploum special",
  "Κουτιά",
  "Χειροποίητες γλυκές",
  "Παγωτό",
  "Gelato",
  "Προφιτερόλ",
  "Προφιτερόλ, γεύσεις",
  "Γλυκές και αλμυρές",
  "Λουκουμάδες",
  "Βάφλες και κρέπες",
  "Φτιάξε το δικό σου",
  "Αλμυρές κρέπες και σάντουιτς",
  "Snack και σαλάτες",
  "Αναψυκτικά, χυμοί, μπύρες"
];

const sheet = document.getElementById("sheet");
const frame = document.getElementById("frame");
const leaf = document.getElementById("leaf");
const count = document.getElementById("count");
const prev = document.getElementById("prev");
const next = document.getElementById("next");
const jumps = document.getElementById("jumps");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let index = 0;

pages.forEach((title, i) => {
  const a = document.createElement("a");
  a.href = `#p=${i + 1}`;
  a.textContent = String(i + 1);
  a.setAttribute("aria-label", `${i + 1}. ${title}`);
  a.addEventListener("click", (event) => {
    event.preventDefault();
    go(i);
  });
  jumps.append(a);
});

let priceDoc = null;
let spots = null;

function fitType() {
  if (!frame || !sheet.clientHeight) return;
  frame.style.setProperty("--sheet-h", sheet.clientHeight + "px");
}

function renderPrices() {
  const layer = document.getElementById("sheet-prices");
  if (!layer) return;
  layer.replaceChildren();
  const page = priceDoc && priceDoc.pages.find((entry) => entry.page === index + 1);
  if (!page || !spots) return;
  page.items.forEach((item) => {
    const price = (item.price || "").trim();
    const spot = spots[item.id];
    if (!price || !spot) return;
    const el = document.createElement("span");
    el.className = "on-sheet" + (spot.align === "center" ? " is-center" : "");
    el.style.left = spot.x + "%";
    el.style.top = spot.y + "%";
    el.style.background = spot.paper;
    el.textContent = price;
    layer.append(el);
  });
}

function paint(i) {
  const n = i + 1;
  const file = String(n).padStart(2, "0");
  sheet.src = `../assets/pages/${file}.jpg`;
  sheet.alt = `${pages[i]}, σελίδα ${n} από ${pages.length}`;
  leaf.textContent = pages[i];
  count.textContent = `${n} / ${pages.length}`;
  document.title = `${pages[i]}, mploum`;
  prev.disabled = i === 0;
  next.disabled = i === pages.length - 1;
  [...jumps.children].forEach((a, k) => {
    if (k === i) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  renderPrices();
}

fetch("../prices.json", { cache: "no-store" })
  .then((response) => (response.ok ? response.json() : null))
  .then((data) => {
    priceDoc = data;
    renderPrices();
  })
  .catch(() => {});

fetch("../assets/price-spots.json", { cache: "no-store" })
  .then((response) => (response.ok ? response.json() : null))
  .then((data) => {
    spots = data;
    renderPrices();
  })
  .catch(() => {});

sheet.addEventListener("load", fitType);
window.addEventListener("resize", fitType);

function go(i) {
  const nextIndex = Math.max(0, Math.min(pages.length - 1, i));
  if (nextIndex === index && sheet.getAttribute("data-ready") === "1") return;
  const apply = () => {
    index = nextIndex;
    paint(index);
    history.replaceState(null, "", `#p=${index + 1}`);
    sheet.dataset.ready = "1";
  };
  if (reduce || sheet.dataset.ready !== "1") {
    apply();
    return;
  }
  frame.classList.add("is-leave");
  window.setTimeout(() => {
    apply();
    frame.classList.remove("is-leave");
    frame.classList.add("is-enter");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => frame.classList.remove("is-enter"));
    });
  }, 300);
}

function fromHash() {
  const match = location.hash.match(/^#p=(\d+)$/);
  const n = match ? Number(match[1]) : 1;
  go(n - 1);
}

prev.addEventListener("click", () => go(index - 1));
next.addEventListener("click", () => go(index + 1));
window.addEventListener("hashchange", fromHash);
window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight") go(index + 1);
  if (event.key === "ArrowLeft") go(index - 1);
});

let startX = null;
sheet.addEventListener("pointerdown", (event) => {
  startX = event.clientX;
});
sheet.addEventListener("pointerup", (event) => {
  if (startX == null) return;
  const dx = event.clientX - startX;
  if (dx > 48) go(index - 1);
  else if (dx < -48) go(index + 1);
  startX = null;
});

fromHash();
