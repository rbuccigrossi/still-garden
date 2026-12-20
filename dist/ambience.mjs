// Stable artwork IDs, not visit order or display titles. Unassigned scenes keep the garden wind.
export const bedFiles = Object.freeze({
  "garden": "garden-wind.mp3",
  "pond": "pond-brook.mp3",
  "rain": "rain-on-leaves.mp3",
  "rainStream": "rain-and-stream.mp3",
  "forest": "spring-forest.mp3",
  "bamboo": "bamboo-in-wind.mp3"
});
export const sceneBeds = Object.freeze({
  // Lakes, weirs, and close river details.
  pond: 'pond', r1c5: 'pond', r1c6: 'pond', r3c9: 'pond', r4c4: 'pond',
  r5c1: 'pond', r5c2: 'pond', r5c8: 'pond', r6c2: 'pond', r6c3: 'pond', r8c1: 'pond',
  // Dry land in a shower, versus water already in the picture.
  rain: 'rain', r1c2: 'rain', r2c2: 'rain', r3c1: 'rain', r3c5: 'rain',
  r3c7: 'rain', r5c7: 'rain', r6c4: 'rainStream',
  // Woodland and sheltered paths.
  r2c1: 'forest', r2c5: 'forest', r5c4: 'forest', r6c1: 'forest', r7c2: 'forest', r8c8: 'forest',
  r9c1: 'bamboo', r9c9: 'bamboo',
});

export function ambienceFor(sceneId) {
  return Object.hasOwn(sceneBeds, sceneId) ? sceneBeds[sceneId] : 'garden';
}
