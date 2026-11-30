export function drawVoiceOrb(canvas: HTMLCanvasElement, color: string, angle: number, energy: number) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width, height } = canvas
  const scale = Math.min(width, height) / 268
  ctx.clearRect(0, 0, width, height)
  ctx.save()
  ctx.translate(width / 2, height / 2)
  ctx.scale(scale, scale)
  ctx.fillStyle = color
  for (let ring = 1; ring < 29; ring++) {
    const latitude = (ring / 29 - .5) * Math.PI
    for (let dot = 0; dot < 62; dot++) {
      const longitude = dot * Math.PI / 31 + ring * .09 + angle
      const ripple = Math.cos(longitude * 5 + latitude * 8 + angle * 2) * (2 + energy * 4)
      const radius = 116 + ripple
      const x = radius * Math.cos(latitude) * Math.cos(longitude)
      const y = radius * Math.sin(latitude)
      const z = radius * Math.cos(latitude) * Math.sin(longitude)
      const perspective = 1 + z / 580
      const depth = (z + 130) / 260
      const screenY = y * .98 + z * .18
      const bandCenter = 25 * Math.sin(x / 35 + angle) - .3 * x
      const band = Math.exp(-Math.pow((screenY - bandCenter) / 13, 2)) * depth
      ctx.globalAlpha = Math.min(1, .04 + depth * .58 + band * .58)
      ctx.beginPath()
      ctx.arc(x * perspective, screenY * perspective, .45 + depth * .8 + band * .65, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}
