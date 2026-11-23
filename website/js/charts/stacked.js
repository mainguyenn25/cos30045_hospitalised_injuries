// Shared 100% stacked horizontal bars: one bar per row (a state, or First Nations vs Non-Indigenous).
// rows: [{ label, values: { category: count } }]; cats: [[category, cssColourVar, labelTextColour?, displayName?]]
import { d3, css, fmt, frame, showTip, hideTip, row, pct } from '../common.js';

export function stacked(el, rows, cats, { labelW = 64, barH = 26, gap = 12 } = {}) {
  const m = { top: 4, right: 8, bottom: 4, left: labelW };
  const { g, w } = frame(el, rows.length * (barH + gap) - gap + m.top + m.bottom, m);
  const ink = css('--ink');
  // colour is a CSS variable (--ru-1) or a literal (#bcd6f5)
  const color = Object.fromEntries(cats.map(([k, v, t, name]) =>
    [k, { fill: v.startsWith('--') ? css(v) : v, text: t || ink, name: name || k }]));
  el.insertAdjacentHTML('afterbegin', `<div class="key-list" aria-hidden="true">${
    cats.map(([k]) => `<span><i style="background:${color[k].fill}"></i>${color[k].name}</span>`).join('')}</div>`);

  const x = d3.scaleLinear().domain([0, 100]).range([0, w]);
  rows.forEach((r, i) => {
    const y = i * (barH + gap);
    const total = d3.sum(cats, ([k]) => r.values[k] || 0);
    g.append('text').attr('class', 'label').attr('x', -10).attr('y', y + barH / 2 + 5).attr('text-anchor', 'end').text(r.label);
    let x0 = 0;
    for (const [k] of cats) {
      const n = r.values[k] || 0, share = (100 * n) / total, x1 = x0 + share;
      const seg = g.append('g');
      seg.append('rect').attr('x', x(x0)).attr('y', y).attr('width', Math.max(0, x(x1) - x(x0) - 2)).attr('height', barH)
        .attr('rx', 3).attr('fill', color[k].fill);
      if (x(x1) - x(x0) > 40) {
        seg.append('text').attr('x', x(x0) + 6).attr('y', y + barH / 2 + 5).attr('font-size', 13)
          .attr('fill', color[k].text).text(`${Math.round(share)}%`);
      }
      seg.append('rect').attr('x', x(x0)).attr('y', y - gap / 2).attr('width', x(x1) - x(x0)).attr('height', barH + gap)
        .attr('fill', 'transparent')
        .on('pointermove', e => showTip(e, `<strong>${r.label}: ${color[k].name}</strong>` +
          row('Share of hospitalisations', pct(share), color[k].fill) + row('Hospitalisations', fmt(n))))
        .on('pointerleave', hideTip);
      x0 = x1;
    }
  });
}

// Sum a long-format CSV into { rowKey: { category: total } }. Blank cells (suppressed "n.p." counts) add nothing.
export function tally(data, rowKey, catKey, valueKey, mapCat = c => c) {
  const out = {};
  for (const d of data) {
    const r = d[rowKey], c = mapCat(d[catKey]);
    out[r] ??= {};
    out[r][c] = (out[r][c] || 0) + (d[valueKey] || 0);
  }
  return out;
}

// Rows sorted by one category's share, largest first.
export const byShare = (totals, cat, cats) => Object.entries(totals)
  .map(([label, values]) => ({ label, values, s: (values[cat] || 0) / d3.sum(cats, ([k]) => values[k] || 0) }))
  .sort((a, b) => b.s - a.s);
