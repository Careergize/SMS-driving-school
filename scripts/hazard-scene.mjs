// Original illustrated road scenes used to author the bundled practice videos.
export function drawHazardScene(ctx, t, kind) {
  const w = 960, h = 540
  ctx.fillStyle = '#c7e0ec'; ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#93ad80'; ctx.fillRect(0, 220, w, 320)
  for (let i = 0; i < 7; i++) {
    const x = i * 164 - 20
    ctx.fillStyle = i % 2 ? '#d3bc9d' : '#e9d7bb'; ctx.fillRect(x, 130, 125, 110)
    ctx.fillStyle = '#7d7b70'; ctx.beginPath(); ctx.moveTo(x - 10, 130); ctx.lineTo(x + 60, 90); ctx.lineTo(x + 135, 130); ctx.fill()
    ctx.fillStyle = '#6d8b99'; ctx.fillRect(x + 20, 155, 25, 30); ctx.fillRect(x + 75, 155, 25, 30)
    ctx.fillStyle = '#677767'; ctx.fillRect(x + 55, 195, 25, 45)
  }
  ctx.fillStyle = '#bdc2ba'; ctx.beginPath(); ctx.moveTo(365, 230); ctx.lineTo(595, 230); ctx.lineTo(925, 540); ctx.lineTo(35, 540); ctx.fill()
  ctx.fillStyle = '#575e64'; ctx.beginPath(); ctx.moveTo(395, 230); ctx.lineTo(565, 230); ctx.lineTo(850, 540); ctx.lineTo(110, 540); ctx.fill()
  ctx.strokeStyle = '#f9efcb'; ctx.lineWidth = 4
  const offset = t % 1.8 / 1.8
  for (let i = 0; i < 6; i++) {
    const p = ((i / 6 + offset / 6) % 1) ** 1.8
    const y = 240 + p * 300
    ctx.beginPath(); ctx.moveTo(480, y); ctx.lineTo(480, y + 10 + p * 30); ctx.stroke()
  }
  function car(x, y, scale, color, braking = false) {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale)
    ctx.fillStyle = '#282d31'; ctx.fillRect(-43, 9, 15, 21); ctx.fillRect(28, 9, 15, 21)
    ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(-42, -35, 84, 60, 10); ctx.fill()
    ctx.fillStyle = '#b9d5df'; ctx.fillRect(-29, -28, 58, 20)
    ctx.fillStyle = braking ? '#ff2828' : '#85433e'; ctx.fillRect(-35, 7, 16, 9); ctx.fillRect(19, 7, 16, 9)
    if (braking) { ctx.shadowColor = 'red'; ctx.shadowBlur = 15; ctx.fillRect(-35, 7, 16, 9); ctx.fillRect(19, 7, 16, 9) }
    ctx.restore()
  }
  if (kind === 'pedestrian') {
    car(590, 358, 1.1, '#d8d9cd')
    const step = Math.min(1, Math.max(0, (t - 7) / 5))
    const x = 277 + step * 175, y = 357 + step * 18
    ctx.strokeStyle = '#26384d'; ctx.lineWidth = 7; ctx.lineCap = 'round'
    const leg = t >= 7 && t < 12 ? Math.sin(t * 8) * 9 : 6
    ctx.beginPath(); ctx.moveTo(x, y - 22); ctx.lineTo(x - 9 + leg, y + 3); ctx.moveTo(x, y - 22); ctx.lineTo(x + 9 - leg, y + 3); ctx.stroke()
    ctx.strokeStyle = '#be503c'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(x, y - 52); ctx.lineTo(x, y - 23); ctx.stroke()
    ctx.strokeStyle = '#d8a47d'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 7, y - 46); ctx.lineTo(x - 17, y - 25); ctx.moveTo(x + 7, y - 46); ctx.lineTo(x + 15, y - 27); ctx.stroke()
    ctx.fillStyle = '#d8a47d'; ctx.beginPath(); ctx.arc(x, y - 68, 10, 0, Math.PI * 2); ctx.fill()
  } else {
    ctx.fillStyle = '#575e64'; ctx.beginPath(); ctx.moveTo(0, 285); ctx.lineTo(355, 285); ctx.lineTo(400, 335); ctx.lineTo(0, 365); ctx.fill()
    const pull = Math.min(1, Math.max(0, (t - 5) / 5))
    car(270 + pull * 150, 305 + pull * 20, .8, '#d49a49')
    const braking = t >= 15
    car(430, 382 + (braking ? Math.min(1, (t - 15) / 5) * 20 : 0), 1.15, '#638ca3', braking)
  }
  // Dashboard foreground makes the driver's viewpoint explicit.
  ctx.fillStyle = '#26343d'; ctx.beginPath(); ctx.ellipse(480, 601, 610, 100, 0, Math.PI, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#ffffffd9'; ctx.fillRect(18, 18, 247, 35)
  ctx.fillStyle = '#26343d'; ctx.font = 'bold 13px Arial'; ctx.fillText('SMS • ANIMATED ROAD SIMULATION', 29, 40)
}
