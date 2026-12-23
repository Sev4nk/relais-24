// Repère en millimètres. Y vertical, Z vers l'avant du modèle et X vers sa gauche.
import * as T from './node_modules/three/build/three.module.js'
const V = (...a) => new T.Vector3(...a),
  A = (a, b) => a.clone().sub(b),
  add = (a, b) => a.clone().add(b),
  scale = (a, k) => a.clone().multiplyScalar(k)
const X = V(1, 0, 0),
  Y = V(0, 1, 0),
  Z = V(0, 0, 1)
const rad = Math.PI / 180,
  Q = (axis, d) => new T.Quaternion().setFromAxisAngle(axis.clone().normalize(), d * rad)
const rot = (q, v) => v.clone().applyQuaternion(q)
function frame(dir, ref) {
  const y = dir.clone().normalize(),
    z = ref.clone().cross(y).normalize(),
    x = y.clone().cross(z)
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
}
function turn(a, b, c, d) {
  return frame(c, d).multiply(frame(a, b).invert())
}
// Deux segments entre les appuis. Le guide fixe le plan de flexion.
function ik(from, to, l, r, guide) {
  const v = A(to, from),
    d = v.length()
  v.normalize()
  const k = Math.min(l, (l * l - r * r + d * d) / (2 * d)),
    h = Math.sqrt(Math.max(0, l * l - k * k))
  return from.clone().addScaledVector(v, k).addScaledVector(guide.clone().projectOnPlane(v).normalize(), h)
}
const dual = (a, b, h = 1920, y = 866, z = 10) => [
  [a, 6, h, 0, y, z],
  [b, 6, h, 0, y, z]
]
// Vue [azimut, élévation, hauteur, centre x, y, z]. L'ordre correspond à model.frag.
export const config = {
  squat: dual(-78, 30, 1920, 865, 183),
  wallPull: dual(-83, 144, 1920, 865, 65),
  bandPull: [[-178, 27, 1160, 0, 1280, 260]],
  push: dual(-78, 135, 1940, 855, 332),
  rider: dual(-79, 25, 1860, 840, 80),
  bridge: [[-76, 13, 1120, 0, 255, -120]],
  slide: [[-67, 21, 1260, 0, 247, 25]],
  squeeze: [[13, 27, 1120, 0, 210, -60]],
  shift: [[0, 5, 1930, 0, 850, 40]],
  hinge: dual(-76, 139),
  neck: [[-89, 1, 473, 0, 1525, 75]],
  grip: [[-44, 32, 570, 0, 1104, 230]],
  side: [[21, 17, 1140, -117, 343, -60]]
}
export function pose(key, t, B, { shadow, box, props }) {
  const joint = {}
  function put(n, q, v) {
    joint[n] = [q, v]
  }
  function point(n, b) {
    let [q, v] = joint[n]
    return add(v, rot(q, A(B[b], B[n])))
  }
  const alt = key === 'slide' || key === 'shift',
    f = (t * (alt ? 2 : 1)) % 1
  const phase = 0.5 - 0.5 * Math.cos(Math.PI * 2 * f),
    u = phase,
    support = t < 0.5 ? -1 : 1
  let hip = V(0, 920, 0),
    tilt = 0,
    neck = 0,
    headShift = 0
  const pelvis = V(0, 919, -8)
  const length = (a, b) => A(B[a + 'L'], B[b + 'L']).length()
  let F = length('lowerleg01', 'upperleg01'),
    S = length('lowerleg01', 'foot'),
    U = length('lowerarm01', 'upperarm01'),
    L = length('wrist', 'lowerarm01')
  let width = 145,
    footZ = 0
  if (key === 'squat') {
    width = 185
    let thigh = (3 + 46 * u) * rad,
      shin = (3 + 18 * u) * rad
    hip = V(0, 71 + F * Math.cos(thigh) + S * Math.cos(shin) - 4, S * Math.sin(shin) - F * Math.sin(thigh))
    tilt = 32 * u
    neck = -tilt * 0.53
  }
  const floor = ['slide', 'bridge', 'squeeze'].includes(key)
  const hold = Math.min(1, Math.min(t, 1 - t) * 5)
  const raised = 0.5 - 0.5 * Math.cos(Math.PI * hold)
  let roll = 0
  if (key === 'neck') headShift = 8 - 24 * u
  if (key === 'grip' || key === 'bandPull' || key === 'wallPull') hip.z = -2
  if (key === 'wallPull') {
    hip.z = 84
    footZ = 116
    hip.y -= 1
    box(0, 922, -22, 830, 1844, 32, 0xc0c7ce, 0.13)
    box(0, 922, -20, 840, 1846, 4, 0x939ca3, 0.13)
  }
  if (key === 'push') {
    tilt = 8 + 9 * u
    neck = -tilt * 0.23
    width = 124
    hip = V(0, 71 + 850 * Math.cos(tilt * rad), 850 * Math.sin(tilt * rad))
    box(0, 910, 728, 940, 1820, 32, 0xc0c7ce, 0.27)
    box(0, 910, 732, 950, 1820, 4, 0x939ca3, 0.33)
  }
  if (key === 'rider' || key === 'hinge') {
    let a = key === 'rider' ? 0.02 + 0.98 * raised : u
    tilt = (key === 'rider' ? 26 : 44) * a
    neck = key === 'rider' ? -14 * a : 0
    let thigh = (5 + (key === 'rider' ? 22 : 14) * a) * rad,
      shin = (5 + (key === 'rider' ? 6 : -6) * a) * rad
    hip = V(0, 71 + F * Math.cos(thigh) + S * Math.cos(shin) - 1, S * Math.sin(shin) - F * Math.sin(thigh))
  }
  if (key === 'shift') {
    width = 393
    hip = V(
      support * 148 * u,
      71 + Math.sqrt(849 ** 2 - (width - 108 + 148 * u) ** 2 - (u * 108) ** 2),
      -108 * u
    )
    tilt = 12 * u
    neck = -7 * u
  }
  if (floor) {
    width = key === 'squeeze' ? 148 : 115
    footZ = key === 'bridge' ? 354 : 412
    let a = key === 'bridge' ? u : 0
    tilt = -90 - 28 * a
    neck = 28 * a
    hip = V(0, 106 + 3 * a, -458).sub(rot(Q(X, tilt), V(0, 460, 26)))
    shadow(0, -130, 900, 1750, 0.19)
    shadow(0, -460, 580, 545, 0.35)
    shadow(0, -733, 255, 318, 0.39)
    shadow(0, -10, 510, 475, 0.38 - 0.33 * a)
  }
  if (key === 'side') {
    roll = 48 + 21 * raised
    hip = V(-498, 302, 0).sub(rot(Q(Z, roll), V(-186, 460, 26)))
    shadow(-38, -54, 1830, 840, 0.15)
    shadow(-497, 110, 220, 640, 0.42)
    shadow(358, -90, 300, 770, 0.3)
    shadow(0, 0, 640, 454, 0.31 - 0.28 * raised)
  }
  const body = Q(Z, roll).multiply(Q(X, tilt))
  put('root', body, add(hip, rot(body, A(B.root, pelvis))))
  put('neck01', body.clone().multiply(Q(X, neck)), point('root', 'neck01').add(V(0, 0, headShift * 0.25)))
  put('head', joint.neck01[0], point('neck01', 'head').add(V(0, 0, headShift * 0.75)))
  if (floor) {
    joint.neck01[1].y = 116
    joint.head[1].y = 103
    joint.head[1].z = -660
  }
  if (!floor && key !== 'side') shadow(0, footZ, 1060, 670, 0.13)
  for (const s of [-1, 1]) {
    const suffix = s === 1 ? 'L' : 'R',
      id = (n) => n + suffix,
      R = (n) => B[id(n)]
    const crotch = point('root', id('upperleg01')),
      ankle = V(s * width, 71, footZ)
    let foot = Q(Y, 5 * s),
      guide = V(0.07 * s, 0, 1)
    if (key === 'shift') guide = V(0.25 * s, 0, 1)
    if (floor) {
      guide = V(0, 1, 0)
      if (key === 'slide' && s === support) {
        const ang = 65 * u
        ankle.z += 409 * u
        ankle.y = 71 + 8 * Math.sin(ang * rad * 2) - 14 * u
        foot = Q(X, -ang)
      }
    }
    let knee = ik(crotch, ankle, F, S, guide)
    if (key === 'shift') {
      if (s === support) knee.x = s * (Math.abs(knee.x) * (1 - 0.84 * u) + width * 0.84 * u)
    }
    if (key === 'squeeze') {
      knee.x = s * (156 - u * 31)
      if (s > 0) {
        const w = knee.x * 2 - 97
        for (let j = 0; j < 4; j++) {
          const layer = new T.Mesh(
            new T.SphereGeometry(1, 36, 22),
            new T.MeshLambertMaterial({ color: j % 2 ? 0x70849a : 0x667991 })
          )
          for (let i = 0; i < layer.geometry.attributes.position.count; i++) {
            let a = layer.geometry.attributes.position
            const round = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.32)
            a.setXYZ(i, round(a.getX(i)), round(a.getY(i)), round(a.getZ(i)))
          }
          layer.geometry.computeVertexNormals()
          layer.scale.set(w * 0.5 + (j % 2) * 2, 19, 78 - j * 4)
          layer.rotation.x = -0.14
          layer.position.set(0, knee.y - 73 + j * 30, knee.z - 14 - 3 * j)
          props.add(layer)
        }
      }
    }
    if (key === 'side') {
      knee = V(373 + (s + 1) * -23, 56 + (s + 1) * 65, -25)
      ankle.set(knee.x + 4, knee.y, -460)
      guide = V(0, 0, 1)
      foot = Q(Z, 90).multiply(Q(X, 59))
    }
    if (key === 'push') foot = Q(Y, 0)
    let axis = key === 'side' ? Y : X
    put(id('upperleg01'), turn(A(R('lowerleg01'), R('upperleg01')), X, A(knee, crotch), axis), crotch)
    put(id('lowerleg01'), turn(A(R('foot'), R('lowerleg01')), X, A(ankle, knee), axis), knee)
    put(id('foot'), foot, ankle)
    if (key !== 'side') {
      let raised = key === 'slide' && s === support ? u : 0
      shadow(ankle.x, ankle.z + 57 - raised * 42, 230, 475 - 165 * raised, 0.32)
      shadow(ankle.x, ankle.z + 60 - 58 * raised, 142, 344 - 190 * raised, 0.4)
    } else if (s < 0) shadow(425, -468, 345, 212, 0.3)
    const shoulder = point('root', id('upperarm01'))
    let wrist = add(shoulder, V(62 * s, -495, 94)),
      pole = V(0.4 * s, -1, -1)
    let fingers,
      thumb = Z,
      curl = 0.18,
      elbow,
      flat = false
    if (key === 'squat') {
      const a = rad * (7 + 77 * u)
      wrist = add(shoulder, V(24 * s, -505 * Math.cos(a), 505 * Math.sin(a)))
      pole = V(0.35 * s, -1, -0.5)
      thumb = V(0, Math.sin(a), Math.cos(a))
      curl = 0.07
    }
    if (key === 'wallPull' || key === 'grip') {
      elbow = add(
        shoulder,
        V((key === 'wallPull' ? 42 - 6 * u : 35) * s, -246, key === 'wallPull' ? -70 : 14)
      )
      wrist = add(elbow, V(0, 0, 265))
      thumb = Y
      fingers = Z
      curl = key === 'grip' ? u : 0.18
    }
    if (key === 'push') {
      wrist = V(s * 252, 1280, 683)
      fingers = Y
      thumb = V(-s, 0, 0)
      pole = V(0.61 * s, -1, -0.3)
      curl = 0
      flat = true
    }
    if (key === 'bandPull') {
      let a = (4 + 69 * u) * rad
      wrist = add(shoulder, V(s * 500 * Math.sin(a), -100, 500 * Math.cos(a)))
      pole = V(0.12 * s, -1, 0)
      thumb = Y
      curl = 0.92
      fingers = V(s * Math.sin(a), 0, Math.cos(a))
      const hand = add(wrist, scale(fingers, 90))
      if (s > 0) box(0, hand.y - 2, hand.z, 2 * hand.x + 30, 22, 8, 0x40536d)
    }
    if (key === 'hinge') {
      wrist = V(141 * s, 897 - 96 * u, 125 - 48 * u)
      pole = V(s, -0.6, -0.65)
      thumb = V(0, 0, 1)
      fingers = V(0, -1, 0.3 * u)
      curl = 0.02
    }
    if (key === 'rider' || key === 'shift') {
      wrist = add(shoulder, V((32 - 38 * raised) * s, -480 + 139 * raised, 100 + 226 * raised))
      if (key === 'shift') wrist = add(shoulder, V(-98 * s, -246, 330))
      pole = V(0.65 * s, -1, -0.64)
      thumb = V(0, 0.63, 0.74)
    }
    if (floor) {
      elbow = V(244 * s, 45, -219)
      wrist = V(259 * s, 24, 46)
      fingers = Z
      thumb = V(-s, 0, 0)
      flat = true
      curl = 0
      shadow(s * 248, -116, 185, 877, 0.41)
    }
    if (key === 'side') {
      if (s < 0) {
        elbow = V(-498, 48, 1)
        wrist = V(-495, 27, 266)
        fingers = Z
        thumb = X
        flat = true
        curl = 0
      } else {
        wrist = add(hip, rot(body, V(217, 16, 20)))
        pole = V(0, 1, -0.62)
        fingers = V(1, -0.25 - 0.35 * raised, 0.1)
        thumb = Z
        curl = 0.09
      }
    }
    elbow = elbow || ik(shoulder, wrist, U, L, pole)
    const a = A(R('lowerarm01'), R('upperarm01')),
      b = A(R('wrist'), R('lowerarm01')),
      c = A(elbow, shoulder),
      d = A(wrist, elbow)
    const side = V(s, 0, 0)
    let outer = side
    if (key === 'bandPull') outer = V(s * Math.cos(rad * 76 * u), 0, -Math.sin(rad * 76 * u))
    if (key === 'side') outer = s < 0 ? V(-1, 0, 0) : Y

    put(id('upperarm01'), turn(a, side, c, outer), shoulder)

    fingers = fingers || d
    const middle = A(R('finger3-1'), R('wrist')),
      thumbAxis = A(R('finger2-1'), R('finger5-1'))
    const hand = turn(middle, thumbAxis, fingers, thumb)
    let lower = turn(b, thumbAxis, d, thumb)
    if (flat || key === 'side' || key === 'hinge') lower = turn(b, side, d, outer)
    put(id('lowerarm01'), lower, elbow)
    put(id('wrist'), hand, wrist)
    const dir = fingers.clone().normalize(),
      up = thumb.clone().projectOnPlane(dir).normalize(),
      palm = dir.clone().cross(up).multiplyScalar(s)
    for (let j = 2; j <= 5; j++) {
      const name = (k) => 'finger' + j + '-' + k
      let bend = 0
      for (let k = 1; k <= 3; k++) {
        let finger = name(k),
          parent = k === 1 ? 'wrist' : name(k - 1)
        bend += [0, 63, 86, 52][k] * curl
        const spread = (key === 'grip' ? 8 : 4) * (3 - j) * (1 - curl)
        const target = rot(Q(palm, spread * s), dir)
          .multiplyScalar(Math.cos(rad * bend))
          .addScaledVector(palm, Math.sin(rad * bend))
        const v = k === 3 ? A(R(name(3)), R(name(2))) : A(R(name(k + 1)), R(finger))
        put(id(finger), turn(v, thumbAxis, target, up), point(id(parent), id(finger)))
      }
    }
    for (let k = 1; k <= 3; k++) {
      const name = 'finger1-' + k
      const hinge = k === 1 ? 'wrist' : 'finger1-' + (k - 1)
      const v = k === 3 ? A(R('finger1-3'), R('finger1-2')) : A(R('finger1-' + (k + 1)), R(name))
      const axis = rot(hand, v).normalize()
      const h = flat
        ? dir.clone().addScaledVector(up, k === 1 ? 0.93 : 0.25)
        : dir
            .clone()
            .addScaledVector(palm, k === 1 ? 0.55 : k === 2 ? 0.62 : 0.35)
            .addScaledVector(up, k === 1 ? 0.26 : k === 2 ? 0.05 : -0.47)
      axis.lerp(h.normalize(), flat ? 0.96 : curl)
      const thumbTurn = new T.Quaternion()
        .setFromUnitVectors(rot(hand, v).normalize(), axis.normalize())
        .multiply(hand)
      put(id(name), thumbTurn, point(id(hinge), id(name)))
    }
  }
  return { joint, phase, support }
}
