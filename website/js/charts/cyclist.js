// cyclist.js: draws the four dashboard panels with D3 (growth lines, what-hit-them stacked bars, who-is-hurt bars and dots, where bars).
// GenAI: written with Claude (Anthropic, Claude Code, model Claude Opus 5.5), directed, reviewed and tested by the team. Every number shown comes from the BITRE workbooks via the CSVs in data/ (data/README.md says how each is made); the AI did not invent data.
// Prompt summary: "index the trend to the first selected year = 100"; "100% stacked bars for injured vs died, cyclists vs all others";
// "male/female bars by age next to a death-rate dot plot, click an age to filter"; "cyclist share by remoteness and by state with an Australia line";
// "cyclists always green, everyone else grey".
// Accessibility: values are written on or next to marks and repeated in tooltips and the Table view, so meaning never rests on colour alone.
// Cyclist dashboard panels. Each draw(el, data, ctx) renders into el and returns { head, rows } for the table toggle.
// Cyclists are always green; the "All others" baseline is always grey.
import { d3, css, fmt, frame, hbar, showTip, hideTip, row, pct, AGES } from '../common.js';

const CY = () => css('--ru-4');
const OT = () => css('--context');
const sign = v => `${v >= 0 ? '+' : '−'}${Math.abs(Math.round(v))}%`;

// 1. Trend: cyclists vs all others, indexed to the first selected year = 100
export function drawTrend(el, { years, cy, ot }) {
  const table = { head: ['Year', 'Cyclists', 'All others'], rows: years.map((y, i) => [y, fmt(cy[i]), fmt(ot[i])]) };
  if (years.length < 2 || !cy[0] || !ot[0]) {
    el.innerHTML = '<p class="empty">Pick at least two years with cyclist cases in the first year to compare growth.</p>';
    return table;
  }
  const idx = s => s.map(v => (100 * v) / s[0]);
  const series = [{ name: 'Cyclists', v: idx(cy), raw: cy, color: CY() }, { name: 'All others', v: idx(ot), raw: ot, color: OT() }];
  const m = { top: 14, right: 104, bottom: 26, left: 40 };
  const { g, w, h } = frame(el, 200, m);
  const x = d3.scalePoint().domain(years).range([0, w]);
  const y = d3.scaleLinear().domain(d3.extent([100, ...series.flatMap(s => s.v)])).nice().range([h, 0]);
  g.append('g').attr('class', 'grid').call(d3.axisLeft(y).ticks(4).tickSize(-w)).call(s => s.select('.domain').remove());
  g.append('g').attr('class', 'axis').attr('transform', `translate(0,${h})`)
    .call(d3.axisBottom(x).tickValues(years.filter((_, i) => years.length <= 6 || i % 2 === 0 || i === years.length - 1)).tickSizeOuter(0));
  g.append('line').attr('x1', 0).attr('x2', w).attr('y1', y(100)).attr('y2', y(100)).attr('stroke', css('--muted'));
  const line = d3.line().x((_, i) => x(years[i])).y(d => y(d));
  for (const s of [...series].reverse()) {
    g.append('path').attr('d', line(s.v)).attr('fill', 'none').attr('stroke', s.color).attr('stroke-width', s.name === 'Cyclists' ? 3 : 2);
    const last = s.v.at(-1);
    g.append('circle').attr('cx', w).attr('cy', y(last)).attr('r', 4).attr('fill', s.color);
    g.append('text').attr('class', s.name === 'Cyclists' ? 'label-strong' : 'label-2').attr('x', w + 8).attr('y', y(last) + 5)
      .text(`${s.name} ${sign(last - 100)}`);
  }
  const step = years.length > 1 ? x(years[1]) - x(years[0]) : w;
  g.selectAll('.hit').data(years).join('rect').attr('x', d => x(d) - step / 2).attr('width', step).attr('y', 0).attr('height', h)
    .attr('fill', 'transparent')
    .on('pointermove', (e, yr) => {
      const i = years.indexOf(yr);
      showTip(e, `<strong>${yr}</strong>` + series.map(s => row(s.name, `${fmt(s.raw[i])} (${Math.round(s.v[i])})`, s.color)).join(''));
    })
    .on('pointerleave', hideTip);
  return table;
}

// 2. What they hit: 100% stacked bars, cyclists vs all others, injured vs died
const HIT = [
  ['Car or van', '--death', '#fff'],
  ['Truck, bus or train', '--ru-1', null],
  ['Fixed object', '--ru-2', null],
  ['Nothing (solo)', '--ru-5', '#fff'],
  ['Other', '--context', null],
];
export function drawHit(el, bars) {
  const table = { head: ['Group', 'n', ...HIT.map(([k]) => k)], rows: bars.map(b => [b.label, fmt(b.n), ...HIT.map(([k]) => (b.n ? pct((100 * (b.v[k] || 0)) / b.n, 0) : '–'))]) };
  const ink = css('--ink');
  const color = Object.fromEntries(HIT.map(([k, v, t]) => [k, { fill: css(v), text: t || ink }]));
  const barH = 26, gap = 10, groupGap = 14;
  const m = { top: 4, right: 8, bottom: 4, left: 132 };
  const { g, w } = frame(el, 4 * barH + 2 * gap + groupGap + m.top + m.bottom, m);
  el.insertAdjacentHTML('afterbegin', `<div class="key-list" aria-hidden="true">${HIT.map(([k]) => `<span><i style="background:${color[k].fill}"></i>${k}</span>`).join('')}</div>`);
  const x = d3.scaleLinear().domain([0, 100]).range([0, w]);
  bars.forEach((b, i) => {
    const y0 = i * (barH + gap) + (i >= 2 ? groupGap - gap : 0);
    const bg = g.append('g'); // full colour for the baseline too (fading broke WCAG 1.4.11); its grey label and the gap mark it as context
    bg.append('text').attr('class', b.base ? 'label-2' : 'label-strong').attr('x', -10).attr('y', y0 + barH / 2 + 5).attr('text-anchor', 'end')
      .text(b.label);
    if (!b.n) { bg.append('text').attr('class', 'label-2').attr('x', 0).attr('y', y0 + barH / 2 + 5).text('No cases'); return; }
    let x0 = 0;
    for (const [k] of HIT) {
      const n = b.v[k] || 0, share = (100 * n) / b.n, x1 = x0 + share;
      bg.append('rect').attr('x', x(x0)).attr('y', y0).attr('width', Math.max(0, x(x1) - x(x0) - 2)).attr('height', barH).attr('rx', 3)
        .attr('fill', color[k].fill);
      if (x(x1) - x(x0) > 34) bg.append('text').attr('x', x(x0) + 5).attr('y', y0 + barH / 2 + 5).attr('font-size', 12)
        .attr('fill', color[k].text).text(`${Math.round(share)}%`);
      bg.append('rect').attr('x', x(x0)).attr('y', y0).attr('width', x(x1) - x(x0)).attr('height', barH).attr('fill', 'transparent')
        .on('pointermove', e => showTip(e, `<strong>${b.label}: ${k}</strong>` + row('Share', pct(share), color[k].fill) + row('Cases', `${fmt(n)} of ${fmt(b.n)}`)))
        .on('pointerleave', hideTip);
      x0 = x1;
    }
  });
  return table;
}

// 3. Who: cyclist cases by age (male + female stacked), and death rate per age vs all others
export function drawWho(el, ages, { age, sex, onPick }) {
  const table = { head: ['Age', 'Male', 'Female', 'Cyclists died %', 'All others died %'],
    rows: ages.map(a => [a.age, fmt(a.male), fmt(a.female), a.rate == null ? '–' : pct(a.rate, 2), a.otRate == null ? '–' : pct(a.otRate, 2)]) };
  const narrow = el.clientWidth < 520;
  const m = { top: 24, right: 12, bottom: 22, left: 52 };
  const rowH = 22;
  const { g, w } = frame(el, m.top + m.bottom + rowH * AGES.length, m);
  const split = w * (narrow ? 0.5 : 0.56), gap = 28;
  const y = d3.scaleBand().domain(AGES).range([0, rowH * AGES.length]).padding(0.25);
  const xc = d3.scaleLinear().domain([0, d3.max(ages, a => a.male + a.female) || 1]).nice().range([0, split]);
  const male = css('--male'), female = css('--female');
  const xr = d3.scaleLinear().domain([0, d3.max(ages, a => Math.max(a.rate || 0, a.otRate || 0)) || 1]).nice().range([split + gap, w]);
  const key = g.append('text').attr('class', 'label-2').attr('x', 0).attr('y', -10);
  key.append('tspan').text('Cyclist cases: ');
  key.append('tspan').attr('fill', male).attr('font-weight', 600).text('male');
  key.append('tspan').text(' · ');
  key.append('tspan').attr('fill', female).attr('font-weight', 600).text('female');
  g.append('text').attr('class', 'label-2').attr('x', split + gap).attr('y', -10).text('Died in hospital');
  g.append('g').attr('class', 'axis').attr('transform', `translate(0,${rowH * AGES.length})`)
    .call(d3.axisBottom(xc).ticks(narrow ? 2 : 3).tickFormat(d => (d >= 1000 ? `${d / 1000}K` : d)).tickSizeOuter(0));
  g.append('g').attr('class', 'axis').attr('transform', `translate(0,${rowH * AGES.length})`)
    .call(d3.axisBottom(xr).ticks(3).tickFormat(d => `${d}%`).tickSizeOuter(0));
  const r = g.selectAll('g.age').data(ages).join('g').attr('class', 'age').attr('cursor', 'pointer')
    .attr('opacity', a => (age === 'All' || a.age === age ? 1 : 0.3));
  r.append('text').attr('class', a => (a.age === age ? 'label-strong' : 'label')).attr('x', -10)
    .attr('y', a => y(a.age) + y.bandwidth() / 2 + 5).attr('text-anchor', 'end').text(a => a.age);
  r.append('path').attr('fill', male).attr('opacity', sex === 'Female' ? 0.25 : 1)
    .attr('d', a => hbar(0, xc(a.male), y(a.age), y.bandwidth(), 0));
  r.append('path').attr('fill', female).attr('opacity', sex === 'Male' ? 0.25 : 1)
    .attr('d', a => hbar(xc(a.male), xc(a.male + a.female), y(a.age), y.bandwidth()));
  const cyMid = a => y(a.age) + y.bandwidth() / 2;
  r.filter(a => a.rate != null && a.otRate != null).append('line').attr('stroke', css('--grid')).attr('stroke-width', 2)
    .attr('x1', a => xr(a.rate)).attr('x2', a => xr(a.otRate)).attr('y1', cyMid).attr('y2', cyMid);
  r.filter(a => a.otRate != null).append('circle').attr('r', 5).attr('fill', OT()).attr('cx', a => xr(a.otRate)).attr('cy', cyMid);
  r.filter(a => a.rate != null).append('circle').attr('r', 6).attr('fill', CY()).attr('cx', a => xr(a.rate)).attr('cy', cyMid);
  r.append('rect').attr('x', -m.left).attr('width', w + m.left).attr('y', a => y(a.age)).attr('height', y.bandwidth()).attr('fill', 'transparent')
    .on('click', (_, a) => onPick(a.age === age ? 'All' : a.age))
    .on('pointermove', (e, a) => showTip(e, `<strong>Cyclists aged ${a.age}</strong>` + row('Male', fmt(a.male), male) + row('Female', fmt(a.female), female) +
      row('Died in hospital', a.rate == null ? 'too few cases' : `${pct(a.rate, 2)} (${fmt(a.died)})`, CY()) +
      row('All others died', a.otRate == null ? '–' : pct(a.otRate, 2), OT()) + '<div class="tip-hint">Click to filter by this age</div>'))
    .on('pointerleave', hideTip);
  return table;
}

// 4. Where: cyclist share of patients by remoteness (filtered) and by state (2018–2021, fixed)
export function drawWhere(el, { areas, states, nat }, { area, onPick }) {
  const table = { head: ['Place', 'Cyclist share of patients', 'Cyclist cases'],
    rows: [...areas.map(a => [a.name, pct(a.share), fmt(a.n)]), ...states.map(s => [`${s.name} (2018–21)`, pct(s.share), fmt(s.n)])] };
  const rows = [...areas.map(a => ({ ...a, kind: 'area' })), ...states.map(s => ({ ...s, kind: 'state' }))];
  // Remoteness and states sit side by side when the panel is wide enough, stacked otherwise
  const side = el.clientWidth >= 480, rowH = 21, head = 22, gap = 32;
  const m = { top: head, right: 8, bottom: 4, left: 8 };
  const stackH = areas.length * rowH + head + states.length * rowH;
  const { g, w } = frame(el, m.top + m.bottom + (side ? states.length * rowH : stackH), m);
  const col = {
    area: { x0: 0, labelW: 92, y0: 0 },
    state: { x0: side ? w / 2 + gap / 2 : 0, labelW: 40, y0: side ? 0 : areas.length * rowH + head },
  };
  const colW = side ? (w - gap) / 2 : w;
  const barW = Math.max(40, colW - col.area.labelW - 40); // same scale in both columns so lengths compare
  const x = d3.scaleLinear().domain([0, d3.max(rows, d => d.share) || 1]).nice().range([0, barW]);
  const at = d => { const c = col[d.kind], list = d.kind === 'area' ? areas : states; return [c.x0 + c.labelW, c.y0 + list.findIndex(a => a.name === d.name) * rowH]; };
  g.append('text').attr('class', 'label-2').attr('x', col.area.x0).attr('y', col.area.y0 - 8).text('By remoteness · follows filters');
  g.append('text').attr('class', 'label-2').attr('x', col.state.x0).attr('y', col.state.y0 - 8)
    .text(`By state · 2018–21, fixed${nat != null ? ` · ┆ Australia ${pct(nat, 0)}` : ''}`);
  const bh = rowH - 6;
  if (nat != null) {
    const nx = col.state.x0 + col.state.labelW + x(nat);
    g.append('line').attr('x1', nx).attr('x2', nx).attr('y1', col.state.y0 - 2).attr('y2', col.state.y0 + states.length * rowH)
      .attr('stroke', css('--muted')).attr('stroke-dasharray', '3 3');
  }
  const r = g.selectAll('g.place').data(rows).join('g').attr('class', 'place')
    .attr('transform', d => `translate(${at(d)})`)
    .attr('opacity', d => (d.kind === 'area' && area !== 'All' && d.name !== area ? 0.3 : 1))
    .attr('cursor', d => (d.kind === 'area' ? 'pointer' : null));
  r.append('text').attr('class', d => (d.kind === 'area' && d.name === area ? 'label-strong' : 'label')).attr('x', -8)
    .attr('y', bh / 2 + 5).attr('text-anchor', 'end').text(d => d.name);
  r.append('path').attr('fill', CY()).attr('d', d => hbar(0, x(d.share), 0, bh));
  r.append('text').attr('class', 'label-2').attr('x', d => x(d.share) + 5).attr('y', bh / 2 + 5).text(d => pct(d.share, 0));
  r.append('rect').attr('x', d => -col[d.kind].labelW).attr('width', d => col[d.kind].labelW + barW + 40).attr('y', -3).attr('height', rowH)
    .attr('fill', 'transparent')
    .on('click', (_, d) => d.kind === 'area' && onPick(d.name === area ? 'All' : d.name))
    .on('pointermove', (e, d) => showTip(e, `<strong>${d.name}</strong>` + row('Cyclist share of patients', pct(d.share)) + row('Cyclist cases', fmt(d.n)) +
      (d.kind === 'area' ? '<div class="tip-hint">Click to filter by this area</div>' : '<div class="tip-hint">2018–2021 only; not affected by filters</div>')))
    .on('pointerleave', hideTip);
  return table;
}
