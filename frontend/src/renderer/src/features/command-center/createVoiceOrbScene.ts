import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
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
  const camera = new PerspectiveCamera(36, 1, 0.1, 30)
  camera.position.z = 3.42

  const geometry = new BufferGeometry()
  const positions = []
  const pointCount = 5600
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
        float light = max(0.0, dot(normal, normalize(vec3(-0.34, 0.48, 0.88))));
        float bandOffset = normal.y - (.24 * sin(4.0 * normal.x + .9 * uTime) + .31 * normal.x);
        float band = exp(-85.0 * bandOffset * bandOffset) * smoothstep(-.15, .6, normal.z);
        float wave = sin(9.0 * position.y + 4.0 * position.x + 2.0 * uTime);
        float ripple = sin(7.0 * position.z - 8.0 * position.x + 1.4 * uTime);
        vec3 p = position * (1.0 + .014 * wave + (.013 + .028 * uEnergy) * ripple);
        vec4 view = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * view;
        gl_PointSize = max(1.0, (1.0 + .8 * light + 1.2 * band) * uPixelScale * 3.2 / -view.z);
        vLight = .36 + .55 * light + .48 * band;
        vOpacity = min(1.0, mix(.05, .76, smoothstep(-.2, .87, normal.z)) + .48 * band);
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
  scene.add(particles)

  return {
    resize(width: number, height: number, pixelRatio: number) {
      const ratio = Math.min(pixelRatio, 2)
      renderer.setPixelRatio(ratio)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      material.uniforms.uPixelScale.value = ratio * MathUtils.clamp(height / 265, .65, 1.65)
    },
    draw({ seconds, active, pointerX, pointerY }: OrbFrame) {
      const targetEnergy = active ? .73 + .22 * Math.sin(seconds * 6) : 0
      material.uniforms.uEnergy.value = targetEnergy
      material.uniforms.uTime.value = seconds
      particles.rotation.x = -0.13 + pointerY * 0.32
      particles.rotation.y = seconds * .23 + pointerX * .37
      renderer.render(scene, camera)
    },
    dispose() {
      geometry.dispose()
      material.dispose()
      renderer.dispose()
    },
  }
}
