/** Draws the outline of the mascot: a soft splat with uneven points. */
export function body(cx, cy, R, seed = [1, 0.9, 1.04, 0.94, 1.02, 0.9, 1.05, 0.93, 1, 0.96]) {
  const n = seed.length, pts = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    const w = (Math.PI * 2) / n
    pts.push([a - w * 0.17, R * seed[i]], [a + w * 0.17, R * seed[i]], [a + w / 2, R * 0.745])
  }
  const xy = pts.map(([a, r]) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r])
  let d = ''
  const f = (v) => v.toFixed(1)
  for (let i = 0; i < xy.length; i++) {
    const p0 = xy.at(i - 1), p1 = xy[i], p2 = xy[(i + 1) % xy.length], p3 = xy[(i + 2) % xy.length], t = 0.19
    if (!i) d = `M${f(p1[0])} ${f(p1[1])}`
    d += `C${f(p1[0] + (p2[0] - p0[0]) * t)} ${f(p1[1] + (p2[1] - p0[1]) * t)} ${f(p2[0] - (p3[0] - p1[0]) * t)} ${f(p2[1] - (p3[1] - p1[1]) * t)} ${f(p2[0])} ${f(p2[1])}`
  }
  return d + 'Z'
}
