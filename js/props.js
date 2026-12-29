// Animals, cars and boats that turn up in more than one game. Each looks to the right (+x). Still parts are welded once and copied.
import { THREE, G, mat, mesh, soft } from "./stage.js";
import { put, grp, size, rod, each, GOLD, part, kept } from "./kit.js";

export const slab = (pts, depth, bevel = .06) => { // a side view cut out of a thick board with rounded edges
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(a => new THREE.Vector2(...a))), { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 12 }); g.translate(0, 0, -depth / 2); return soft(g, .5);
};
export const tube = (pts, r, n = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z = 0]) => new THREE.Vector3(x, y, z))), n, r, 14);
export const lathe = (pts, n = 64, k = .5) => { // a profile spun around y; written in either direction, its outside always faces out
  const turn = pts.reduce((t, [x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return t + x * v - u * y; }, 0); return soft(new THREE.LatheGeometry((turn < 0 ? [...pts].reverse() : pts).map(a => new THREE.Vector2(...a)), n), k);
};
const cream = () => mat("#fff4dc", { roughness: .5 }), dark = () => mat("#1d2030", { roughness: .4 }), gold = () => mat("#ffc53d", GOLD);

// A camel with a rider; run(phase, how hard) moves the legs.
export function camel(cloth = "#d8343f") {
  const fur = mat("#cf9a55", { roughness: .75 }), hoof = mat("#7a4a22", { roughness: .8 });
  const g = grp(kept("camel" + cloth, () => {
    const c = mat(cloth, { roughness: .6 }), k = dark(), skin = mat("#b97b4c", { roughness: .6 }), w = cream();
    return grp(part(G.sphere, fur, 0, 0, 0, 1.02, .5, .4), part(G.sphere, fur, -.1, .4, 0, .52, .42, .32), part(G.sphere, fur, .62, .02, 0, .48, .44, .36), mesh(tube([[.72, .02], [1.12, -.1], [1.4, .22], [1.46, .82]], .17), fur),
      part(G.sphere, fur, 1.62, .95, 0, .3, .17, .17, -.12), part(G.sphere, fur, 1.84, .9, 0, .16, .12, .13), part(G.dot, hoof, 1.95, .9, 0, .05, .05, .1), part(G.cone, fur, 1.44, 1.14, .1, .07, .2, .05, .3), part(G.cone, fur, 1.44, 1.14, -.1, .07, .2, .05, .3), part(G.dot, k, 1.68, 1.02, .14, .045, .055, .03), part(G.dot, k, 1.68, 1.02, -.14, .045, .055, .03),
      rod(mesh(G.cyl, hoof), -.98, .12, -1.2, -.42, .035), part(G.dot, hoof, -1.21, -.45, 0, .08, .13, .08), part(G.sphere, c, -.1, .3, 0, .6, .5, .43), part(G.sphere, gold(), -.1, .22, 0, .64, .1, .455), part(G.cyl, c, 1.62, .93, 0, .05, .2, .19),
      part(G.cap, w, -.05, 1.12, 0, .52, .42, .46), part(G.dot, skin, 0, 1.68, 0, .2, .22, .2), part(G.dot, w, -.02, 1.83, 0, .24, .13, .24), rod(mesh(G.cap, w), .12, 1.3, .55, 1, .16, .2), part(G.dot, skin, .62, .95, .2, .09, .09, .09), part(G.dot, k, .16, 1.71, .08, .03, .035, .03), part(G.dot, k, .16, 1.71, -.08, .03, .035, .03));
  }));
  const legs = each(4, i => { const l = kept("camelLeg", () => grp(rod(mesh(G.cap, fur), 0, 0, .03, -.62, .22), rod(mesh(G.cap, fur), .03, -.55, 0, -1.12, .14), part(G.dot, hoof, .04, -1.18, 0, .13, .07, .11))); put(l, i < 2 ? .62 : -.66, -.22, i % 2 ? .2 : -.2); g.add(l); return l; });
  return { g, run(ph, k) { legs.forEach((l, i) => { l.rotation.z = Math.sin(ph + [0, 1.1, 3.4, 4.5][i]) * .62 * k; }); g.children[0].rotation.z = Math.sin(ph * 1) * .05 * k; } };
}

export function cat(c = "#e8923a") { // sitting, looking at us
  return kept("cat" + c, () => {
    const f = mat(c, { roughness: .7 }), w = cream(), k = dark(), pink = mat("#ff9aa8"), eye = mat("#7fd44a", { emissive: "#2f7a10", emissiveIntensity: .4 });
    return grp(part(G.sphere, f, 0, -.45, 0, .52, .66, .42), part(G.sphere, w, 0, -.42, .2, .3, .46, .26), part(G.sphere, f, 0, .38, .08, .48, .42, .4), part(G.sphere, w, 0, .26, .36, .22, .16, .14), ...[-1, 1].flatMap(s => [part(G.cone, f, s * .29, .8, .05, .17, .32, .1, -s * .2), part(G.cone, pink, s * .29, .78, .1, .1, .2, .06, -s * .2), part(G.sphere, eye, s * .18, .43, .42, .095, .11, .06), part(G.dot, k, s * .18, .43, .475, .035, .09, .03), part(G.dot, w, s * .22, -1.02, .3, .16, .1, .18), rod(mesh(G.cyl, w), s * .16, .27, s * .56, .33, .012, .42), rod(mesh(G.cyl, w), s * .16, .24, s * .56, .2, .012, .42)]), part(G.dot, pink, 0, .33, .5, .05, .04, .03), mesh(tube([[.38, -.92, -.1], [.78, -.86, 0], [.86, -.45, .05], [.7, -.12, .05]], .085), f));
  });
}

// A pigeon from the side; flap(a) sets both wings, -1 down to 1 up.
export function pigeon(c = "#e9eef2") {
  const f = mat(c, { roughness: .6 }), grey = mat("#8fa2b0", { roughness: .6 });
  const g = grp(kept("pigeon" + c, () => grp(part(G.sphere, f, 0, 0, 0, .62, .36, .34, .12), part(G.sphere, mat("#5fae9a", { roughness: .35 }), .44, .2, 0, .22, .26, .21, -.5), part(G.sphere, f, .58, .42, 0, .21, .2, .19), part(G.cone, gold(), .82, .4, 0, .06, .2, .06, -Math.PI / 2 - .1), part(G.dot, mat("#ff5a3c"), .65, .47, .16, .05, .05, .03), part(G.dot, mat("#ff5a3c"), .65, .47, -.16, .05, .05, .03), ...[-1, 0, 1].map(k => part(G.sphere, k ? grey : f, -.82, .02 + k * .03, k * .1, .36, .05, .12, .06 + k * .06)))));
  const wings = [-1, 1].map(s => { const w = kept("wing" + c + s, () => grp(part(G.sphere, f, -.06, 0, s * .42, .3, .055, .46), part(G.sphere, grey, -.18, 0, s * .82, .22, .04, .4), part(G.sphere, dark(), -.28, 0, s * 1.08, .13, .03, .24))); put(w, 0, .14, s * .12); g.add(w); return w; });
  return { g, flap(a) { wings.forEach((w, i) => { w.rotation.x = (i ? -1 : 1) * a * 1.05; }); } };
}

const wheel = (x, z = 0, r = .23) => [part(G.cyl, dark(), x, -.24, z, r, .16, r), part(G.cyl, mat("#c9d2da", { metalness: .7, roughness: .3 }), x, -.24, z, r * .55, .18, r * .55)].map(m => { m.rotation.x = Math.PI / 2; return m; });
export function car(kind = "taxi") { // from the side
  return kept("car" + kind, () => {
    const c = { taxi: "#f4f4ee", red: "#d8343f", blue: "#2f6fb8", green: "#2f8f5a", micro: "#f1ede0", amb: "#ffffff" }[kind] || kind, b = mat(c, { roughness: .28 }), glass = mat("#26384a", { roughness: .08, metalness: .3 }), k = dark(), lamp = mat("#ffe08a", { emissive: "#ffb300", emissiveIntensity: .7 }), stop = mat("#ff3b3b", { emissive: "#a00", emissiveIntensity: .6 });
    if (kind === "micro" || kind === "amb") {
      const s = kind === "amb" ? "#e02b36" : "#2a86c8", g = grp(mesh(slab([[-1.2, -.2], [1.14, -.2], [1.2, .12], [1.02, .32], [.84, .82], [-1.16, .84]], .78, .07), b), part(G.box, mat(s), -.02, .06, 0, 2.36, .13, .95), ...[-.82, -.3, .22].map(x => part(G.box, glass, x, .52, 0, .42, .34, .945)), part(G.box, glass, .76, .5, 0, .28, .34, .945, .0), part(G.box, glass, .97, .52, 0, .06, .36, .72, .32), ...[-.78, .74].flatMap(x => [...wheel(x, .36), ...wheel(x, -.36)]), part(G.dot, lamp, 1.2, .0, .28, .07, .09, .1), part(G.dot, lamp, 1.2, .0, -.28, .07, .09, .1), part(G.box, stop, -1.26, .02, 0, .05, .14, .8));
      if (kind === "amb") g.add(part(G.cap, mat("#2f7bff", { emissive: "#1a50ff", emissiveIntensity: 1 }), .3, .97, 0, .3, .1, .3), part(G.box, mat("#e02b36"), -.3, .3, .48, .1, .34, .02), part(G.box, mat("#e02b36"), -.3, .3, .48, .34, .1, .02)); return g;
    }
    const g = grp(mesh(slab([[-1.14, -.2], [1.12, -.2], [1.16, .06], [.98, .17], [.5, .22], [-.96, .24], [-1.14, .16]], .78, .07), b), mesh(slab([[-.78, .2], [.5, .2], [.2, .62], [-.54, .64]], .62, .06), b), mesh(slab([[-.62, .27], [-.16, .27], [-.16, .57], [-.47, .57]], .74, .01), glass), mesh(slab([[-.07, .27], [.36, .27], [.13, .57], [-.07, .57]], .74, .01), glass), ...[-.7, .7].flatMap(x => [...wheel(x, .36), ...wheel(x, -.36)]), part(G.dot, lamp, 1.17, .04, .26, .06, .08, .1), part(G.dot, lamp, 1.17, .04, -.26, .06, .08, .1), part(G.box, stop, -1.18, .06, 0, .05, .1, .74));
    if (kind === "taxi") { each(14, i => { if (i % 2) return; g.add(part(G.box, k, -1.0 + i * .15, .05, .465, .14, .07, .02), part(G.box, k, -.85 + i * .15, -.02, .465, .14, .07, .02)); }); g.add(part(G.box, mat("#ffc53d", { emissive: "#b36b00", emissiveIntensity: .5 }), -.15, .78, 0, .36, .15, .3)); }
    return g;
  });
}
export const tuktuk = () => kept("tuktuk", () => {
  const k = mat("#22242e", { roughness: .35 }), y = mat("#ffc21a", { roughness: .3 }), glass = mat("#31485c", { roughness: .08, metalness: .3 }), red = mat("#d8343f"), lamp = mat("#ff4040", { emissive: "#c00", emissiveIntensity: .8 });
  return grp(mesh(slab([[-.92, -.16], [.62, -.16], [.98, .0], [.9, .26], [.72, .3], [-.92, .3]], .84, .06), y), mesh(slab([[-.94, .3], [-.5, .3], [-.5, 1.0], [.46, 1.0], [.72, .32], [.8, .32], [.56, 1.14], [-.9, 1.14]], .86, .05), k), part(G.box, k, -.2, .2, 0, .9, .3, .7), part(G.box, red, -.35, .42, 0, .5, .12, .66), part(G.box, glass, .7, .66, 0, .03, .5, .7, .36),
    part(G.box, glass, -1.0, .72, 0, .04, .34, .62), part(G.box, cream(), -1.0, .4, 0, .04, .15, .5), ...[-1, 1].flatMap(s => [part(G.dot, lamp, -1.0, .13, s * .33, .05, .09, .1), ...wheel(-.6, s * .42, .24)]), ...wheel(.78, 0, .24), part(G.dot, mat("#ffe08a", { emissive: "#ffb300", emissiveIntensity: .7 }), 1.04, .12, 0, .06, .12, .12));
});
export const felucca = () => kept("felucca", () => { // the white sail of the Nile
  const w = mat("#8a4f24", { roughness: .7 });
  return grp(mesh(slab([[-1.25, .06], [1.4, .16], [1.1, -.28], [-.95, -.34]], .42, .09), w), mesh(slab([[-1.3, .1], [1.45, .2], [1.42, .27], [-1.32, .17]], .5, .03), cream()), rod(mesh(G.cyl, w), .1, .1, .1, 1.35, .045), rod(mesh(G.cyl, w), -.95, .42, 1.0, 2.35, .035), mesh(slab([[-.85, .44], [1.0, 2.24], [.72, .42]], .02, .02), mat("#fffaf0", { roughness: .8 })), rod(mesh(G.cyl, mat("#d8343f")), .72, 1.0, .1, 1.05, .02, .04));
});
export const palm = () => kept("palm", () => {
  const t = mat("#8a5a2e", { roughness: .9 }), l = mat("#2f8f3a", { roughness: .5 }), d = mat("#b3401c", { roughness: .4 }), bend = u => [.35 * u * u - .1, -1.5 + u * 2.4];
  return grp(...each(9, i => { const [x, y] = bend(i / 8.5); return part(G.cyl, t, x, y, 0, .15 - i * .006, .3, .15 - i * .006, -.1 - i * .03); }), ...each(9, i => { const a = i / 9 * 6.283 + .2, c = Math.cos(a), s = Math.sin(a); return mesh(tube([[.27, .95, 0], [.27 + c * .5, 1.28, s * .4], [.27 + c * 1.0, 1.08, s * .8], [.27 + c * 1.22, .62, s * 1.0]], .06, 16), l); }), ...each(7, i => part(G.bead, d, .2 + (i % 3) * .1, .78 - (i % 4) * .08, .16, .07, .09, .07)));
});
export const pyramid = () => kept("pyramid", () => { const a = mat("#e8b765", { roughness: .85 }), b = mat("#c98f45", { roughness: .9 }); return grp(...each(9, i => { const w = 1.45 - i * .165; return part(G.box, i % 2 ? b : a, 0, -.85 + i * .2, 0, w * 1.42, .2, w * 1.42); }), (() => { const c = part(G.cone, mat("#ffd98a", { roughness: .5 }), 0, .98, 0, .2, .24, .2); return c; })()); });

// A fish; wag(t) swings the tail. shape: "fish", "long" (the electric one)
export function fish(c = "#ff8a3d", shape = "fish") {
  const m = mat(c, { roughness: .25 }), fin = mat(shape === "long" ? "#3b2a7a" : "#ffd36b", { roughness: .3 }), k = shape === "long" ? .62 : 1;
  const g = grp(kept("fish" + c + shape, () => grp(part(G.sphere, m, 0, 0, 0, .8, .44 * k, .3), part(G.sphere, mat("#fff1cf", { roughness: .3 }), .05, -.12 * k, 0, .66, .32 * k, .26), part(G.cone, fin, -.05, .46 * k, 0, .3, .36, .05, .5), part(G.cone, fin, .1, -.42 * k, 0, .16, .26, .05, Math.PI + .5), ...[-1, 1].flatMap(s => [part(G.dot, cream(), .5, .1 * k, s * .2, .11, .11, .06), part(G.dot, dark(), .53, .1 * k, s * .25, .055, .06, .03), part(G.sphere, fin, .08, -.05, s * .29, .18, .1, .03, .5)]), part(G.ring, mat("#a33333"), .78, -.06, 0, .05, .05, .6))));
  const tail = kept("tail" + c + shape, () => grp(part(G.cone, fin, -.3, .16, 0, .17, .5, .05, -Math.PI / 2 - .6), part(G.cone, fin, -.3, -.16, 0, .17, .5, .05, -Math.PI / 2 + .6))); put(tail, -.68, 0, 0); g.add(tail);
  if (shape === "long") for (const s of [-1, 1]) g.add(mesh(tube([[.7, -.08, s * .1], [1.0, -.05, s * .2], [1.15, -.3, s * .26]], .022, 16), fin));
  return { g, wag(t) { tail.rotation.y = Math.sin(t) * .6; } };
}
export const lantern = () => kept("lantern", () => { // a Ramadan fanous
  const b = gold(), c = ["#ff4d5e", "#1fc7a8", "#ffb52e", "#4d8dff"].map(k => mat(k, { emissive: k, emissiveIntensity: .7, roughness: .15 }));
  return grp(part(G.ring, b, 0, 1.12, 0, .14, .14, .6), mesh(lathe([[0, 1.0], [.1, .95], [.16, .8], [.5, .56], [.56, .5], [.5, .46], [0, .46]], 6, .2), b), ...each(6, i => { const a = i * Math.PI / 3 + Math.PI / 6, p = part(G.box, c[i % 4], Math.cos(a) * .37, 0, Math.sin(a) * .37, .04, .86, .4); p.rotation.y = -a; return p; }), ...each(6, i => { const a = i * Math.PI / 3; return part(G.cyl, b, Math.cos(a) * .45, 0, Math.sin(a) * .45, .04, .94, .04); }), mesh(lathe([[0, -.46], [.5, -.46], [.56, -.5], [.5, -.56], [.3, -.72], [.36, -.8], [0, -.8]], 6, .2), b));
});
export const tarboosh = () => kept("tarboosh", () => grp(mesh(lathe([[0, 1.02], [.62, 1.02], [.68, .97], [.8, -.0], [.78, -.04], [.7, -.04], [.7, 0], [0, .9]], 64, .5), mat("#c4202f", { roughness: .55 })), part(G.dot, mat("#1a1a22"), 0, 1.05, 0, .07, .05, .07), mesh(tube([[0, 1.06, 0], [.45, 1.1, .3], [.72, .85, .42], [.76, .4, .45]], .035, 20), mat("#1a1a22", { roughness: .7 })), part(G.cone, mat("#1a1a22", { roughness: .7 }), .76, .3, .45, .09, .3, .09)));
