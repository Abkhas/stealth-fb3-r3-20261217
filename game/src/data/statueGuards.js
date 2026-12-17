// Sixteen named statue guards. Each has its own stone colour, silhouette and epithet.
export const STATUE_GUARDS = [
  { name: 'Aurel', epithet: 'the Spear', color: '#d9d0ba', trim: '#8a7d63', dark: '#6b614d', silhouette: 'spear' },
  { name: 'Bram', epithet: 'the Halberd', color: '#5f9a8e', trim: '#2f5d57', dark: '#2a4642', silhouette: 'halberd' },
  { name: 'Ceres', epithet: 'the Urn', color: '#b56a4f', trim: '#6e3a2b', dark: '#5a2f24', silhouette: 'urn' },
  { name: 'Dorian', epithet: 'the Shield', color: '#7b879c', trim: '#3f4859', dark: '#343c4b', silhouette: 'shield' },
  { name: 'Ede', epithet: 'the Lantern', color: '#c9b98f', trim: '#7c6b4a', dark: '#5f5239', silhouette: 'lantern' },
  { name: 'Fenn', epithet: 'the Bell', color: '#6f8f7a', trim: '#385146', dark: '#2f443b', silhouette: 'bell' },
  { name: 'Gilda', epithet: 'the Key', color: '#b08a6a', trim: '#6a4c35', dark: '#523b2a', silhouette: 'key' },
  { name: 'Hesper', epithet: 'the Scroll', color: '#8d8aa6', trim: '#4a4764', dark: '#39374e', silhouette: 'scroll' },
  { name: 'Juno', epithet: 'the Scales', color: '#c2b39a', trim: '#776a53', dark: '#5a503f', silhouette: 'scales' },
  { name: 'Kael', epithet: 'the Hammer', color: '#6d8a9a', trim: '#35505e', dark: '#2b414c', silhouette: 'hammer' },
  { name: 'Lira', epithet: 'the Lyre', color: '#b98f86', trim: '#704b44', dark: '#553832', silhouette: 'lyre' },
  { name: 'Mirel', epithet: 'the Mirror', color: '#9aa7a4', trim: '#53615f', dark: '#3f4b49', silhouette: 'mirror' },
  { name: 'Nox', epithet: 'the Owl', color: '#7f7b8f', trim: '#454158', dark: '#343145', silhouette: 'owl' },
  { name: 'Orin', epithet: 'the Compass', color: '#a99a78', trim: '#665b41', dark: '#4d4531', silhouette: 'compass' },
  { name: 'Petra', epithet: 'the Anvil', color: '#8c7f75', trim: '#51473f', dark: '#3d3630', silhouette: 'anvil' },
  { name: 'Quill', epithet: 'the Pen', color: '#6d8a80', trim: '#365149', dark: '#2c413b', silhouette: 'quill' },
];

export const GUARD_BY_NAME = Object.fromEntries(STATUE_GUARDS.map((g) => [g.name, g]));
