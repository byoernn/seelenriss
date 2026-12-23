// Farbrampen pro Material: dunkle Töne ins Blaue, helle ins Gelbe.
import { rgb } from './noise.js';

const ramp = (a) => a.map(rgb);
export const GRAS = ramp(['#24503a', '#2f6a3c', '#3f8240', '#5a9c46', '#7db852', '#a3cf63']);
export const ERDE = ramp(['#6e5238', '#8f6c48', '#ac8a5c', '#c6a672', '#dcc08c']);
export const STEIN = ramp(['#5b5560', '#7a7280', '#958c97', '#b3aab0', '#cfc6c4']);
export const WASSER = ramp(['#1f3f78', '#2a559a', '#3a73bb', '#5596d2', '#8cc4e6', '#d8f0f4']);
// Graufenn (Moor): Gras grau-oliv, Wasser torfig dunkel mit grünem Schimmer.
export const MOORGRAS = ramp(['#26362e', '#30443a', '#3c5240', '#506648', '#6a7c52', '#8c9866']);
export const MOORWASSER = ramp(['#1e2e2a', '#283c34', '#344c40', '#44604e', '#6e8a70', '#bccab0']);
export const HOLZ = ramp(['#3a2414', '#5a3b26', '#7a5236', '#9a6c46', '#b8885a']);
export const WAND = ramp(['#4a3a3a', '#6a5450', '#8a7064', '#b49a84', '#d8c2a6']);

export const DACH = {
  rot: ['#5e1f1c', '#8e3329', '#b5473a', '#d46a50'],
  blau: ['#1f2f5a', '#2c4678', '#3a5a9a', '#5a7ec0'],
  braun: ['#4a3a1e', '#7a5a28', '#9a7a38', '#c09a50'],
  gruen: ['#1f3a2e', '#2c5a40', '#3a7a52', '#5a9c6a'],
  reet: ['#4a3c22', '#6e5a32', '#8e7842', '#b09a5c'],
};
