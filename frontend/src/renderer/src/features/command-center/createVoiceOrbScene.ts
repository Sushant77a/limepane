import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  MathUtils,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three'

type OrbFrame = {
  seconds: number
  active: boolean
  pointerX: number
  pointerY: number
}

export function createVoiceOrbScene(canvas: HTMLCanvasElement, silver: string, lime: string) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setClearColor(0, 0)
  const scene = new Scene()
  const camera = new PerspectiveCamera(36, 4 / 3, 0.1, 30)
  camera.position.z = 5.85
  const core = new Group()
  const orbits = new Group()
  scene.add(core, orbits)

  const geometry = new BufferGeometry()
  const positions = []
  const pointCount = 2400
  const goldenAngle = Math.PI * (3 - Math.sqrt(5))
  for (let index = 0; index < pointCount; index++) {
    const y = 1 - 2 * (index + 0.5) / pointCount
    const radius = Math.sqrt(1 - y * y)
    const angle = index * goldenAngle
    positions.push(radius * Math.cos(angle), y, radius * Math.sin(angle))
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))

  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uEnergy: { value: 0 },
      uPixelScale: { value: 1 },
      uSilver: { value: new Color(silver) },
      uLime: { value: new Color(lime) },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uEnergy;
      uniform float uPixelScale;
      varying float vOpacity;
      varying float vLight;
      varying float vAccent;

      void main() {
        vec3 normal = normalize(mat3(modelViewMatrix) * position);
        float light = max(0.0, dot(normal, normalize(vec3(-0.38, 0.56, 0.88))));
        float wave = sin(9.0 * position.y + 4.0 * position.x + 2.0 * uTime);
        float ripple = sin(7.0 * position.z - 8.0 * position.x + 1.4 * uTime);
        vec3 p = position * (1.0 + .034 * wave + (.027 + .045 * uEnergy) * ripple);
        vec4 view = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * view;
        gl_PointSize = max(1.0, (1.55 + 1.65 * light) * uPixelScale * 5.8 / -view.z);
        vLight = .34 + .66 * light;
        vOpacity = mix(.07, .92, smoothstep(-.3, .84, normal.z));
        vAccent = uEnergy * smoothstep(.12, .94, wave) * .68;
      }
    `,
    fragmentShader: `
      uniform vec3 uSilver;
      uniform vec3 uLime;
      varying float vOpacity;
      varying float vLight;
      varying float vAccent;

      void main() {
        float distanceFromCenter = length(gl_PointCoord - vec2(.5));
        float dotAlpha = 1.0 - smoothstep(.18, .5, distanceFromCenter);
        vec3 color = mix(uSilver * vLight, uLime, vAccent);
        gl_FragColor = vec4(color, dotAlpha * vOpacity);
        #include <colorspace_fragment>
      }
    `,
  })
  const particles = new Points(geometry, material)
  core.add(particles)

  function addOrbit(radius: number, tilt: number, roll: number, start: number, sweep: number, opacity: number, color: string) {
    const vertices = []
    for (let step = 0; step <= 120; step++) {
      const angle = start + sweep * step / 120
      vertices.push(Math.cos(angle) * radius, Math.sin(angle) * radius, 0)
    }
    const path = new BufferGeometry()
    path.setAttribute('position', new Float32BufferAttribute(vertices, 3))
    const line = new Line(path, new LineBasicMaterial({ color, opacity, transparent: true, depthWrite: false }))
    line.rotation.set(tilt, 0, roll)
    orbits.add(line)
    return line
  }

  const fullCircle = Math.PI * 2
  const lines = [
    addOrbit(1.6, .18, 0, 0, fullCircle, .15, silver),
    addOrbit(1.53, .88, -.57, 0, fullCircle, .2, silver),
    addOrbit(1.45, -.84, .61, 0, fullCircle, .13, silver),
    addOrbit(1.64, .18, 0, .35, .92, .49, silver),
    addOrbit(1.5, .73, -.57, 2.1, 1.2, .27, lime),
  ]
  const accent = lines[4].material

  return {
    resize(width: number, height: number, pixelRatio: number) {
      const ratio = Math.min(pixelRatio, 2)
      renderer.setPixelRatio(ratio)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      material.uniforms.uPixelScale.value = ratio * MathUtils.clamp(height / 390, .65, 1.65)
    },
    draw({ seconds, active, pointerX, pointerY }: OrbFrame) {
      const targetEnergy = active ? .73 + .22 * Math.sin(seconds * 6) : 0
      material.uniforms.uEnergy.value = targetEnergy
      material.uniforms.uTime.value = seconds
      core.rotation.x = -0.13 + pointerY * 0.32
      core.rotation.y = seconds * .23 + pointerX * .37
      orbits.rotation.x = pointerY * .18
      orbits.rotation.y = pointerX * .2
      orbits.rotation.z = seconds * -.11
      accent.opacity = active ? .83 : .27
      renderer.render(scene, camera)
    },
    dispose() {
      geometry.dispose()
      material.dispose()
      for (const line of lines) {
        line.geometry.dispose()
        line.material.dispose()
      }
      renderer.dispose()
    },
  }
}
