export function drawVoiceOrb(canvas: HTMLCanvasElement, color: string, angle: number, energy: number): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.scale(width / 720, height / 540);
  ctx.translate(360, 264);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  for (const [radius, opacity] of [[238,.15],[220,.33],[188,.18],[150,.32],[121,.12]]) {
    ctx.globalAlpha = opacity;
    ctx.lineWidth = radius === 220 ? 1.5 : 1;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let tick = 0; tick < 96; tick++) {
    const a = tick * Math.PI / 48;
    const inner = tick % 8 === 0 ? 224 : 231;
    ctx.globalAlpha = tick % 8 === 0 ? .6 : .21;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * 238, Math.sin(a) * 238);
    ctx.stroke();
  }
  ctx.lineWidth = 3;
  for (const [radius, start, length, opacity] of [[220,-2.8,.44,.85],[220,.38,.68,.9],[188,1.85,.5,.64],[188,-1.44,.73,.62],[150,-.27,.52,.79]]) {
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.arc(0, 0, radius, start + angle * .26, start + length + angle * .26);
    ctx.stroke();
  }
  ctx.globalAlpha = .18;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-294, 0);
  ctx.lineTo(-250, 0);
  ctx.moveTo(250, 0);
  ctx.lineTo(294, 0);
  ctx.stroke();

  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 158);
  glow.addColorStop(0, color);
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.globalAlpha = .18 + energy * .21;
  ctx.fillRect(-158, -158, 316, 316);
  ctx.fillStyle = color;
  for (let ring = 1; ring < 29; ring++) {
    const latitude = (ring / 29 - .5) * Math.PI;
    for (let dot = 0; dot < 62; dot++) {
      const longitude = dot * Math.PI / 31 + ring * .09 + angle;
      const ripple = Math.cos(longitude * 5 + latitude * 8 + angle * 2) * (7 + energy * 12);
      const radius = 116 + ripple;
      const x = radius * Math.cos(latitude) * Math.cos(longitude);
      const y = radius * Math.sin(latitude);
      const z = radius * Math.cos(latitude) * Math.sin(longitude);
      const scale = 1 + z / 580;
      const depth = (z + 130) / 260;
      ctx.globalAlpha = Math.max(.07, Math.min(.95, .12 + depth * .72 + ripple * .016));
      ctx.beginPath();
      ctx.arc(x * scale, (y * .92 + z * .37) * scale, .8 + depth * 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
