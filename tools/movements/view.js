import * as T from './node_modules/three/build/three.module.js'
import { pose, config } from './moves.js'
const { verts, faces, bones } = await (await fetch('body.json')).json()
const [vertexShader, fragmentShader] = await Promise.all(
  ['model.vert', 'model.frag'].map((f) => fetch(f).then((x) => x.text()))
)
const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
const V = (...a) => new T.Vector3(...a),
  A = (a, b) => a.clone().sub(b)
const rest = Object.fromEntries(bones.map(([n, p]) => [n, V(...p)]))
const scene = new T.Scene(),
  camera = new T.OrthographicCamera()
R.setClearColor(0xfafafa)
R.autoClear = false
document.body.append(R.domElement)
const geo = new T.BufferGeometry(),
  positions = new Float32Array(verts.length * 3)
const fixed = verts.flatMap(([p]) => p)
geo.setIndex(faces)
geo.setAttribute('position', new T.BufferAttribute(positions, 3))
geo.setAttribute('bind', new T.Float32BufferAttribute(fixed, 3))
geo.setAttribute(
  'part',
  new T.Float32BufferAttribute(
    verts.map((a) => ['hair', 'brows', 'sclera', 'iris', 'pupil'].indexOf(a.at(-1)) + 1),
    1
  )
)
const mat = new T.ShaderMaterial({
  vertexShader,
  fragmentShader,
  uniforms: { move: { value: 0 }, phase: { value: 0 }, support: { value: 0 } }
})
const body = new T.Mesh(geo, mat)
body.frustumCulled = false
scene.add(body)
let skin = verts.map(([a, ...t]) => {
  t.pop()
  return t.map(([j, w]) => [j, w])
})
// Lisser les poids aux jonctions des os sans déformer le visage et les doigts.
const nb = verts.map(() => new Set())
for (let i = 0; i < faces.length; i += 3)
  for (let k = 0; k < 3; k++) {
    const group = nb[faces[i + k]]
    group.add(faces[i + ((k + 1) % 3)])
    group.add(faces[i + ((k + 2) % 3)])
  }
const adjacent = nb.map((s) => [...s])
for (let step = 0; step < 5; step++) {
  skin = skin.map((weights, i) => {
    const [x, y, z] = verts[i][0]
    if (y > 1450 || y < 110 || (Math.abs(x) > 470 && z > 240)) return weights
    let a = {}
    for (const [j, w] of weights) a[j] = w * 0.5
    for (const o of adjacent[i])
      for (const [j, w] of skin[o]) a[j] = (a[j] || 0) + (w * 0.5) / adjacent[i].length
    return Object.entries(a)
      .map(([j, w]) => [Number(j), w])
      .filter(([j, w]) => w > 0.0001)
      .sort((a, b) => b[1] - a[1])
  })
}
const original = new Float32Array(positions.length)
function fair() {
  for (let step = 0; step < 4; step++) {
    original.set(positions)
    for (let i = 0; i < verts.length; i++) {
      const [x, y, z] = verts[i][0]
      if (y > 1460 || y < 130 || (Math.abs(x) > 464 && z > 245)) continue
      let a = 0,
        b = 0,
        c = 0
      for (const j of adjacent[i]) {
        a += original[j * 3]
        b += original[j * 3 + 1]
        c += original[j * 3 + 2]
      }
      let k = Math.min(1, Math.max(0, (Math.abs(x) - 160) / 75)),
        smooth = (0.32 + 0.36 * k) * (step % 2 === 0 ? 1 : -0.51)
      const f = smooth / adjacent[i].length
      positions[3 * i] += a * f - positions[3 * i] * smooth
      positions[3 * i + 1] += b * f - positions[3 * i + 1] * smooth
      positions[3 * i + 2] += c * f - positions[3 * i + 2] * smooth
    }
  }
}
const props = new T.Group()
scene.add(props)
const light = new T.HemisphereLight(0xffffff, 0xdfdfdf, 2.1)
scene.add(light)
const direct = new T.DirectionalLight(0xffffff, 1.9)
direct.position.set(-4, 8, 2)
scene.add(direct)
const cvs = document.createElement('canvas')
cvs.width = cvs.height = 256
let ctx = cvs.getContext('2d'),
  g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
g.addColorStop(0, 'rgba(32,34,40,1)')
g.addColorStop(0.4, 'rgba(32,34,40,.5)')
g.addColorStop(1, 'rgba(32,34,40,0)')
ctx.fillStyle = g
ctx.fillRect(0, 0, 256, 256)
const shadowTex = new T.CanvasTexture(cvs)
function shadow(x, z, w, d, a) {
  const m = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ transparent: true, opacity: a, map: shadowTex, depthWrite: false })
  )
  m.position.set(x, 0, z)
  m.rotation.x = -Math.PI / 2
  props.add(m)
}
function box(x, y, z, w, h, d, c, alpha = 1, r = 0) {
  const m = new T.Mesh(
    new T.BoxGeometry(w, h, d),
    new T.MeshLambertMaterial({ color: c, transparent: alpha < 1, opacity: alpha, depthWrite: alpha === 1 })
  )
  m.position.set(x, y, z)
  m.rotation.x = r
  props.add(m)
  return m
}
function poseFrame(key, t) {
  while (props.children.length) {
    const a = props.children[0]
    props.remove(a)
    a.geometry.dispose()
    a.material.dispose()
  }
  const { joint, phase, support } = pose(key, t, rest, { shadow, box, props })
  mat.uniforms.move.value = Object.keys(config).indexOf(key)
  mat.uniforms.phase.value = phase
  mat.uniforms.support.value = support
  // Mélange par quaternions duaux pour garder du volume aux articulations.
  const transforms = []
  for (const [name, p, parent] of bones) {
    let frame = joint[name]
    if (!frame) {
      transforms.push(transforms[parent])
      continue
    }
    const [q, v] = frame
    const d = A(v, V(...p).applyQuaternion(q)).multiplyScalar(0.5)
    const dual = new T.Quaternion(d.x, d.y, d.z, 0).multiply(q)
    transforms.push([...q.toArray(), ...dual.toArray()])
  }
  for (let i = 0, o = 0; i < verts.length; i++, o += 3) {
    const x = fixed[o],
      y = fixed[o + 1],
      z = fixed[o + 2]
    let a = 0,
      b = 0,
      c = 0,
      d = 0,
      h = 0,
      k = 0,
      r = 0,
      s = 0
    const ref = transforms[skin[i][0][0]]
    for (const [j, u] of skin[i]) {
      const m = transforms[j]
      const w = ref[0] * m[0] + ref[1] * m[1] + ref[2] * m[2] + ref[3] * m[3] < 0 ? -u : u
      a += w * m[0]
      b += w * m[1]
      c += w * m[2]
      d += w * m[3]
      h += w * m[4]
      k += w * m[5]
      r += w * m[6]
      s += w * m[7]
    }
    const length = 2 / (a * a + b * b + c * c + d * d),
      X = b * z - c * y,
      Y = c * x - a * z,
      Z = a * y - b * x
    positions[o] = x + length * (d * X + b * Z - c * Y + d * h - s * a + b * r - c * k)
    positions[o + 1] = y + length * (d * Y + c * X - a * Z + d * k - s * b + c * h - a * r)
    positions[o + 2] = z + length * (d * Z + a * Y - b * X + d * r - s * c + a * k - b * h)
  }
  fair()
  geo.attributes.position.needsUpdate = true
  geo.computeVertexNormals()
}
let w = 0
window.draw = (key, t, width = 720, views = config[key], jpg = false) => {
  if (width !== w) {
    w = width
    R.setSize(w, (w * 2) / 3)
  }
  poseFrame(key, t)
  R.clear()
  views.forEach(([yaw, elev, h, x, y, z], i) => {
    const ratio = 1.5 / views.length
    Object.assign(camera, {
      top: h / 2,
      bottom: -h / 2,
      left: (-h * ratio) / 2,
      right: (h * ratio) / 2,
      near: 1,
      far: 1e4
    })
    camera.updateProjectionMatrix()
    const a = (yaw * Math.PI) / 180,
      b = (elev * Math.PI) / 180
    camera.position.set(
      x + 4200 * Math.sin(a) * Math.cos(b),
      y + 4200 * Math.sin(b),
      z + 4200 * Math.cos(a) * Math.cos(b)
    )
    camera.lookAt(x, y, z)
    R.setViewport((w * i) / views.length, 0, w / views.length, (w * 2) / 3)
    R.render(scene, camera)
  })
  return R.domElement.toDataURL(jpg ? 'image/jpeg' : 'image/png', 0.96).split(',')[1]
}
window.keys = Object.keys(config)
window.ready = true
