// Who section: % died in hospital by road user x age group, 2011–2019 (road_user_age.csv), heat grid
import { d3, css, fmt, frame, showTip, hideTip, row, pct, AGES } from '../common.js';

const USERS = ['Pedestrian', 'Car driver', 'Motorcyclist', 'Pedal cyclist'];
const MIN_CASES = 500; // below this a death rate swings on one or two deaths, so the cell is left blank

export function draw(el, data) {
  const narrow = el.clientWidth < 560;
  const m = { top: 36, right: 12, bottom: 12, left: narrow ? 88 : 112 };
  const cellH = narrow ? 44 : 52;
  const { g, w } = frame(el, m.top + m.bottom + cellH * USERS.length, m);
  const x = d3.scaleBand().domain(AGES).range([0, w]).padding(0.06);
  const y = d3.scaleBand().domain(USERS).range([0, cellH * USERS.length]).padding(0.06);
  const cells = data.filter(d => USERS.includes(d['Road user']) && AGES.includes(d['Age group'])).map(d => ({
    user: d['Road user'], age: d['Age group'], cases: d['Count of cases'], deaths: d['Died_cases'], fatal: d['Died %'],
  }));
  const color = d3.scaleSequential([0, 6], d3.interpolateRgb(css('--surface'), css('--death')));
  const dark = v => v >= 4.5; // white text only where the red is dark enough to keep contrast

  g.selectAll('.col').data(AGES).join('text').attr('class', 'label-2')
    .attr('x', d => x(d) + x.bandwidth() / 2).attr('y', -14).attr('text-anchor', 'middle')
    .style('font-size', narrow ? '10px' : null).text(d => d);
  g.selectAll('.rowlab').data(USERS).join('text').attr('class', d => (d === 'Pedestrian' ? 'label-strong' : 'label'))
    .attr('x', -10).attr('y', d => y(d) + y.bandwidth() / 2 + 5).attr('text-anchor', 'end')
    .text(d => (narrow ? d.replace('Pedal cyclist', 'Cyclist').replace('Motorcyclist', 'Motorbike') : d));

  const c = g.selectAll('.cell').data(cells).join('g').attr('transform', d => `translate(${x(d.age)},${y(d.user)})`);
  c.append('rect').attr('width', x.bandwidth()).attr('height', y.bandwidth()).attr('rx', 4)
    .attr('fill', d => (d.cases < MIN_CASES ? 'transparent' : color(d.fatal)))
    .attr('stroke', d => (d.cases < MIN_CASES ? css('--grid') : 'none'));
  c.append('text').attr('x', x.bandwidth() / 2).attr('y', y.bandwidth() / 2 + 5).attr('text-anchor', 'middle')
    .attr('class', d => (d.user === 'Pedestrian' && d.age === '75+' ? 'label-strong' : 'label'))
    .style('fill', d => (d.cases >= MIN_CASES && dark(d.fatal) ? '#fff' : null))
    .text(d => (d.cases < MIN_CASES ? '–' : pct(d.fatal, narrow ? 1 : 2)));
  c.append('rect').attr('width', x.bandwidth()).attr('height', y.bandwidth()).attr('fill', 'transparent')
    .on('pointermove', (e, d) => showTip(e, `<strong>${d.user}, age ${d.age}</strong>` +
      row('Hospital cases', fmt(d.cases)) +
      (d.cases < MIN_CASES ? row('Died in hospital', 'too few cases to compare')
        : row('Died in hospital', `${fmt(d.deaths)} (${pct(d.fatal, 2)})`))))
    .on('pointerleave', hideTip);
}
