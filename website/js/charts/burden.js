// Policy brief: total days in hospital by road user, with cases and death rate beside each bar (road_user.csv)
import { d3, css, fmt, frame, hbar, showTip, hideTip, row, pct, ROAD_USERS } from '../common.js';

export function draw(el, data) {
  const narrow = el.clientWidth < 560;
  const m = { top: 28, right: narrow ? 56 : 230, bottom: 8, left: narrow ? 110 : 112 };
  const barH = 44;
  const { g, w } = frame(el, m.top + m.bottom + barH * ROAD_USERS.length, m);
  const total = d3.sum(data, d => d['Bed days']);
  const rows = data.filter(d => ROAD_USERS.includes(d['Road user'])).map(d => ({
    name: d['Road user'], days: d['Bed days'], cases: d['Count of cases'], deaths: d['Died_cases'], fatal: d['Died %'],
    share: (100 * d['Bed days']) / total,
  })).sort((a, b) => b.days - a.days);

  const x = d3.scaleLinear().domain([0, d3.max(rows, d => d.days)]).nice().range([0, w]);
  const y = d3.scaleBand().domain(rows.map(d => d.name)).range([0, barH * rows.length]).padding(0.3);
  g.append('text').attr('class', 'label-2').attr('x', 0).attr('y', -12).text('Days in hospital, 2011–2021');
  if (!narrow) g.append('text').attr('class', 'label-2').attr('x', w + 70).attr('y', -12).text('Cases · died in hospital');

  const r = g.selectAll('g.bar').data(rows).join('g').attr('class', 'bar');
  r.append('path').attr('fill', d => (d.name === 'Pedestrian' ? css('--death') : css('--context')))
    .attr('d', d => hbar(0, x(d.days), y(d.name), y.bandwidth()));
  r.append('text').attr('class', d => (d.name === 'Pedestrian' ? 'label-strong' : 'label'))
    .attr('x', -10).attr('y', d => y(d.name) + y.bandwidth() / 2 + 5).attr('text-anchor', 'end')
    .text(d => (narrow ? d.name.replace('Pedal cyclist', 'Cyclist') : d.name));
  r.append('text').attr('class', 'label-strong').attr('x', d => x(d.days) + 6).attr('y', d => y(d.name) + y.bandwidth() / 2 + 5)
    .text(d => `${Math.round(d.share)}%`);
  if (!narrow) r.append('text').attr('class', 'label-2').attr('x', w + 70).attr('y', d => y(d.name) + y.bandwidth() / 2 + 5)
    .text(d => `${fmt(d.cases)} · ${pct(d.fatal, 2)}`);
  r.append('rect').attr('x', -m.left).attr('width', w + m.left + m.right).attr('y', d => y(d.name)).attr('height', y.bandwidth())
    .attr('fill', 'transparent')
    .on('pointermove', (e, d) => showTip(e, `<strong>${d.name}</strong>` +
      row('Days in hospital', `${fmt(d.days)} (${pct(d.share, 0)} of all)`) + row('Hospital cases', fmt(d.cases)) +
      row('Average days per case', (d.days / d.cases).toFixed(1)) + row('Died in hospital', `${fmt(d.deaths)} (${pct(d.fatal, 2)})`)))
    .on('pointerleave', hideTip);
}
