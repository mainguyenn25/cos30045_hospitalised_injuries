// dashboard.js: the dashboard's state and data logic. Loads the CSVs, applies the filters, works out KPIs and each panel's numbers, keeps filters in the URL.
// GenAI: written with Claude (Anthropic, Claude Code, model Claude Opus 5.5), directed, reviewed and tested by the team. Every number shown comes from the BITRE workbooks via the CSVs in data/ (data/README.md says how each is made); the AI did not invent data.
// Prompt summary: "rebuild the site as one cyclist dashboard for policymakers: year, age, sex and area filters, 4 KPIs and 4 linked panels";
// "keep filters in the URL so the Actions page can link to a view"; "add a Table toggle to each panel"; "stop death rates at 2019 and hide rates under 200 cases";
// "treat URL values as untrusted and fall back to defaults".
// Accessibility: every chart has a Table view (Table button, aria-pressed); KPIs are an aria-live region; filters are native labelled selects,
// so everything a chart click does can also be done from the keyboard.
// Cyclist dashboard: one filter state drives the KPIs and four linked panels. Filters live in the URL (?from=&to=&age=&sex=&area=)
// so the Actions page can link to a ready-made view.
import { d3, fmt, pct, AGES } from './common.js';
import { drawTrend, drawHit, drawWho, drawWhere } from './charts/cyclist.js';

const YEARS = d3.range(2011, 2022);
const LAST_DEATH_YEAR = 2019; // recorded deaths for 2020-21 look incomplete, so death rates stop here
const AREAS = ['Major Cities', 'Regional', 'Remote'];
const HITS = ['Car or van', 'Truck, bus or train', 'Fixed object', 'Nothing (solo)', 'Other'];
const DEFAULT = { from: 2011, to: 2021, age: 'All', sex: 'All', area: 'All' };

const params = new URLSearchParams(location.search);
const f = { ...DEFAULT };
for (const k of Object.keys(f)) if (params.has(k)) f[k] = typeof f[k] === 'number' ? +params.get(k) : params.get(k);
// Untrusted URL input: fall back to defaults for anything that isn't a known value
if (!YEARS.includes(f.from)) f.from = DEFAULT.from;
if (!YEARS.includes(f.to) || f.to < f.from) f.to = DEFAULT.to;
if (![...AGES, 'All'].includes(f.age)) f.age = 'All';
if (!['All', 'Male', 'Female'].includes(f.sex)) f.sex = 'All';
if (![...AREAS, 'All'].includes(f.area)) f.area = 'All';

const $ = s => document.querySelector(s);
const form = $('#filters');

// Fill the selects
const opt = (v, label = v) => `<option value="${v}">${label}</option>`;
form.from.innerHTML = YEARS.map(y => opt(y)).join('');
form.to.innerHTML = YEARS.map(y => opt(y)).join('');
form.age.innerHTML = opt('All', 'All ages') + AGES.map(a => opt(a)).join('');
form.area.innerHTML = opt('All', 'All areas') + AREAS.map(a => opt(a)).join('');

const sum = (rows, k) => d3.sum(rows, d => d[k]);
const rate = rows => {
  const r = rows.filter(d => d.year <= LAST_DEATH_YEAR);
  const cases = sum(r, 'cases');
  return cases >= 200 ? (100 * sum(r, 'died')) / cases : null; // shortcut: below 200 cases a rate swings on one death
};
const change = (a, b) => (a ? `${b >= a ? '+' : '−'}${Math.abs(Math.round((100 * (b - a)) / a))}%` : '–');

Promise.all([
  d3.csv('data/cyclist_detail.csv', d => ({
    year: +d['Calendar year'], cyclist: d['Road user'] === 'Pedal cyclist', age: d['Age group'], sex: d.Sex,
    area: d['ABS remoteness area'], hit: d['What they hit'],
    cases: +d['Count of cases'], died: +d.Died_cases, hosp: +d.Hospitalisations, days: +d['Bed days'],
  })),
  d3.csv('data/state_road_user.csv', d => ({
    year: +d['calendar year'], user: d['road user'], state: d.state, n: +d.hospitalisation || 0, // blank = suppressed, adds nothing
  })),
]).then(([rows, stateRows]) => {
  // State panel never changes, so compute it once
  const recent = stateRows.filter(d => d.year >= 2018);
  const states = d3.groups(recent, d => d.state).map(([name, rs]) => {
    const n = sum(rs.filter(d => d.user === 'Cyclist'), 'n');
    return { name, n, share: (100 * n) / sum(rs, 'n') };
  }).sort((a, b) => b.share - a.share);
  const nat = (100 * sum(recent.filter(d => d.user === 'Cyclist'), 'n')) / sum(recent, 'n');

  const keep = (d, skip = []) =>
    d.year >= f.from && d.year <= f.to &&
    (skip.includes('age') || f.age === 'All' || d.age === f.age) &&
    (skip.includes('sex') || f.sex === 'All' || d.sex === f.sex) &&
    (skip.includes('area') || f.area === 'All' || d.area === f.area);

  const panels = {
    trend: el => {
      const yrs = YEARS.filter(y => y >= f.from && y <= f.to);
      const by = cyclist => yrs.map(y => sum(rows.filter(d => d.cyclist === cyclist && d.year === y && keep(d)), 'hosp'));
      const cy = by(true), ot = by(false);
      $('#trend-note').textContent = yrs.length > 1
        ? `${yrs[0]} → ${yrs.at(-1)}: cyclists ${fmt(cy[0])} → ${fmt(cy.at(-1))} (${change(cy[0], cy.at(-1))}); all others ${fmt(ot[0])} → ${fmt(ot.at(-1))} (${change(ot[0], ot.at(-1))}).`
        : '';
      return drawTrend(el, { years: yrs, cy, ot });
    },
    hit: el => {
      const bar = (label, cyclist, k, base) => {
        const rs = rows.filter(d => d.cyclist === cyclist && keep(d));
        return { label, base, n: sum(rs, k), v: Object.fromEntries(HITS.map(h => [h, sum(rs.filter(d => d.hit === h), k)])) };
      };
      const bars = [bar('Cyclists · injured', true, 'cases'), bar('Cyclists · died', true, 'died'),
        bar('All others · injured', false, 'cases', true), bar('All others · died', false, 'died', true)];
      const deaths = bars[1].n;
      $('#hit-note').textContent = `Based on ${fmt(deaths)} cyclist death${deaths === 1 ? '' : 's'} in hospital${deaths < 30 ? ': too few for reliable shares' : ''}. In-hospital deaths only.`;
      return drawHit(el, bars);
    },
    who: el => {
      const base = rows.filter(d => keep(d, ['age']));
      const ages = AGES.map(age => {
        const cy = base.filter(d => d.cyclist && d.age === age);
        return { age, male: sum(cy.filter(d => d.sex === 'Male'), 'cases'), female: sum(cy.filter(d => d.sex === 'Female'), 'cases'),
          died: sum(cy.filter(d => d.year <= LAST_DEATH_YEAR), 'died'), rate: rate(cy), otRate: rate(base.filter(d => !d.cyclist && d.age === age)) };
      });
      return drawWho(el, ages, { age: f.age, sex: f.sex, onPick: v => set({ age: v }) });
    },
    where: el => {
      const base = rows.filter(d => keep(d, ['area']));
      const areas = AREAS.map(name => {
        const all = base.filter(d => d.area === name), n = sum(all.filter(d => d.cyclist), 'cases');
        return { name, n, share: all.length ? (100 * n) / sum(all, 'cases') : 0 };
      });
      return drawWhere(el, { areas, states, nat }, { area: f.area, onPick: v => set({ area: v }) });
    },
  };

  const showTable = {};
  function render(key) {
    const el = document.querySelector(`[data-panel="${key}"]`);
    const spec = panels[key](el);
    if (showTable[key]) {
      el.innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr>${spec.head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${
        spec.rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
  }

  function kpis() {
    const cy = rows.filter(d => d.cyclist && keep(d)), ot = rows.filter(d => !d.cyclist && keep(d));
    const yr = (rs, y) => sum(rs.filter(d => d.year === y), 'hosp');
    const set = (id, v, sub) => { $(`#kpi-${id}`).textContent = v; $(`#kpi-${id}-sub`).textContent = sub; };
    set('hosp', fmt(sum(cy, 'hosp')), `cyclists hospitalised, ${f.from}–${f.to}`);
    set('change', f.to > f.from ? change(yr(cy, f.from), yr(cy, f.to)) : '–', `${f.from}→${f.to} · all others ${f.to > f.from ? change(yr(ot, f.from), yr(ot, f.to)) : '–'}`);
    const rc = rate(cy), ro = rate(ot);
    set('died', rc == null ? '–' : pct(rc, 2), f.from > LAST_DEATH_YEAR ? 'deaths only to 2019' : `died in hospital · all others ${ro == null ? '–' : pct(ro, 2)}`);
    const days = rs => (sum(rs, 'cases') ? (sum(rs, 'days') / sum(rs, 'cases')).toFixed(1) : '–');
    set('days', days(cy), `days per stay · all others ${days(ot)}`);
  }

  function renderAll() {
    for (const k of Object.keys(f)) form[k].value = f[k];
    form.querySelector('[type=reset]').disabled = Object.keys(f).every(k => f[k] === DEFAULT[k]);
    const q = new URLSearchParams(Object.entries(f).filter(([k, v]) => v !== DEFAULT[k]));
    history.replaceState(null, '', q.size ? `?${q}` : location.pathname);
    kpis();
    Object.keys(panels).forEach(render);
  }

  function set(patch) {
    Object.assign(f, patch);
    if (f.to < f.from) [f.from, f.to] = [f.to, f.from];
    renderAll();
  }

  form.addEventListener('change', e => set({ [e.target.name]: e.target.type === 'select-one' && /from|to/.test(e.target.name) ? +e.target.value : e.target.value }));
  form.addEventListener('reset', e => { e.preventDefault(); set({ ...DEFAULT }); });
  for (const btn of document.querySelectorAll('[data-table-toggle]')) {
    btn.addEventListener('click', () => {
      const key = btn.dataset.tableToggle;
      showTable[key] = !showTable[key];
      btn.setAttribute('aria-pressed', showTable[key]);
      btn.textContent = showTable[key] ? 'Chart' : 'Table';
      render(key);
    });
  }
  // Redraw a panel when its width changes (not on every pixel)
  for (const el of document.querySelectorAll('[data-panel]')) {
    let last = el.clientWidth;
    new ResizeObserver(() => { if (Math.abs(el.clientWidth - last) > 4) { last = el.clientWidth; render(el.dataset.panel); } }).observe(el);
  }
  renderAll();
}).catch(err => {
  console.error(err);
  for (const el of document.querySelectorAll('[data-panel]')) {
    el.innerHTML = '<p class="error">Data failed to load. Serve the site over http and check data/cyclist_detail.csv exists.</p>';
  }
});
