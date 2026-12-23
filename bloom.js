/* ============================================================
   SAFFRON | bloom.js
   The 3D saffron crocus in the hero (Three.js).

   - Opens once when the page loads
   - Leans towards the pointer, turns when dragged
   - Folds up as you scroll away
   - Closes, changes colour and reopens when the palette changes

   Colours come from the --petal-* / --thread / --leaf variables
   of the active palette in style.css.
   ============================================================ */
(function () {
    const host = document.getElementById('bloom');
    if (!host || !window.THREE) return;

    const T = window.THREE;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
    const mix = (a, b, t) => a + (b - a) * t;
    const smooth = t => t * t * (3 - 2 * t);

    let renderer;
    try {
        renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
        return; // No WebGL: the hero still works without the flower
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    host.appendChild(renderer.domElement);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(30, 1, 0.1, 60);

    scene.add(new T.HemisphereLight(0xffffff, 0xd9c6d6, 2));
    const key = new T.DirectionalLight(0xfff1dc, 2.4);
    key.position.set(-4, 7, 5);
    scene.add(key);
    const rim = new T.DirectionalLight(0xffffff, 1.5);
    rim.position.set(5, 3, -5);
    scene.add(rim);

    // ── Palette ──────────────────────────────────────────────
    const cssVar = name =>
        getComputedStyle(document.documentElement).getPropertyValue(name).trim();

    const petalCanvas = document.createElement('canvas');
    petalCanvas.width = petalCanvas.height = 512;
    const petalTexture = new T.CanvasTexture(petalCanvas);
    petalTexture.colorSpace = T.SRGBColorSpace;
    petalTexture.anisotropy = 4;

    const petalMat = new T.MeshPhysicalMaterial({
        map: petalTexture, side: T.DoubleSide, roughness: 0.55,
        sheen: 0.5, sheenRoughness: 0.5,
        emissiveMap: petalTexture, emissive: 0xffffff, emissiveIntensity: 0.12,
    });
    const threadMat = new T.MeshStandardMaterial({ roughness: 0.42 });
    const stamenMat = new T.MeshStandardMaterial({ roughness: 0.7 });
    const stemMat   = new T.MeshStandardMaterial({ roughness: 0.6 });
    const leafMat   = new T.MeshStandardMaterial({ roughness: 0.6, side: T.DoubleSide });

    function paint() {
        const g = petalCanvas.getContext('2d');
        const S = 512;
        // Canvas bottom is the petal base, top is the tip
        const wash = g.createLinearGradient(0, S, 0, 0);
        wash.addColorStop(0, cssVar('--petal-deep'));
        wash.addColorStop(0.28, cssVar('--petal'));
        wash.addColorStop(1, cssVar('--petal-tip'));
        g.globalAlpha = 1;
        g.fillStyle = wash;
        g.fillRect(0, 0, S, S);

        // Veins fan out from the base, as on a real crocus
        g.strokeStyle = cssVar('--petal-deep');
        for (let i = -11; i <= 11; i++) {
            const spread = i / 11;
            g.globalAlpha = 0.42 - Math.abs(spread) * 0.16;
            g.lineWidth = i % 3 === 0 ? 3 : 1.5;
            g.beginPath();
            g.moveTo(S / 2 + spread * S * 0.3, S);
            g.bezierCurveTo(
                S / 2 + spread * S * 0.42, S * 0.66,
                S / 2 + spread * S * 0.5, S * 0.4,
                S / 2 + spread * S * 0.36, S * (0.1 + Math.abs(spread) * 0.22)
            );
            g.stroke();
        }
        petalTexture.needsUpdate = true;
        threadMat.color.set(cssVar('--thread'));
        stamenMat.color.set(cssVar('--stamen'));
        stemMat.color.set(cssVar('--petal-tip'));
        leafMat.color.set(cssVar('--leaf'));
    }

    // ── Petals ───────────────────────────────────────────────
    const ROWS = 36, COLS = 18;

    function makeSheet() {
        const geo = new T.BufferGeometry();
        const count = (ROWS + 1) * (COLS + 1);
        const uv = new Float32Array(count * 2);
        const index = [];
        for (let r = 0, k = 0; r <= ROWS; r++) {
            for (let c = 0; c <= COLS; c++) {
                uv[k++] = c / COLS;
                uv[k++] = r / ROWS;
                if (r < ROWS && c < COLS) {
                    const a = r * (COLS + 1) + c, b = a + COLS + 1;
                    index.push(a, a + 1, b, b, a + 1, b + 1);
                }
            }
        }
        geo.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3), 3));
        geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
        geo.setIndex(index);
        return geo;
    }

    // Walk up the petal's spine, bending outward by `angle(t)`, and lay a cupped width across it.
    function shapeSheet(geo, { length, width, cup, start, angle, base = 0.1 }) {
        const p = geo.attributes.position.array;
        const step = length / ROWS;
        let y = 0, z = start, k = 0;
        for (let r = 0; r <= ROWS; r++) {
            const t = r / ROWS;
            const a = angle(t);
            if (r) { y += Math.cos(a) * step; z += Math.sin(a) * step; }
            const w = width * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.68))), 0.72)
                    + base * (1 - t) * (1 - t);
            for (let c = 0; c <= COLS; c++) {
                const v = (c / COLS) * 2 - 1;
                const depth = cup * v * v * w - Math.sin(v * 5 + t * 8) * 0.014 * t;
                p[k++] = v * w;
                p[k++] = y + Math.sin(a) * depth;
                p[k++] = z - Math.cos(a) * depth;
            }
        }
        geo.attributes.position.needsUpdate = true;
        geo.computeVertexNormals();
    }

    // ── Threads and stems ────────────────────────────────────
    function taperedTube(points, radiusAt) {
        const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
        const seg = 44, rad = 10;
        const geo = new T.TubeGeometry(curve, seg, 1, rad, false);
        const pos = geo.attributes.position, v = new T.Vector3();
        for (let i = 0; i < pos.count; i++) {
            const t = Math.floor(i / (rad + 1)) / seg;
            const centre = curve.getPointAt(t);
            v.fromBufferAttribute(pos, i).sub(centre).multiplyScalar(radiusAt(t)).add(centre);
            pos.setXYZ(i, v.x, v.y, v.z);
        }
        geo.computeVertexNormals();
        return geo;
    }

    const threadGeo = taperedTube(
        [[0, 0.1, 0.02], [0, 0.8, 0.05], [0.03, 1.4, 0.24], [0.08, 1.78, 0.66], [0.1, 1.72, 1.08]],
        t => (0.022 + 0.045 * Math.pow(t, 3)) * Math.sqrt(Math.min(1, (1 - t) * 14))
    );
    const stamenGeo = taperedTube(
        [[0, 0.1, 0.05], [0, 0.6, 0.12], [0, 1.15, 0.24]],
        t => (t < 0.5 ? 0.018 : 0.018 + 0.042 * Math.sin((t - 0.5) * 2 * Math.PI))
    );
    const stemGeo = taperedTube(
        [[0, 0.12, 0], [0.02, -1.2, 0], [-0.05, -2.6, 0.05], [0, -5, 0]],
        t => mix(0.15, 0.085, Math.min(1, t * 3))
    );

    function makeFlower({ x, z, y, scale, turn, lean, delay, max }) {
        const root = new T.Group();
        root.position.set(x, y, z);
        root.scale.setScalar(scale);
        root.rotation.set(0.2, 0, lean);

        const head = new T.Group();
        head.rotation.y = turn;
        root.add(head);

        const outer = makeSheet(), inner = makeSheet();
        for (let i = 0; i < 6; i++) {
            const petal = new T.Mesh(i % 2 ? inner : outer, petalMat);
            petal.rotation.y = (i * Math.PI) / 3;
            head.add(petal);
        }
        const threads = new T.Group();
        for (let i = 0; i < 3; i++) {
            const angle = (i * Math.PI * 2) / 3 + 0.5;
            const thread = new T.Mesh(threadGeo, threadMat);
            thread.rotation.y = angle;
            const stamen = new T.Mesh(stamenGeo, stamenMat);
            stamen.rotation.y = angle + Math.PI / 3;
            threads.add(thread, stamen);
        }
        head.add(threads);
        root.add(new T.Mesh(stemGeo, stemMat));
        scene.add(root);

        let last = -1;
        return {
            root, head, delay, lean,
            open(amount) {
                const o = smooth(clamp(amount, 0, 1)) * max;
                if (Math.abs(o - last) < 0.0005) return;
                last = o;
                const bend = (k, spread) => t =>
                    mix(0.5 * (1 - t * 1.7), 0.36 + spread * smooth(t) - 0.1 * t, o * k);
                shapeSheet(outer, { length: 2.35, width: 0.66, cup: mix(0.75, 0.42, o), start: 0.12, angle: bend(1, 0.86) });
                shapeSheet(inner, { length: 2.15, width: 0.6, cup: mix(0.8, 0.5, o), start: 0.08, angle: bend(0.86, 0.72) });
                threads.scale.set(mix(0.2, 1, o), mix(0.7, 1, o), mix(0.2, 1, o));
            },
        };
    }

    const flowers = [
        makeFlower({ x: 0.15, y: 0, z: 0, scale: 1.12, turn: 0.35, lean: -0.05, delay: 0, max: 1 }),
        makeFlower({ x: -1.95, y: -1.15, z: -1.5, scale: 0.72, turn: 1.1, lean: 0.16, delay: 0.35, max: 0.62 }),
        makeFlower({ x: 2.05, y: -1.35, z: -0.9, scale: 0.62, turn: 0.1, lean: -0.2, delay: 0.55, max: 0.28 }),
    ];

    // Grass-like crocus leaves
    [[-0.5, 0.5, -0.7, 3.2], [0.6, 0.3, 0.9, 3.4], [-1.3, -0.6, -1.4, 3.0], [1.5, -0.4, 1.7, 2.7], [0.2, -0.9, 2.7, 3.3], [-2.2, -1, -2, 2.4]]
        .forEach(([x, z, turn, length]) => {
            const geo = makeSheet();
            shapeSheet(geo, { length: length + 2.1, width: 0.075, cup: 0.7, start: 0, base: 0.05, angle: t => 0.02 + 0.85 * t * t * t });
            const leaf = new T.Mesh(geo, leafMat);
            leaf.position.set(x, -5.2, z);
            leaf.rotation.y = turn;
            scene.add(leaf);
        });

    // ── Motion ───────────────────────────────────────────────
    let openness = calm.matches ? 1 : 0;   // where the flower is
    let target = 1;                        // where it is heading
    let folding = false;                   // closing for a palette change
    let spin = 0, spinSpeed = 0, dragX = null;
    let leanX = 0, leanY = 0, wantX = 0, wantY = 0;
    let visible = true, frame = 0, before = 0;

    function draw(time) {
        flowers.forEach((f, i) => {
            const stagger = calm.matches ? 0 : f.delay;
            f.open((openness * (1 + stagger) - stagger));
            const sway = calm.matches ? 0 : Math.sin(time * 0.0007 + i * 1.8) * 0.025;
            f.root.rotation.z = f.lean + sway - leanX * 0.12;
            f.root.rotation.x = 0.2 + leanY * 0.12;
            f.head.rotation.y = f.head.userData.turn + spin + leanX * 0.3;
        });
        renderer.render(scene, camera);
    }
    flowers.forEach(f => { f.head.userData.turn = f.head.rotation.y; });

    function tick(now) {
        const dt = Math.min(0.05, (now - before) / 1000 || 0.016);
        before = now;

        const goal = folding ? 0 : target;
        const rate = folding ? 2.4 : 0.62;
        openness = goal > openness
            ? Math.min(goal, openness + dt * rate)
            : Math.max(goal, openness - dt * 2.4);
        if (folding && openness <= 0.02) { paint(); folding = false; }

        if (dragX === null) { spin += spinSpeed; spinSpeed *= 0.95; }
        leanX += (wantX - leanX) * 0.06;
        leanY += (wantY - leanY) * 0.06;

        if (!document.querySelector('dialog[open]')) draw(now);   // rest while covered
        frame = requestAnimationFrame(tick);
    }

    function sync() {
        cancelAnimationFrame(frame);
        frame = 0;
        if (calm.matches) { openness = 1; draw(0); }
        else if (visible && !document.hidden) { before = 0; frame = requestAnimationFrame(tick); }
    }

    function resize() {
        const { width, height } = host.getBoundingClientRect();
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        // Step back on narrow screens so the open flower always fits
        const back = Math.max(1, 1.02 / camera.aspect);
        camera.position.set(0, 0.7 + 3.3 * back, 9.2 * back);
        camera.lookAt(0, 0.42, 0);
        camera.updateProjectionMatrix();
        draw(performance.now());
    }

    new ResizeObserver(resize).observe(host);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(host);
    document.addEventListener('visibilitychange', sync);
    calm.addEventListener('change', sync);

    window.addEventListener('scroll', () => {
        target = 1 - clamp(window.scrollY / (host.offsetHeight * 1.1), 0, 0.85);
    }, { passive: true });

    window.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') return;
        wantX = (e.clientX / window.innerWidth) * 2 - 1;
        wantY = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });

    host.addEventListener('pointerdown', e => {
        dragX = e.clientX;
        spinSpeed = 0;
        host.setPointerCapture(e.pointerId);
    });
    host.addEventListener('pointermove', e => {
        if (dragX === null) return;
        spinSpeed = (e.clientX - dragX) * 0.008;
        spin += spinSpeed;
        dragX = e.clientX;
        if (calm.matches) draw(0);
    });
    ['pointerup', 'pointercancel'].forEach(type =>
        host.addEventListener(type, () => { dragX = null; if (calm.matches) spinSpeed = 0; }));

    document.addEventListener('palettechange', () => {
        if (calm.matches || !visible) { paint(); draw(performance.now()); }
        else folding = true;
    });

    paint();
    resize();
    sync();
})();
