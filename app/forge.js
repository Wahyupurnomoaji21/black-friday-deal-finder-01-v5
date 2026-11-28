// DealForge renderer — builds the whole page from the deal book at load time.
// Everything the shopper sees is derived from DEAL_ROWS + forge-score.js:
// hero top 3, stats bar, new-low strip, best-by-category, the filterable grid
// and the cross-store compare tables. No data is typed into the HTML.

import { DEAL_ROWS, COMPARE_GROUPS, CATEGORIES, STORES, CHECKED_ON } from "./forge-data.js";
import { dealScore, pctOff, dollarsSaved, money, money0, verdictLabel, refLabel, bookTotals } from "./forge-score.js";

const T = bookTotals(DEAL_ROWS);
const $ = (id) => document.getElementById(id);

function ring(score) {
  const r = 15.9155; // circumference 100
  const color = score >= 80 ? "#c8f542" : score >= 60 ? "#7ddc4f" : score >= 40 ? "#ffc53d" : "#ff8a5c";
  return `<svg class="ring" viewBox="0 0 42 42" aria-label="Deal score ${score} out of 100">
    <circle cx="21" cy="21" r="${r}" class="ring-bg"></circle>
    <circle cx="21" cy="21" r="${r}" class="ring-fg" stroke="${color}" stroke-dasharray="${score} 100"></circle>
    <text x="21" y="25" class="ring-num">${score}</text></svg>`;
}

function badge(d) {
  const cls = d.verdict === "new-low" ? "v-new" : d.verdict === "strong" ? "v-strong" : "v-routine";
  return `<span class="verdict ${cls}">${verdictLabel(d.verdict)}</span>`;
}

function card(d) {
  return `<article class="card" data-id="${d.id}">
    <div class="card-top"><span class="store">${d.store}</span>${badge(d)}${ring(d.score)}</div>
    <h3>${d.name}</h3>
    <p class="cat">${d.cat}</p>
    <p class="price"><b>${money(d.sale)}</b> <s>${money(d.usual)}</s> <span class="pct">−${pctOff(d).toFixed(0)}%</span></p>
    <p class="save">Save ${money(d.save)} · usual is the ${refLabel(d.ref)}</p>
    <details><summary>Why this is a deal</summary><p>${d.why}</p>
    <p class="src">Checked ${CHECKED_ON} — ${d.src}. <a href="${d.link}" target="_blank" rel="noopener">View at ${d.store} ↗</a></p></details>
    <a class="buy" href="${d.link}" target="_blank" rel="noopener">Shop at ${d.store} ↗</a>
  </article>`;
}

function renderHero() {
  $("hero").innerHTML = T.top3.map((d, i) => `
    <article class="hero-card rank${i + 1}">
      <p class="hero-rank">#${i + 1} BEST DEAL</p>
      <div class="hero-score">${ring(d.score)}<span class="hero-score-label">deal score</span></div>
      <h2>${d.name}</h2>
      <p class="hero-store">${d.store} · ${d.cat}</p>
      <p class="hero-price"><b>${money(d.sale)}</b> <s>${money(d.usual)}</s> <span class="pct">−${pctOff(d).toFixed(0)}%</span></p>
      <p class="hero-save">You save ${money(d.save)} — ${d.why}</p>
      <p class="hero-verdict">${badge(d)}</p>
      <a class="buy big" href="${d.link}" target="_blank" rel="noopener">Shop at ${d.store} ↗</a>
    </article>`).join("");
}

function renderStats() {
  $("stats").innerHTML = `
    <div class="stat"><b>${DEAL_ROWS.length}</b><span>checked deals</span></div>
    <div class="stat"><b>${T.stores}</b><span>stores</span></div>
    <div class="stat"><b>${T.newLows.length}</b><span>new lowest prices</span></div>
    <div class="stat"><b>${money0(T.totalSave)}</b><span>total savings</span></div>
    <div class="stat"><b>${money0(T.best.save)}</b><span>biggest single saving</span></div>
    <div class="stat"><b>${CHECKED_ON}</b><span>all prices checked</span></div>`;
}

function renderLows() {
  const lows = [...T.newLows].sort((a, b) => b.save - a.save).slice(0, 14);
  $("lows-strip").innerHTML = `<h2>⚡ ${T.newLows.length} new lowest prices — the deepest cuts first</h2>
    <div class="low-row">` + lows.map((d) => `
      <button class="low-chip" data-id="${d.id}">
        <b>${money(d.sale)}</b> ${d.name}
        <span>was ${money(d.usual)} · save ${money0(d.save)} · ${d.store}</span>
      </button>`).join("") + `</div>
    <p class="low-note">Every chip is a deal whose price has never been lower. Tap one to jump to its card.</p>`;
  document.querySelectorAll(".low-chip").forEach((chip) => chip.addEventListener("click", () => {
    document.querySelector(`.card[data-id="${chip.dataset.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }));
}

function renderBestByCategory() {
  $("best-cat").innerHTML = `<h2>Best deal in every category</h2>
    <div class="cat-grid">` + CATEGORIES.filter((c) => T.byCategory[c]).map((c) => {
    const d = T.byCategory[c];
    return `<button class="cat-best" data-id="${d.id}">
      <span class="cat-name">${c}</span><b>${d.name}</b>
      <span class="cat-price">${money(d.sale)} <s>${money(d.usual)}</s> · score ${d.score} · ${d.store}</span>
    </button>`;
  }).join("") + `</div>`;
  document.querySelectorAll(".cat-best").forEach((b) => b.addEventListener("click", () => {
    document.querySelector(`.card[data-id="${b.dataset.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }));
}

function renderCompare() {
  $("compare").innerHTML = `<h2>Same product, every store's price</h2>
    <p class="compare-intro">Eleven products are sold at two or more stores in this book. The cheapest price in each group is highlighted — the rest show what you would overpay.</p>` +
    Object.entries(COMPARE_GROUPS).map(([key, title]) => {
      const rows = DEAL_ROWS.filter((d) => d.cmp === key)
        .map((d) => ({ ...d, score: dealScore(d), save: dollarsSaved(d) }))
        .sort((a, b) => a.sale - b.sale);
      const cheapest = rows[0].sale;
      return `<section class="cmp-group"><h3>${title}</h3><table>
        <thead><tr><th>Store</th><th>Price</th><th>Usual</th><th>You save</th><th>Score</th><th></th></tr></thead>
        <tbody>${rows.map((d) => `<tr class="${d.sale === cheapest ? "cheapest" : ""}">
          <td>${d.store}</td><td><b>${money(d.sale)}</b></td><td>${money(d.usual)}</td>
          <td>${money(d.save)}</td><td>${d.score}</td>
          <td>${d.sale === cheapest ? "★ cheapest" : `<a href="${d.link}" target="_blank" rel="noopener">View ↗</a>`}</td>
        </tr>`).join("")}</tbody></table></section>`;
    }).join("");
}

function currentFilters() {
  return {
    q: $("q").value.trim().toLowerCase(),
    dept: $("dept").value,
    store: $("store").value,
    minpct: Number($("minpct").value),
    verdict: $("verdict").value,
    sort: $("sort").value,
  };
}

function applyFilters() {
  const f = currentFilters();
  let list = T.scored.filter((d) =>
    (f.q === "" || (d.name + " " + d.store + " " + d.cat).toLowerCase().includes(f.q)) &&
    (f.dept === "All" || d.cat === f.dept) &&
    (f.store === "All" || d.store === f.store) &&
    (d.pct >= f.minpct) &&
    (f.verdict === "all" || d.verdict === f.verdict));
  const sorts = {
    score: (a, b) => b.score - a.score,
    save: (a, b) => b.save - a.save,
    pct: (a, b) => b.pct - a.pct,
    low: (a, b) => a.sale - b.sale,
    high: (a, b) => b.sale - a.sale,
  };
  list.sort(sorts[f.sort]);
  $("grid").innerHTML = list.length ? list.map(card).join("") :
    `<p class="empty">No deals match those filters. Loosen the search or the minimum discount.</p>`;
  $("count").textContent = `${list.length} of ${DEAL_ROWS.length} deals shown`;
  $("minpct-out").textContent = f.minpct === 0 ? "any" : f.minpct + "%+";
}

function fillSelects() {
  $("dept").innerHTML = "<option>All</option>" + CATEGORIES.map((c) => `<option>${c}</option>`).join("");
  $("store").innerHTML = "<option>All</option>" + STORES.map((s) => `<option>${s}</option>`).join("");
}

renderHero();
renderStats();
renderLows();
renderBestByCategory();
renderCompare();
fillSelects();
["q", "dept", "store", "minpct", "verdict", "sort"].forEach((id) =>
  $(id).addEventListener("input", applyFilters));
applyFilters();
