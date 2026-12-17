// 20 cover kinds. Every prop is a real vision blocker with its own label, shape and palette.
export const COVER_KINDS = [
  { id: 'sarcophagus', label: 'SARCOPHAGUS', fill: '#8b7d64', trim: '#c9b98f', dark: '#5c523f', shape: 'bevel', minW: 86, minH: 48 },
  { id: 'vitrine', label: 'VITRINE', fill: '#6d7e86', trim: '#b9d3d8', dark: '#3d4a52', shape: 'glass', minW: 72, minH: 54 },
  { id: 'column', label: 'COLUMN DRUM', fill: '#9a8d78', trim: '#d8cbb2', dark: '#655c4c', shape: 'round', minW: 52, minH: 56 },
  { id: 'desk', label: 'CURATOR DESK', fill: '#7d5d43', trim: '#c79a6e', dark: '#4d3828', shape: 'bevel', minW: 68, minH: 44 },
  { id: 'glasscase', label: 'GLASS CASE', fill: '#5f7d7e', trim: '#b7e0da', dark: '#354a4c', shape: 'glass', minW: 68, minH: 46 },
  { id: 'rope', label: 'VELVET ROPE', fill: '#7c3f4c', trim: '#d9a25f', dark: '#4a222c', shape: 'rope', minW: 58, minH: 36 },
  { id: 'tapestry', label: 'TAPESTRY', fill: '#6d4b63', trim: '#d0a66a', dark: '#3f2a3a', shape: 'bevel', minW: 56, minH: 40 },
  { id: 'plinth', label: 'PLINTH', fill: '#8f8674', trim: '#d4c8ad', dark: '#5d5749', shape: 'bevel', minW: 50, minH: 44 },
  { id: 'bookcase', label: 'BOOKCASE', fill: '#5f4a3a', trim: '#b58b5f', dark: '#382b21', shape: 'bevel', minW: 64, minH: 46 },
  { id: 'armour', label: 'ARMOUR STAND', fill: '#66707a', trim: '#c2cbd2', dark: '#3a424a', shape: 'round', minW: 48, minH: 52 },
  { id: 'fossil', label: 'FOSSIL SLAB', fill: '#8a806c', trim: '#cfc4a7', dark: '#575042', shape: 'bevel', minW: 72, minH: 44 },
  { id: 'urn', label: 'URN CABINET', fill: '#7a5a4a', trim: '#d2a57a', dark: '#47332a', shape: 'bevel', minW: 54, minH: 46 },
  { id: 'maptable', label: 'MAP TABLE', fill: '#6f6044', trim: '#c8b37a', dark: '#443a29', shape: 'bevel', minW: 70, minH: 44 },
  { id: 'bench', label: 'MARBLE BENCH', fill: '#8e8b82', trim: '#d8d4c6', dark: '#5b5952', shape: 'bevel', minW: 68, minH: 38 },
  { id: 'press', label: 'DISPLAY PRESS', fill: '#5c6870', trim: '#b7c3c8', dark: '#343c42', shape: 'glass', minW: 62, minH: 44 },
  { id: 'belljar', label: 'BELL JAR', fill: '#5e7e82', trim: '#c5e4e2', dark: '#34494c', shape: 'round', minW: 46, minH: 46 },
  { id: 'chest', label: 'LINEN CHEST', fill: '#7a5f45', trim: '#c59c6d', dark: '#473727', shape: 'bevel', minW: 60, minH: 40 },
  { id: 'mosaic', label: 'MOSAIC SCREEN', fill: '#5b6d62', trim: '#c7b37c', dark: '#344039', shape: 'bevel', minW: 58, minH: 42 },
  { id: 'candelabra', label: 'CANDELABRA CASE', fill: '#73604a', trim: '#e0bd72', dark: '#44382a', shape: 'glass', minW: 48, minH: 48 },
  { id: 'coffer', label: 'STONE COFFER', fill: '#7f7564', trim: '#c9bea2', dark: '#4e483c', shape: 'bevel', minW: 58, minH: 40 },
];

export const COVER_BY_ID = Object.fromEntries(COVER_KINDS.map((k) => [k.id, k]));
