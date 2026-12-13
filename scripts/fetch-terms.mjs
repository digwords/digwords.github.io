// Скачивает Google-таблицу в CSV и сохраняет client/public/terms.json.
// Запуск: node scripts/fetch-terms.mjs            — из таблицы
//         node scripts/fetch-terms.mjs file.csv   — из локального CSV (для проверки)
import { readFile, writeFile, mkdir } from "node:fs/promises";

const SHEET_ID = process.env.SHEET_ID || "1RcUCuK8JX-V55lbp8GJ8L8DQ9KaLNo7pG3QXqfwMy5g";
const SHEET_GID = process.env.SHEET_GID || "0";
const CSV_URL =
  process.env.SHEET_CSV_URL ||
  `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${SHEET_GID}`;
const OUT = new URL("../client/public/terms.json", import.meta.url);

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const clean = (v) => {
  const s = (v ?? "").trim();
  return s === "" ? null : s;
};

async function loadCsv() {
  const local = process.argv[2];
  if (local) return readFile(local, "utf8");
  const res = await fetch(CSV_URL, { redirect: "follow" });
  const text = await res.text();
  if (!res.ok || /^\s*<(!doctype|html)/i.test(text)) {
    throw new Error(
      `Не удалось скачать таблицу (HTTP ${res.status}). ` +
      `Проверьте, что доступ к таблице открыт: «Все, у кого есть ссылка — читатель».`
    );
  }
  return text;
}

const rows = parseCsv((await loadCsv()).replace(/^﻿/, ""));
const header = rows[0].map((h) => h.trim().toLowerCase());
const col = (...names) => header.findIndex((h) => names.some((n) => h === n.toLowerCase()));
const idx = {
  id: 0,
  section: col("Раздел", "Section"),
  term: col("Термин", "Term"),
  definition: col("Определение", "Definition"),
  usage: col("Пример употребления", "Usage Example"),
  // в таблице «Aнглийский» начинается с латинской A — учитываем оба варианта
  english: col("Aнглийский эквивалент", "Английский эквивалент", "English Equivalent"),
  related: col("Смежные термины", "Related Terms"),
  source: col("Источник", "Source"),
  url: col("URL"),
};
for (const k of ["section", "term", "definition"]) {
  if (idx[k] < 0) throw new Error(`В таблице не найден столбец для поля «${k}». Заголовки: ${rows[0].join(" | ")}`);
}

const get = (r, i) => (i >= 0 ? clean(r[i]) : null);
const seen = new Set();
const terms = [];
rows.slice(1).forEach((r, n) => {
  const term = get(r, idx.term);
  const definition = get(r, idx.definition);
  if (!term || !definition) return; // пустые строки пропускаем
  let id = get(r, idx.id) || String(n + 1);
  if (seen.has(id)) id = `${id}-${n + 1}`;
  seen.add(id);
  const related = get(r, idx.related);
  terms.push({
    id,
    section: get(r, idx.section) || "",
    term,
    definition,
    usageExample: get(r, idx.usage),
    englishEquivalent: get(r, idx.english),
    relatedTerms: related ? related.split(/[,;]/).map((t) => t.trim()).filter(Boolean) : null,
    source: get(r, idx.source),
    url: get(r, idx.url),
  });
});

if (terms.length === 0) throw new Error("В таблице не нашлось ни одного термина — сайт не обновляю.");
await mkdir(new URL(".", OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(terms));
console.log(`Сохранено терминов: ${terms.length}`);
