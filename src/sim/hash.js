// Prüfsumme über den Zustand (FNV-1a über JSON).
// Gleiche Startwerte und gleiche Befehle müssen die gleiche Prüfsumme ergeben.

export function hashState(state) {
  const str = JSON.stringify(state);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
