// DealForge scoring — every number on the page is derived here from the raw
// prices in forge-data.js, never typed in by hand.
//
// score (0-100) = discount depth + dollars saved + verdict bonus + reference
// trust bonus:
//   depth  = % off, worth up to 60 points (a 100% cut would be 60)
//   saving = $ saved, $50 buys one point, capped at 40
//   verdict: NEW LOW +12, STRONG PRICE +6, ROUTINE SALE +0
//   reference: the store's own was-price +4, the maker's list price +2,
//   a "comp. value" +0 — a comp. value may never have been a real price,
//   so it earns no trust bonus.
// A deal can only reach the 90s with a deep cut AND big dollars AND a
// new-low verdict on a was-price reference. The three hero deals are the
// three highest scores in the book.

export function pctOff(deal) {
  return ((deal.usual - deal.sale) / deal.usual) * 100;
}

export function dollarsSaved(deal) {
  return deal.usual - deal.sale;
}

export function dealScore(deal) {
  const depth = pctOff(deal) * 0.6;
  const saving = Math.min(40, dollarsSaved(deal) / 50);
  const verdictBonus = deal.verdict === "new-low" ? 12 : deal.verdict === "strong" ? 6 : 0;
  const refBonus = deal.ref === "was" ? 4 : deal.ref === "list" ? 2 : 0;
  return Math.min(100, Math.max(0, Math.round(depth + saving + verdictBonus + refBonus)));
}

export function verdictLabel(verdict) {
  return verdict === "new-low" ? "NEW LOW" : verdict === "strong" ? "STRONG PRICE" : "ROUTINE SALE";
}

export function refLabel(ref) {
  return ref === "was" ? "was-price" : ref === "list" ? "list price" : "comp. value";
}

export function money(n) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function money0(n) {
  return "$" + Math.round(n).toLocaleString("en-US");
}

// Totals for the stats bar, computed from the book so the page can never
// disagree with its own data.
export function bookTotals(rows) {
  const scored = rows.map((d) => ({ ...d, score: dealScore(d), pct: pctOff(d), save: dollarsSaved(d) }));
  const totalSave = scored.reduce((a, d) => a + d.save, 0);
  const newLows = scored.filter((d) => d.verdict === "new-low");
  const stores = new Set(scored.map((d) => d.store)).size;
  const best = [...scored].sort((a, b) => b.save - a.save)[0];
  const top3 = [...scored].sort((a, b) => b.score - a.score).slice(0, 3);
  const byCategory = {};
  for (const d of scored) {
    if (!byCategory[d.cat] || d.score > byCategory[d.cat].score) byCategory[d.cat] = d;
  }
  return { scored, totalSave, newLows, stores, best, top3, byCategory };
}
