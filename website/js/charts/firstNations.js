// First Nations peoples vs Non-Indigenous Australians, 2011-2021 pooled, as shares (fn_*.csv).
// Shares, not counts: the two groups differ about twentyfold in size.
import { stacked, tally } from './stacked.js';

const STATUS = [['First Nations people', 'First Nations'], ['Non-Indigenous', 'Non-Indigenous']];
const rowsOf = totals => STATUS.map(([k, label]) => ({ label, values: totals[k] || {} }));
const draw = (el, data, catKey, cats, mapCat) =>
  stacked(el, rowsOf(tally(data, 'First Nations status', catKey, 'Hospitalisations', mapCat)), cats, { labelW: 112, barH: 32 });

const AREA = [
  ['Remote', '--ru-5', '#fff'],
  ['Regional', '--ru-2'],
  ['Major Cities', '--context'],
];
export const drawRemoteness = (el, data) => draw(el, data, 'ABS remoteness area', AREA);

const ROAD = [
  ['Pedestrian', '--ru-3'],
  ['Pedal cyclist', '--ru-1', '#fff'],
  ['Motorcyclist', '--ru-2'],
  ['Car', '--context', null, 'Car occupant'],
  ['Other', '--grid'],
];
const roadGroup = r => (r === 'Car driver, passenger or unknown position' ? 'Car'
  : ['Pedestrian', 'Pedal cyclist', 'Motorcyclist'].includes(r) ? r : 'Other');
export const drawRoadUser = (el, data) => draw(el, data, 'Road user', ROAD, roadGroup);

const HIT = [
  ['Non-collision transport accident', '--ru-5', '#fff', 'No other vehicle'],
  ['Fixed or stationary object', '--ru-2', null, 'Fixed object'],
  ['Car, pick-up truck or van', '--death', '#fff', 'Car or van'],
  ['Other', '--context'],
];
export const drawHit = (el, data) => draw(el, data, 'Counterparty', HIT);

// Under-26s in light-to-dark blue (the story), older bands in light-to-dark grey (context).
const AGE = [
  ['0-7', '#bcd6f5'],
  ['8-16', '#6fa6e6', null, '8–16'],
  ['17-25', '--male', '#fff', '17–25'],
  ['26-39', '#d3d6d9', null, '26–39'],
  ['40-64', '--context', null, '40–64'],
  ['65+', '#6f767c', '#fff'],
];
export const drawAge = (el, data) => draw(el, data, 'Age group', AGE);
