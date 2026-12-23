// Assemblage local du maillage CC0 décrit dans VIDEOS.md. L’application ne charge que les rendus.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
const source =
  'https://raw.githubusercontent.com/Shaostoul/Humanity/5530e6ea72/assets/models/characters/makehuman/'
async function asset(ext, expected) {
  const filename = 'makehuman_male.' + ext
  let data
  if (fs.existsSync(filename)) data = fs.readFileSync(filename)
  else {
    const request = await fetch(source + filename)
    if (!request.ok) throw new Error(filename + ' HTTP ' + request.status)
    data = Buffer.from(await request.arrayBuffer())
  }
  if (createHash('sha256').update(data).digest('hex') !== expected)
    throw new Error('Modèle inattendu ' + filename)
  return data
}
const g = JSON.parse(
  await asset('gltf', 'f642e2160827a7cd957c0836210ff9e494b002a54e75e1c54d6b636b20bc12f2')
)
const bin = await asset('bin', '995063548f5f244a0bb5cffbe14bf55dd80dced7f5dd998452bf0712672f7fcb')
g.buffers[0].uri = 'data:application/octet-stream;base64,' + bin.toString('base64')
// Rassembler les sommets communs aux matériaux avant de calculer les normales.
globalThis.ProgressEvent ??= class {}
const { scene } = await new GLTFLoader().parseAsync(JSON.stringify(g), '')
scene.updateMatrixWorld(true)
let skeleton,
  verts = [],
  faces = [],
  seen = new Map()
scene.traverse((o) => {
  if (!o.isSkinnedMesh) return
  const { geometry: m, material } = o
  skeleton = o.skeleton
  const { position: p, skinIndex: j, skinWeight: w } = m.attributes,
    idx = []
  for (let i = 0; i < p.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(p, i)
    const k = v
      .toArray()
      .map((a) => a.toFixed(5))
      .join(',')
    if (!seen.has(k)) {
      v.addScaledVector(
        new T.Vector3().fromBufferAttribute(
          m.morphAttributes.position[o.morphTargetDictionary.muscle_max],
          i
        ),
        1.25
      )
      v.multiplyScalar(1000)
      seen.set(k, verts.length)
      verts.push([
        v.toArray(),
        ...Array.from({ length: 4 }, (_, u) => [j.getComponent(i, u), w.getComponent(i, u)]).filter(
          (a) => a[1] > 0
        ),
        material.name
      ])
    }
    idx.push(seen.get(k))
  }
  for (let i = 0; i < m.index.count; i++) faces.push(idx[m.index.array[i]])
})
const bones = skeleton.bones.map((b) => [
  b.name,
  b.getWorldPosition(new T.Vector3()).multiplyScalar(1000).toArray(),
  skeleton.bones.indexOf(b.parent)
])
fs.writeFileSync(
  'body.json',
  JSON.stringify({ verts, bones, faces }, (k, v) => (typeof v === 'number' ? +v.toFixed(5) : v))
)
