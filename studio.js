// Estúdio: ambiente de reflexos, luzes, piso com reflexo e cenário retrofuturista.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

export const FLOORS = {
  acetinado: { label: 'Branco acetinado', color: '#d9d3e0', rough: 0.55, reflect: 0.16, blur: 2.6 },
  brilhante: { label: 'Branco brilhante', color: '#e8e4ee', rough: 0.2, reflect: 0.38, blur: 1 },
  cinza: { label: 'Cinza sofisticado', color: '#77727f', rough: 0.45, reflect: 0.22, blur: 2 },
  espelhado: { label: 'Preto espelhado', color: '#0d0a14', rough: 0.15, reflect: 0.5, blur: 0.5 },
};
export const LIGHTS = {
  estudio: { label: 'Estúdio', key: ['#fff0e2', 2.9], fill: ['#ffe6e0', 1.1], rimL: ['#ffc4de', 1.2], rimR: ['#d9ecff', 0.9], env: 0.62, bg: ['#3a2358', '#130c22'] },
  dourada: { label: 'Hora dourada', key: ['#ffd3a1', 2.9], fill: ['#ffc9d8', 0.6], rimL: ['#ffb05c', 3.4], rimR: ['#ff8fb8', 1.6], env: 0.5, bg: ['#6a3350', '#1d0f22'] },
  neon: { label: 'Neon 80s', key: ['#ffe9f5', 1.7], fill: ['#b9a6ff', 0.7], rimL: ['#ff4fa3', 6], rimR: ['#35ddf2', 6], env: 0.4, bg: ['#3b1466', '#0a0618'] },
  dia: { label: 'Luz do dia', key: ['#ffffff', 2.9], fill: ['#eaf2ff', 1.2], rimL: ['#ffffff', 1], rimR: ['#ffffff', 1], env: 0.85, bg: ['#8f84ad', '#3a3052'] },
};

const shader = {
  name: 'PisoReflexivo',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, strength: { value: 0.2 }, blur: { value: 1 } },
  vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vP;
    void main(){ vUv = textureMatrix * vec4(position,1.); vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float strength, blur; varying vec4 vUv; varying vec3 vP;
    void main(){ vec2 uv = vUv.xy / vUv.w; vec3 c = vec3(0.); float w = 0.;
      for(int x=-2;x<=2;x++) for(int y=-2;y<=2;y++){ float k = exp(-float(x*x+y*y)*.28); c += texture2D(tDiffuse, uv + vec2(x,y)*blur*.0022).rgb*k; w += k; }
      gl_FragColor = vec4(c/w, strength * smoothstep(2.6, .2, length(vP.xy)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export class Studio {
  constructor(scene, renderer, quality) {
    // Luzes e cenário acompanham a câmera: é a personagem que parece girar no estúdio
    this.rig = new THREE.Group(); scene.add(this.rig);
    this.scene = scene; this.renderer = renderer;
    this.buildEnvironment();
    const spot = (p, r = 0.6) => { const l = new THREE.SpotLight('#fff', 1, 0, r, 0.9, 0); l.position.set(...p); l.target.position.set(0, 1, 0); this.rig.add(l, l.target); return l; };
    this.key = spot([1.7, 3.1, 3.4]); this.fill = spot([-2.8, 1.8, 2.8]);
    this.rimL = spot([-2.4, 2.4, -2.4]); this.rimR = spot([2.6, 2.2, -2.2]);
    this.key.castShadow = true; this.key.shadow.mapSize.setScalar(quality.shadow);
    this.key.shadow.camera.near = 2; this.key.shadow.camera.far = 8; this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.012; this.key.shadow.radius = 5; this.key.shadow.intensity = 0.6;

    this.backdrop = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 a,b; varying vec3 p; void main(){ float g = smoothstep(.75,-.05,abs(p.y-.04)); float d = fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)/255.;
        gl_FragColor = vec4(mix(b,a,g)+d,1.);
        #include <colorspace_fragment>
      }`,
    }));
    scene.add(this.backdrop);

    this.floorMat = new THREE.MeshStandardMaterial({ transparent: true, envMapIntensity: 0.6 });
    this.floorMat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFp = position.xy;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFp;').replace('#include <opaque_fragment>', 'diffuseColor.a *= smoothstep(4.6, 1.2, length(vFp));\n#include <opaque_fragment>');
    };
    const floor = new THREE.Mesh(new THREE.CircleGeometry(4.6, 72), this.floorMat);
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    if (quality.reflect) {
      this.mirror = new Reflector(new THREE.CircleGeometry(2.6, 64), { textureWidth: quality.reflect, textureHeight: quality.reflect, shader, multisample: 0, clipBias: 0.001 });
      this.mirror.material.transparent = true; this.mirror.material.depthWrite = false;
      this.mirror.rotation.x = -Math.PI / 2; this.mirror.position.y = 0.002; scene.add(this.mirror);
    }
    this.buildProps();
  }

  buildEnvironment() {
    const s = new THREE.Scene(); s.background = new THREE.Color('#15101d');
    const panel = (c, i, p, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
    panel('#fff6ee', 7, [3, 3, 4], 3, 4); panel('#eaf0ff', 4, [-4.5, 1.5, 3], 2.2, 5); panel('#ffffff', 5, [0, 6, 0], 5, 5);
    panel('#ffb3d6', 2.2, [-4, 1, -4], 1.2, 6); panel('#bfe6f5', 2, [4, 1, -4], 1.2, 6); panel('#8a7f96', 0.8, [0, -4, 0], 10, 10);
    const pm = new THREE.PMREMGenerator(this.renderer); this.scene.environment = pm.fromScene(s, 0.03).texture; pm.dispose();
    s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  }

  buildProps() {
    const g = (this.props = new THREE.Group());
    const glow = (c, i = 1.5) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), toneMapped: false, transparent: true });
    const chrome = new THREE.MeshPhysicalMaterial({ color: '#cfc9e6', metalness: 1, roughness: 0.14, iridescence: 1, iridescenceIOR: 1.6, transparent: true }); // transparent: fica fora da refração do vidro
    const put = (geo, mat, p, r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); g.add(m); return m; };
    // Anel de luz com arco cromado atrás da personagem
    put(new THREE.TorusGeometry(1.28, 0.012, 12, 160), glow('#ff4fa3', 1.2), [0, 1.22, -2.1]);
    put(new THREE.TorusGeometry(1.36, 0.028, 16, 160), chrome, [0, 1.22, -2.14]);
    // Sol em faixas
    const sun = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 u; void main(){ float s = step(.5-u.y*.62, fract(u.y*11.)); vec3 c = mix(vec3(.85,.08,.42),vec3(1.,.55,.2),u.y); gl_FragColor=vec4(c, s*.3*smoothstep(0.,.3,u.y));\n#include <colorspace_fragment>\n}' });
    put(new THREE.CircleGeometry(1.16, 80), sun, [0, 1.22, -2.2]);
    put(new THREE.CylinderGeometry(0.1, 0.1, 2.5, 40), chrome, [-2.15, 1.25, -1.7]);
    put(new THREE.BoxGeometry(0.014, 2.5, 0.014), glow('#35ddf2', 1.1), [-1.92, 1.25, -1.62]);
    put(new THREE.BoxGeometry(0.014, 1.9, 0.014), glow('#8255e8', 1.5), [2.3, 0.95, -1.9]);
    const violet = new THREE.MeshPhysicalMaterial({ color: '#6a3fb4', roughness: 0.25, clearcoat: 1 });
    this.float = [
      put(new THREE.ConeGeometry(0.2, 0.36, 3), violet, [1.85, 1.95, -1.5], [0.3, 0.4, 0.5]),
      put(new THREE.TorusGeometry(0.16, 0.05, 20, 48), chrome, [-1.6, 2.25, -1.4], [0.8, 0.4, 0]),
      put(new THREE.SphereGeometry(0.11, 40, 32), chrome, [1.6, 0.11, -1.2]),
    ];
    const grid = new THREE.GridHelper(18, 36, '#8255e8', '#8255e8'); grid.material.transparent = true; grid.material.opacity = 0.13; grid.material.depthWrite = false; grid.position.set(0, -0.01, 0); g.add(grid);
    this.rig.add(g);
  }

  setFloor(id) {
    const f = FLOORS[id] ?? FLOORS.acetinado;
    this.floorMat.color.set(f.color); this.floorMat.roughness = f.rough;
    if (this.mirror) { this.mirror.material.uniforms.strength.value = f.reflect; this.mirror.material.uniforms.blur.value = f.blur; }
  }
  setLight(id) {
    const l = LIGHTS[id] ?? LIGHTS.estudio;
    for (const k of ['key', 'fill', 'rimL', 'rimR']) { this[k].color.set(l[k][0]); this[k].intensity = l[k][1]; }
    this.scene.environmentIntensity = l.env;
    this.backdrop.material.uniforms.a.value.set(l.bg[0]); this.backdrop.material.uniforms.b.value.set(l.bg[1]);
  }
  update(t, yaw = 0) { this.rig.rotation.y = yaw; this.float.slice(0, 2).forEach((m, i) => { m.rotation.y = t * 0.15 * (i + 1); m.position.y += Math.sin(t * 0.7 + i) * 0.0002; }); }
}
