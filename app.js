let DATA = [];
let filtered = [];
let currentPage = 1;

const pageSize = 50;
const filterKeys = [
  "Favori_Ders",
  "Bölge",
  "Üniversite_Hedefi",
  "Alan",
  "Cinsiyet",
  "Okul_Türü",
  "Meslek_Hedefi"
];

const tableKeys = [
  "Öğrenci_İd",
  "Alan",
  "Cinsiyet",
  "Okul_Türü",
  "Bölge",
  "Favori_Ders",
  "Üniversite_Hedefi",
  "Meslek_Hedefi",
  "Lise_Mezuniyet_Ortalaması",
  "Günlük_Çalışma_Süresi",
  "Haftalık_Çalışma_Süresi",
  "TYT_Puan",
  "AYT_Puan"
];

const numericKeys = [
  "TYT_Puan",
  "AYT_Puan",
  "Lise_Mezuniyet_Ortalaması",
  "Günlük_Çalışma_Süresi",
  "Haftalık_Çalışma_Süresi",
  "Sınav_Stresi"
];

const $ = (id) => document.getElementById(id);

function safeValue(value) {
  return value === undefined || value === null || value === "" ? "-" : value;
}

function fmt(value, digits = 1) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "-";
  return num.toFixed(digits);
}

function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

async function loadData() {
  try {
    const response = await fetch("data.json");
    if (!response.ok) throw new Error("data.json okunamadı.");
    DATA = await response.json();
    filtered = [...DATA];

    $("recordBadge").textContent = `${DATA.length.toLocaleString("tr-TR")} kayıt`;
    $("loadingNote").style.display = "none";

    setupFilters();
    renderHeader();
    applyFilters();
    bindEvents();
  } catch (err) {
    $("loadingNote").className = "error";
    $("loadingNote").textContent = "Veri yüklenemedi. GitHub Pages üzerinde dosyaların aynı klasörde olduğundan emin ol.";
    console.error(err);
  }
}

function setupFilters() {
  for (const key of filterKeys) {
    const select = $(key);
    if (!select) continue;

    const values = [...new Set(DATA.map(row => row[key]).filter(Boolean))]
      .sort((a, b) => String(a).localeCompare(String(b), "tr"));

    select.innerHTML = `<option value="">Tümü</option>` + values
      .map(value => `<option value="${String(value).replaceAll('"', '&quot;')}">${value}</option>`)
      .join("");
  }
}

function renderHeader() {
  $("thead").innerHTML = tableKeys.map(key => `<th>${key.replaceAll("_", " ")}</th>`).join("");
}

function applyFilters() {
  const query = $("q").value.trim().toLocaleLowerCase("tr-TR");
  const activeFilters = Object.fromEntries(
    filterKeys.map(key => [key, $(key).value]).filter(([, value]) => value)
  );

  const startedAt = performance.now();

  filtered = DATA.filter(row => {
    for (const [key, value] of Object.entries(activeFilters)) {
      if (String(row[key]) !== String(value)) return false;
    }

    if (query) {
      const haystack = Object.values(row).join(" ").toLocaleLowerCase("tr-TR");
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  currentPage = 1;
  render();

  const elapsed = Math.round(performance.now() - startedAt);
  $("perfNote").textContent = `Filtreleme: ${elapsed} ms`;
}

function render() {
  renderStats();
  renderTable();
}

function average(key) {
  const nums = filtered.map(row => Number(row[key])).filter(Number.isFinite);
  if (!nums.length) return "-";
  return (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1);
}

function renderStats() {
  const stats = [
    ["Eşleşen öğrenci", filtered.length.toLocaleString("tr-TR")],
    ["TYT ortalaması", average("TYT_Puan")],
    ["AYT ortalaması", average("AYT_Puan")],
    ["Lise ortalaması", average("Lise_Mezuniyet_Ortalaması")]
  ];

  $("stats").innerHTML = stats.map(([label, value]) => `
    <div class="stat">
      <span>${label}</span>
      <b>${value}</b>
    </div>
  `).join("");
}

function renderTable() {
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  currentPage = Math.min(Math.max(currentPage, 1), totalPages);

  const start = (currentPage - 1) * pageSize;
  const rows = filtered.slice(start, start + pageSize);

  $("tbody").innerHTML = rows.map(row => `
    <tr>
      ${tableKeys.map(key => `<td>${safeValue(row[key])}</td>`).join("")}
    </tr>
  `).join("");

  $("resultInfo").textContent = `${filtered.length.toLocaleString("tr-TR")} sonuç içinden ${rows.length} kayıt gösteriliyor`;
  $("pageInfo").textContent = `${currentPage} / ${totalPages}`;

  $("prevBtn").disabled = currentPage <= 1;
  $("nextBtn").disabled = currentPage >= totalPages;
}

function randomStudent() {
  const list = filtered.length ? filtered : DATA;
  const row = list[Math.floor(Math.random() * list.length)];
  if (!row) return;

  $("randomCard").classList.add("show");
  $("randomCard").innerHTML = `
    <h3>🎯 Rastgele Öğrenci #${safeValue(row["Öğrenci_İd"])}</h3>
    <p>
      <b>Alan:</b> ${safeValue(row["Alan"])} ·
      <b>Bölge:</b> ${safeValue(row["Bölge"])} ·
      <b>Favori ders:</b> ${safeValue(row["Favori_Ders"])} ·
      <b>Hedef:</b> ${safeValue(row["Üniversite_Hedefi"])}
    </p>
    <p>
      <b>TYT:</b> ${safeValue(row["TYT_Puan"])} ·
      <b>AYT:</b> ${safeValue(row["AYT_Puan"])} ·
      <b>Meslek:</b> ${safeValue(row["Meslek_Hedefi"])}
    </p>
  `;
}

function clearFilters() {
  $("q").value = "";
  for (const key of filterKeys) $(key).value = "";
  $("randomCard").classList.remove("show");
  applyFilters();
}

function bindEvents() {
  $("q").addEventListener("input", debounce(applyFilters, 250));
  for (const key of filterKeys) $(key).addEventListener("change", applyFilters);

  $("randomBtn").addEventListener("click", randomStudent);
  $("clearBtn").addEventListener("click", clearFilters);

  $("prevBtn").addEventListener("click", () => {
    currentPage--;
    renderTable();
  });

  $("nextBtn").addEventListener("click", () => {
    currentPage++;
    renderTable();
  });
}

loadData();
