// The whole town in one drawing call. Every card carries its own small print; here the prints are pasted side by side on one big
// sheet and the cards are drawn together from it. The cards stay in the scene as they were: they move, fold, hide and flip by
// themselves, only unseen, and each frame the batch copies where they are. (A thousand separate calls halved the frame rate.)
import * as THREE from 'three';
import { paperMaterial } from 'papercraft/lib/paperkit-3d.js';

const PAD = 6, SIZE = 4096;

/** A copy of a card's geometry with a second set of UVs that point at its print on the sheet; `back` for a card seen mirrored. */
function cut(geo, map, [px, py, w, h], back) {
  const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, out = new THREE.BufferGeometry(), uv = g.attributes.uv, on = new Float32Array(n * 2), flip = (i) => (back && i % 3 ? i - (i % 3) + 3 - (i % 3) : i);
  for (const [name, k] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * k), src = g.attributes[name]; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) a[i * k + j] = src.getComponent(flip(i), j); out.setAttribute(name, new THREE.BufferAttribute(a, k)); }
  for (let i = 0; i < n; i++) { const j = flip(i); on[i * 2] = (px + (uv.getX(j) * map.repeat.x + map.offset.x) * w) / SIZE; on[i * 2 + 1] = 1 - (py + (1 - uv.getY(j) * map.repeat.y - map.offset.y) * h) / SIZE; }
  out.setAttribute('uv1', new THREE.BufferAttribute(on, 2)); return out;
}

export function oneDraw(H, ground) {
  const cards = []; H.scene.updateMatrixWorld();
  H.scene.traverse((m) => { const q = m.material; if (m.isMesh && !m.isInstancedMesh && m !== ground && !Array.isArray(q) && !q.transparent && !q.vertexColors && q.map?.image instanceof HTMLCanvasElement && q.customProgramCacheKey?.() === 'papercraft-paper') cards.push(m); });

  // ---- the sheet: tallest prints first, in rows; if they do not fit, all of them a little smaller ----------------------------------
  const maps = [...new Map(cards.map((m) => [m.material.map, m.material])).values()].sort((a, b) => b.map.image.height - a.map.image.height), at = new Map();
  const lay = (k) => { let x = 0, y = 0, row = 0; for (const { map } of maps) { const w = Math.ceil(map.image.width * k), h = Math.ceil(map.image.height * k); if (x + w + PAD * 2 > SIZE) { x = 0; y += row; row = 0; } at.set(map, [x + PAD, y + PAD, w, h]); x += w + PAD * 2; row = Math.max(row, h + PAD * 2); } return y + row <= SIZE; };
  let k = 1; while (!lay(k)) k *= 0.95;
  const sheet = (scale, pick) => { const c = document.createElement('canvas'), g = (c.width = c.height = SIZE * scale, c.getContext('2d')); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.scale(scale, scale); for (const q of maps) { const im = pick(q), [x, y, w, h] = at.get(q.map); if (im) { g.drawImage(im, x - PAD, y - PAD, w + PAD * 2, h + PAD * 2); g.drawImage(im, x, y, w, h); } } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = H.paper.map.anisotropy; t.channel = 1; return t; };
  const lit = maps.find((q) => q.emissiveMap), mat = paperMaterial({ map: sheet(1, (q) => q.map.image), normalMap: H.paper.normalMap, normalScale: 0.7 }); mat.emissive.copy(lit.emissive); mat.emissiveMap = sheet(0.5, (q) => q.emissiveMap?.image);

  // ---- the cards ------------------------------------------------------------------------------------------------------------------------------
  const shapes = new Map(); for (const m of cards) { const id = m.geometry.uuid + m.material.map.uuid; if (!shapes.has(id)) shapes.set(id, [0, 1].map((b) => cut(m.geometry, m.material.map, at.get(m.material.map), b))); }
  const batch = new THREE.BatchedMesh(cards.length, [...shapes.values()].reduce((n, [g]) => n + g.attributes.position.count * 2, 0), 0, mat); batch.frustumCulled = false; batch.castShadow = batch.receiveShadow = true; batch.raycast = () => {};
  for (const [id, pair] of shapes) shapes.set(id, pair.map((g) => batch.addGeometry(g)));
  const side = new Uint8Array(cards.length), pairs = cards.map((m) => shapes.get(m.geometry.uuid + m.material.map.uuid)); cards.forEach((m, i) => { batch.addInstance(pairs[i][0]); batch.setColorAt(i, m.material.color); m.layers.mask = 0; });
  // the last child of the scene, so by now every card knows where it is
  batch.updateMatrixWorld = function (force) {
    THREE.Object3D.prototype.updateMatrixWorld.call(this, force); mat.emissiveIntensity = lit.emissiveIntensity;
    for (let i = 0; i < cards.length; i++) { let o = cards[i]; const w = o.matrixWorld; while (o && o.visible) o = o.parent; batch.setVisibleAt(i, !o); if (o) continue; batch.setMatrixAt(i, w); const b = +(w.determinant() < 0); if (b !== side[i]) { side[i] = b; batch.setGeometryIdAt(i, pairs[i][b]); } }
  };
  H.scene.add(batch); return { batch, cards: cards.length, prints: maps.length, scale: k };
}
