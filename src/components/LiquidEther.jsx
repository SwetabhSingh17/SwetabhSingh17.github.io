import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const DEFAULT_COLORS = ['#0A0C0E', '#2E6B72', '#E8913C'];

/**
 * LiquidEther — Real-time Navier-Stokes WebGL fluid layer powered by Three.js.
 * Adapted from the reference implementation:
 * - Pure JS/React with full prop wiring into Simulation options.
 * - Safe HalfFloatType fallback across iOS/Safari/desktop/SwiftShader GPUs.
 * - Graceful no-op under prefers-reduced-motion or missing WebGL context.
 * - Proper disposal of FBOs, textures, geometries, and materials on unmount.
 */
export function LiquidEther({
  mouseForce = 20,
  cursorSize = 100,
  isViscous = false,
  viscous = 30,
  iterationsViscous = 24,
  iterationsPoisson = 24,
  dt = 0.014,
  BFECC = true,
  resolution = 0.45,
  isBounce = false,
  colors = DEFAULT_COLORS,
  style = {},
  className = '',
  autoDemo = true,
  autoSpeed = 0.45,
  autoIntensity = 2.0,
  takeoverDuration = 0.25,
  autoResumeDelay = 900,
  autoRampDuration = 0.6,
}) {
  const mountRef = useRef(null);
  const isVisibleRef = useRef(true);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduced) return undefined;

    // Quick WebGL probe so we degrade silently if unavailable.
    try {
      const testCanvas = document.createElement('canvas');
      const gl =
        testCanvas.getContext('webgl2') ||
        testCanvas.getContext('webgl') ||
        testCanvas.getContext('experimental-webgl');
      if (!gl) return undefined;
    } catch {
      return undefined;
    }

    let rafId = 0;
    let resizeRafId = 0;
    let disposed = false;

    const makePaletteTexture = (stops) => {
      const arr =
        Array.isArray(stops) && stops.length > 0
          ? stops.length === 1
            ? [stops[0], stops[0]]
            : stops
          : ['#0A0C0E', '#2E6B72', '#E8913C'];
      const w = arr.length;
      const data = new Uint8Array(w * 4);
      for (let i = 0; i < w; i++) {
        const c = new THREE.Color(arr[i]);
        data[i * 4 + 0] = Math.round(c.r * 255);
        data[i * 4 + 1] = Math.round(c.g * 255);
        data[i * 4 + 2] = Math.round(c.b * 255);
        data[i * 4 + 3] = 255;
      }
      const tex = new THREE.DataTexture(data, w, 1, THREE.RGBAFormat);
      tex.magFilter = THREE.LinearFilter;
      tex.minFilter = THREE.LinearFilter;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      return tex;
    };

    const paletteTex = makePaletteTexture(colors);
    const bgVec4 = new THREE.Vector4(0, 0, 0, 0);

    const common = {
      width: 1,
      height: 1,
      aspect: 1,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      delta: 0,
      time: 0,
      container,
      renderer: null,
      lastTime: 0,
      resize() {
        const rect = container.getBoundingClientRect();
        this.width = Math.max(1, Math.floor(rect.width));
        this.height = Math.max(1, Math.floor(rect.height));
        this.aspect = this.width / this.height;
        if (this.renderer) this.renderer.setSize(this.width, this.height, false);
      },
      update() {
        const now = performance.now();
        this.delta = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;
        this.time += this.delta;
      },
    };

    try {
      common.resize();
      common.renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        powerPreference: 'high-performance',
      });
      common.renderer.autoClear = false;
      common.renderer.setClearColor(new THREE.Color(0x000000), 0);
      common.renderer.setPixelRatio(common.pixelRatio);
      common.renderer.setSize(common.width, common.height, false);
      const dom = common.renderer.domElement;
      dom.style.width = '100%';
      dom.style.height = '100%';
      dom.style.display = 'block';
      container.prepend(dom);
      common.lastTime = performance.now();
    } catch {
      paletteTex.dispose();
      return undefined;
    }

    const getRenderTargetType = () => {
      const gl = common.renderer.getContext();
      const isWebGL2 = common.renderer.capabilities.isWebGL2;
      if (isWebGL2) {
        return gl.getExtension('EXT_color_buffer_float')
          ? THREE.HalfFloatType
          : THREE.UnsignedByteType;
      }
      return gl.getExtension('OES_texture_half_float')
        ? THREE.HalfFloatType
        : THREE.UnsignedByteType;
    };

    const mouse = {
      coords: new THREE.Vector2(0, 0),
      coordsOld: new THREE.Vector2(0, 0),
      diff: new THREE.Vector2(0, 0),
      timer: 0,
      isHoverInside: false,
      hasUserControl: false,
      isAutoActive: false,
      autoIntensity,
      takeoverActive: false,
      takeoverStartTime: 0,
      takeoverDuration,
      takeoverFrom: new THREE.Vector2(),
      takeoverTo: new THREE.Vector2(),
      onInteract: null,
      setCoords(x, y) {
        if (this.timer) window.clearTimeout(this.timer);
        const rect = container.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = (x - rect.left) / rect.width;
        const ny = (y - rect.top) / rect.height;
        this.coords.set(nx * 2 - 1, -(ny * 2 - 1));
        this.timer = window.setTimeout(() => {}, 100);
      },
      setNormalized(nx, ny) {
        this.coords.set(nx, ny);
      },
      update() {
        if (this.takeoverActive) {
          const t =
            (performance.now() - this.takeoverStartTime) /
            (this.takeoverDuration * 1000);
          if (t >= 1) {
            this.takeoverActive = false;
            this.coords.copy(this.takeoverTo);
            this.coordsOld.copy(this.coords);
            this.diff.set(0, 0);
          } else {
            const k = t * t * (3 - 2 * t);
            this.coords.copy(this.takeoverFrom).lerp(this.takeoverTo, k);
          }
        }
        this.diff.subVectors(this.coords, this.coordsOld);
        this.coordsOld.copy(this.coords);
        if (this.coordsOld.x === 0 && this.coordsOld.y === 0) this.diff.set(0, 0);
        if (this.isAutoActive && !this.takeoverActive) {
          this.diff.multiplyScalar(this.autoIntensity);
        }
      },
    };

    const isInside = (clientX, clientY) => {
      const rect = container.getBoundingClientRect();
      return (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      );
    };

    const onMouseMove = (e) => {
      mouse.isHoverInside = isInside(e.clientX, e.clientY);
      if (!mouse.isHoverInside) return;
      mouse.onInteract?.();
      if (mouse.isAutoActive && !mouse.hasUserControl && !mouse.takeoverActive) {
        const rect = container.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = (e.clientY - rect.top) / rect.height;
        mouse.takeoverFrom.copy(mouse.coords);
        mouse.takeoverTo.set(nx * 2 - 1, -(ny * 2 - 1));
        mouse.takeoverStartTime = performance.now();
        mouse.takeoverActive = true;
        mouse.hasUserControl = true;
        mouse.isAutoActive = false;
        return;
      }
      mouse.setCoords(e.clientX, e.clientY);
      mouse.hasUserControl = true;
    };

    const onTouchStart = (e) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      mouse.isHoverInside = isInside(t.clientX, t.clientY);
      if (!mouse.isHoverInside) return;
      mouse.onInteract?.();
      mouse.setCoords(t.clientX, t.clientY);
      mouse.hasUserControl = true;
    };

    const onTouchMove = (e) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      mouse.isHoverInside = isInside(t.clientX, t.clientY);
      if (!mouse.isHoverInside) return;
      mouse.onInteract?.();
      mouse.setCoords(t.clientX, t.clientY);
    };

    const onTouchEnd = () => {
      mouse.isHoverInside = false;
    };

    const onLeave = () => {
      mouse.isHoverInside = false;
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd);
    document.addEventListener('mouseleave', onLeave);

    let lastUserInteraction = performance.now();
    const autoDriver = {
      enabled: autoDemo,
      speed: autoSpeed,
      resumeDelay: autoResumeDelay,
      rampDurationMs: autoRampDuration * 1000,
      active: false,
      current: new THREE.Vector2(0, 0),
      target: new THREE.Vector2(0.4, 0.25),
      lastTime: performance.now(),
      activationTime: 0,
      margin: 0.2,
      tmpDir: new THREE.Vector2(),
      pickNewTarget() {
        this.target.set(
          (Math.random() * 2 - 1) * (1 - this.margin),
          (Math.random() * 2 - 1) * (1 - this.margin)
        );
      },
      forceStop() {
        this.active = false;
        mouse.isAutoActive = false;
      },
      update() {
        if (!this.enabled) return;
        const now = performance.now();
        if (now - lastUserInteraction < this.resumeDelay || mouse.isHoverInside) {
          if (this.active) this.forceStop();
          return;
        }
        if (!this.active) {
          this.active = true;
          this.current.copy(mouse.coords);
          this.lastTime = now;
          this.activationTime = now;
        }
        mouse.isAutoActive = true;
        let dtSec = (now - this.lastTime) / 1000;
        this.lastTime = now;
        if (dtSec > 0.2) dtSec = 0.016;
        const dir = this.tmpDir.subVectors(this.target, this.current);
        const dist = dir.length();
        if (dist < 0.01) {
          this.pickNewTarget();
          return;
        }
        dir.normalize();
        const ramp =
          this.rampDurationMs > 0
            ? (() => {
                const t = Math.min(1, (now - this.activationTime) / this.rampDurationMs);
                return t * t * (3 - 2 * t);
              })()
            : 1;
        this.current.addScaledVector(dir, Math.min(this.speed * dtSec * ramp, dist));
        mouse.setNormalized(this.current.x, this.current.y);
      },
    };
    autoDriver.pickNewTarget();

    mouse.onInteract = () => {
      lastUserInteraction = performance.now();
      autoDriver.forceStop();
    };

    const faceVert = `
      attribute vec3 position;
      uniform vec2 px;
      uniform vec2 boundarySpace;
      varying vec2 uv;
      precision highp float;
      void main(){
        vec3 pos = position;
        vec2 scale = 1.0 - boundarySpace * 2.0;
        pos.xy = pos.xy * scale;
        uv = vec2(0.5) + pos.xy * 0.5;
        gl_Position = vec4(pos, 1.0);
      }
    `;

    const lineVert = `
      attribute vec3 position;
      uniform vec2 px;
      precision highp float;
      varying vec2 uv;
      void main(){
        vec3 pos = position;
        uv = 0.5 + pos.xy * 0.5;
        vec2 n = sign(pos.xy);
        pos.xy = abs(pos.xy) - px;
        pos.xy *= n;
        gl_Position = vec4(pos, 1.0);
      }
    `;

    const mouseVert = `
      precision highp float;
      attribute vec3 position;
      attribute vec2 uv;
      uniform vec2 center;
      uniform vec2 scale;
      uniform vec2 px;
      varying vec2 vUv;
      void main(){
        vec2 pos = position.xy * scale * 2.0 * px + center;
        vUv = uv;
        gl_Position = vec4(pos, 0.0, 1.0);
      }
    `;

    const advectionFrag = `
      precision highp float;
      uniform sampler2D velocity;
      uniform float dt;
      uniform bool isBFECC;
      uniform vec2 fboSize;
      uniform vec2 px;
      varying vec2 uv;
      void main(){
        vec2 ratio = max(fboSize.x, fboSize.y) / fboSize;
        if(!isBFECC){
          vec2 vel = texture2D(velocity, uv).xy;
          gl_FragColor = vec4(texture2D(velocity, uv - vel * dt * ratio).xy, 0.0, 0.0);
        } else {
          vec2 spot_new = uv;
          vec2 vel_old = texture2D(velocity, uv).xy;
          vec2 spot_old = spot_new - vel_old * dt * ratio;
          vec2 vel_new1 = texture2D(velocity, spot_old).xy;
          vec2 spot_new2 = spot_old + vel_new1 * dt * ratio;
          vec2 spot_new3 = spot_new - (spot_new2 - spot_new) / 2.0;
          vec2 vel_2 = texture2D(velocity, spot_new3).xy;
          gl_FragColor = vec4(texture2D(velocity, spot_new3 - vel_2 * dt * ratio).xy, 0.0, 0.0);
        }
      }
    `;

    const colorFrag = `
      precision highp float;
      uniform sampler2D velocity;
      uniform sampler2D palette;
      uniform vec4 bgColor;
      varying vec2 uv;
      void main(){
        vec2 vel = texture2D(velocity, uv).xy;
        float lenv = clamp(length(vel), 0.0, 1.0);
        vec3 c = texture2D(palette, vec2(lenv, 0.5)).rgb;
        gl_FragColor = vec4(mix(bgColor.rgb, c, lenv), mix(bgColor.a, 1.0, lenv));
      }
    `;

    const divergenceFrag = `
      precision highp float;
      uniform sampler2D velocity;
      uniform float dt;
      uniform vec2 px;
      varying vec2 uv;
      void main(){
        float x0 = texture2D(velocity, uv - vec2(px.x, 0.0)).x;
        float x1 = texture2D(velocity, uv + vec2(px.x, 0.0)).x;
        float y0 = texture2D(velocity, uv - vec2(0.0, px.y)).y;
        float y1 = texture2D(velocity, uv + vec2(0.0, px.y)).y;
        gl_FragColor = vec4((x1 - x0 + y1 - y0) / (2.0 * dt));
      }
    `;

    const externalForceFrag = `
      precision highp float;
      uniform vec2 force;
      uniform vec2 center;
      uniform vec2 scale;
      uniform vec2 px;
      varying vec2 vUv;
      void main(){
        vec2 circle = (vUv - 0.5) * 2.0;
        float d = 1.0 - min(length(circle), 1.0);
        d *= d;
        gl_FragColor = vec4(force * d, 0.0, 1.0);
      }
    `;

    const poissonFrag = `
      precision highp float;
      uniform sampler2D pressure;
      uniform sampler2D divergence;
      uniform vec2 px;
      varying vec2 uv;
      void main(){
        float p0 = texture2D(pressure, uv + vec2(px.x * 2.0, 0.0)).r;
        float p1 = texture2D(pressure, uv - vec2(px.x * 2.0, 0.0)).r;
        float p2 = texture2D(pressure, uv + vec2(0.0, px.y * 2.0)).r;
        float p3 = texture2D(pressure, uv - vec2(0.0, px.y * 2.0)).r;
        float div = texture2D(divergence, uv).r;
        gl_FragColor = vec4((p0 + p1 + p2 + p3) / 4.0 - div);
      }
    `;

    const pressureFrag = `
      precision highp float;
      uniform sampler2D pressure;
      uniform sampler2D velocity;
      uniform vec2 px;
      uniform float dt;
      varying vec2 uv;
      void main(){
        float p0 = texture2D(pressure, uv + vec2(px.x, 0.0)).r;
        float p1 = texture2D(pressure, uv - vec2(px.x, 0.0)).r;
        float p2 = texture2D(pressure, uv + vec2(0.0, px.y)).r;
        float p3 = texture2D(pressure, uv - vec2(0.0, px.y)).r;
        vec2 v = texture2D(velocity, uv).xy - vec2(p0 - p1, p2 - p3) * 0.5 * dt;
        gl_FragColor = vec4(v, 0.0, 1.0);
      }
    `;

    const viscousFrag = `
      precision highp float;
      uniform sampler2D velocity;
      uniform sampler2D velocity_new;
      uniform float v;
      uniform vec2 px;
      uniform float dt;
      varying vec2 uv;
      void main(){
        vec2 old = texture2D(velocity, uv).xy;
        vec2 new0 = texture2D(velocity_new, uv + vec2(px.x * 2.0, 0.0)).xy;
        vec2 new1 = texture2D(velocity_new, uv - vec2(px.x * 2.0, 0.0)).xy;
        vec2 new2 = texture2D(velocity_new, uv + vec2(0.0, px.y * 2.0)).xy;
        vec2 new3 = texture2D(velocity_new, uv - vec2(0.0, px.y * 2.0)).xy;
        gl_FragColor = vec4((4.0 * old + v * dt * (new0 + new1 + new2 + new3)) / (4.0 * (1.0 + v * dt)), 0.0, 0.0);
      }
    `;

    // Lighten WebGL grid & solver iterations on mobile so touch gestures stay 60fps.
    const isMobileViewport = window.innerWidth <= 768;
    const effectiveRes = isMobileViewport ? Math.min(resolution, 0.25) : resolution;
    const effPoisson = isMobileViewport ? Math.min(iterationsPoisson, 12) : iterationsPoisson;
    const effViscous = isMobileViewport ? Math.min(iterationsViscous, 12) : iterationsViscous;

    const fboSize = new THREE.Vector2();
    const cellScale = new THREE.Vector2();
    const boundarySpace = new THREE.Vector2();
    const calcSize = () => {
      const w = Math.max(1, Math.round(effectiveRes * common.width));
      const h = Math.max(1, Math.round(effectiveRes * common.height));
      cellScale.set(1 / w, 1 / h);
      fboSize.set(w, h);
    };
    calcSize();

    const rtType = getRenderTargetType();
    const rtOpts = {
      type: rtType,
      depthBuffer: false,
      stencilBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
    };

    const fbos = {
      vel_0: new THREE.WebGLRenderTarget(fboSize.x, fboSize.y, rtOpts),
      vel_1: new THREE.WebGLRenderTarget(fboSize.x, fboSize.y, rtOpts),
      vel_viscous0: new THREE.WebGLRenderTarget(fboSize.x, fboSize.y, rtOpts),
      vel_viscous1: new THREE.WebGLRenderTarget(fboSize.x, fboSize.y, rtOpts),
      div: new THREE.WebGLRenderTarget(fboSize.x, fboSize.y, rtOpts),
      pressure_0: new THREE.WebGLRenderTarget(fboSize.x, fboSize.y, rtOpts),
      pressure_1: new THREE.WebGLRenderTarget(fboSize.x, fboSize.y, rtOpts),
    };

    const disposables = [];
    const createPass = (materialProps, output) => {
      const scene = new THREE.Scene();
      const camera = new THREE.Camera();
      const material = new THREE.RawShaderMaterial(materialProps);
      const geometry = new THREE.PlaneGeometry(2, 2);
      scene.add(new THREE.Mesh(geometry, material));
      disposables.push(material, geometry);
      return { scene, camera, material, uniforms: material.uniforms, output };
    };

    const renderPass = (pass, target = pass.output) => {
      common.renderer.setRenderTarget(target || null);
      common.renderer.render(pass.scene, pass.camera);
      common.renderer.setRenderTarget(null);
    };

    const advectionPass = createPass(
      {
        vertexShader: faceVert,
        fragmentShader: advectionFrag,
        uniforms: {
          boundarySpace: { value: cellScale },
          px: { value: cellScale },
          fboSize: { value: fboSize },
          velocity: { value: fbos.vel_0.texture },
          dt: { value: dt },
          isBFECC: { value: BFECC },
        },
      },
      fbos.vel_1
    );

    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(
        new Float32Array([-1, -1, 0, -1, 1, 0, -1, 1, 0, 1, 1, 0, 1, 1, 0, 1, -1, 0, 1, -1, 0, -1, -1, 0]),
        3
      )
    );
    const bMat = new THREE.RawShaderMaterial({
      vertexShader: lineVert,
      fragmentShader: advectionFrag,
      uniforms: advectionPass.uniforms,
    });
    const bLine = new THREE.LineSegments(bGeo, bMat);
    advectionPass.scene.add(bLine);
    disposables.push(bGeo, bMat);

    const forceScene = new THREE.Scene();
    const forceCam = new THREE.Camera();
    const forceGeo = new THREE.PlaneGeometry(1, 1);
    const forceMat = new THREE.RawShaderMaterial({
      vertexShader: mouseVert,
      fragmentShader: externalForceFrag,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        px: { value: cellScale },
        force: { value: new THREE.Vector2(0, 0) },
        center: { value: new THREE.Vector2(0, 0) },
        scale: { value: new THREE.Vector2(cursorSize, cursorSize) },
      },
    });
    forceScene.add(new THREE.Mesh(forceGeo, forceMat));
    disposables.push(forceGeo, forceMat);

    const viscousPass = createPass(
      {
        vertexShader: faceVert,
        fragmentShader: viscousFrag,
        uniforms: {
          boundarySpace: { value: boundarySpace },
          velocity: { value: fbos.vel_1.texture },
          velocity_new: { value: fbos.vel_viscous0.texture },
          v: { value: viscous },
          px: { value: cellScale },
          dt: { value: dt },
        },
      },
      fbos.vel_viscous1
    );

    const divPass = createPass(
      {
        vertexShader: faceVert,
        fragmentShader: divergenceFrag,
        uniforms: {
          boundarySpace: { value: boundarySpace },
          velocity: { value: fbos.vel_viscous0.texture },
          px: { value: cellScale },
          dt: { value: dt },
        },
      },
      fbos.div
    );

    const poissonPass = createPass(
      {
        vertexShader: faceVert,
        fragmentShader: poissonFrag,
        uniforms: {
          boundarySpace: { value: boundarySpace },
          pressure: { value: fbos.pressure_0.texture },
          divergence: { value: fbos.div.texture },
          px: { value: cellScale },
        },
      },
      fbos.pressure_1
    );

    const pressurePass = createPass(
      {
        vertexShader: faceVert,
        fragmentShader: pressureFrag,
        uniforms: {
          boundarySpace: { value: boundarySpace },
          pressure: { value: fbos.pressure_0.texture },
          velocity: { value: fbos.vel_viscous0.texture },
          px: { value: cellScale },
          dt: { value: dt },
        },
      },
      fbos.vel_0
    );

    const outPass = createPass(
      {
        vertexShader: faceVert,
        fragmentShader: colorFrag,
        transparent: true,
        depthWrite: false,
        uniforms: {
          velocity: { value: fbos.vel_0.texture },
          boundarySpace: { value: new THREE.Vector2() },
          palette: { value: paletteTex },
          bgColor: { value: bgVec4 },
        },
      },
      null
    );

    let running = false;
    const step = () => {
      if (!running || disposed) return;
      autoDriver.update();
      mouse.update();
      common.update();

      boundarySpace.copy(isBounce ? new THREE.Vector2(0, 0) : cellScale);
      advectionPass.uniforms.dt.value = dt;
      advectionPass.uniforms.isBFECC.value = BFECC;
      bLine.visible = isBounce;
      renderPass(advectionPass);

      forceMat.uniforms.force.value.set(
        (mouse.diff.x / 2) * mouseForce,
        (mouse.diff.y / 2) * mouseForce
      );
      forceMat.uniforms.center.value.set(mouse.coords.x, mouse.coords.y);
      forceMat.uniforms.scale.value.set(cursorSize, cursorSize);
      common.renderer.setRenderTarget(fbos.vel_1);
      common.renderer.render(forceScene, forceCam);
      common.renderer.setRenderTarget(null);

      let velTarget = fbos.vel_1;
      if (isViscous) {
        for (let i = 0; i < effViscous; i++) {
          const inp = i % 2 === 0 ? fbos.vel_viscous0 : fbos.vel_viscous1;
          const out = i % 2 === 0 ? fbos.vel_viscous1 : fbos.vel_viscous0;
          viscousPass.uniforms.velocity_new.value = inp.texture;
          renderPass(viscousPass, out);
        }
        velTarget = effViscous % 2 === 0 ? fbos.vel_viscous0 : fbos.vel_viscous1;
      }

      divPass.uniforms.velocity.value = velTarget.texture;
      renderPass(divPass);

      for (let i = 0; i < effPoisson; i++) {
        const pIn = i % 2 === 0 ? fbos.pressure_0 : fbos.pressure_1;
        const pOut = i % 2 === 0 ? fbos.pressure_1 : fbos.pressure_0;
        poissonPass.uniforms.pressure.value = pIn.texture;
        renderPass(poissonPass, pOut);
      }
      const pFinal = effPoisson % 2 === 0 ? fbos.pressure_0 : fbos.pressure_1;

      pressurePass.uniforms.velocity.value = velTarget.texture;
      pressurePass.uniforms.pressure.value = pFinal.texture;
      renderPass(pressurePass);

      renderPass(outPass, null);
      rafId = requestAnimationFrame(step);
    };

    const start = () => {
      if (!running && !disposed) {
        running = true;
        rafId = requestAnimationFrame(step);
      }
    };

    const pause = () => {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const handleResize = () => {
      common.resize();
      calcSize();
      Object.values(fbos).forEach((rt) => rt.setSize(fboSize.x, fboSize.y));
    };

    const onVisibility = () => {
      if (document.hidden) pause();
      else if (isVisibleRef.current) start();
    };

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? false;
        isVisibleRef.current = visible;
        if (visible && !document.hidden) start();
        else pause();
      },
      { threshold: 0.08 }
    );
    io.observe(container);

    const ro = new ResizeObserver(() => {
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(handleResize);
    });
    ro.observe(container);

    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', onVisibility);
    start();

    return () => {
      disposed = true;
      pause();
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      if (mouse.timer) window.clearTimeout(mouse.timer);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      Object.values(fbos).forEach((rt) => rt.dispose());
      disposables.forEach((d) => d.dispose());
      paletteTex.dispose();
      if (common.renderer) {
        const dom = common.renderer.domElement;
        if (dom.parentNode) dom.parentNode.removeChild(dom);
        common.renderer.dispose();
      }
    };
  }, [
    colors,
    mouseForce,
    cursorSize,
    isViscous,
    viscous,
    iterationsViscous,
    iterationsPoisson,
    dt,
    BFECC,
    resolution,
    isBounce,
    autoDemo,
    autoSpeed,
    autoIntensity,
    takeoverDuration,
    autoResumeDelay,
    autoRampDuration,
  ]);

  return (
    <div
      ref={mountRef}
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        pointerEvents: 'none',
        touchAction: 'none',
        ...style,
      }}
      aria-hidden="true"
    />
  );
}

export default LiquidEther;
