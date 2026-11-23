// State and territory comparisons, 2018-2021 only: NSW (2017) and Victoria (2012) changed how they count,
// so earlier years are not comparable. Shares, not counts, because the states differ hugely in population.
import { stacked, tally, byShare } from './stacked.js';

const FROM = 2018;
const recent = data => data.filter(d => d['calendar year'] >= FROM);

const ROAD = [
  ['Cyclist', '--ru-1', '#fff'],
  ['Pedestrian', '--ru-3'],
  ['Motorcyclist', '--ru-2'],
  ['Car', '--context'],
  ['Other (incl. suppressed)', '--grid', null, 'Other'],
];
export function drawRoadUser(el, data) {
  const t = tally(recent(data), 'state', 'road user', 'hospitalisation');
  stacked(el, byShare(t, 'Cyclist', ROAD), ROAD);
}

const AGE = [
  ['75+', '--death', '#fff'],
  ['65-74', '--female', '#fff', '65–74'],
  ['Under 65', '--context'],
];
export function drawAge(el, data) {
  const t = tally(recent(data), 'state', 'age group', 'hospitalisation', a => (a === '65-74' || a === '75+' ? a : 'Under 65'));
  for (const v of Object.values(t)) v['65+'] = (v['75+'] || 0) + (v['65-74'] || 0); // sort key only
  stacked(el, byShare(t, '65+', AGE), AGE);
}

const HIT = [
  ['Car/van', '--death', '#fff', 'Car or van'],
  ['Fixed object', '--ru-2'],
  ['No other vehicle', '--ru-5', '#fff'],
  ['Other', '--context'],
];
export function drawHit(el, data) {
  const t = tally(recent(data), 'state', 'counterparty', 'hospitalisation');
  stacked(el, byShare(t, 'Car/van', HIT), HIT);
}
