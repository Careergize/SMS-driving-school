// Original SMS animated practice clips. Windows are in seconds of media time.
// Replace/add clips only after an instructor has reviewed their hazard windows.
export const practicePassPercent = 60
// Guided replay from the supplied DVSA tutorial. This is an SMS practice
// window aligned to the visible countdown, not an official DVSA score.
export const youtubeHazardClip = {
  id: 'dvsa-guided', title: 'Test 2 — Guided road hazard', youtubeId: 'SdQRkmdhwJs',
  start: 39, duration: 72,
  hazards: [{ id: 'left-emerging', start: 64, end: 69, label: 'Vehicle emerging from the left', explanation: 'The vehicle on the left begins to move into the road. Ease off, watch its movement and be ready to slow down. The tutorial highlights this developing hazard in red.' }],
}
export const hazardClips = [
  { id: 'pedestrian', title: 'Residential street', src: '/hazard-clips/pedestrian.webm', duration: 18,
    hazards: [{ id: 'crossing', start: 7, end: 12, label: 'Pedestrian enters the road', explanation: 'The pedestrian starts moving from the pavement into your path. Slow down and be ready to stop.' }] },
  { id: 'junction', title: 'Junction and traffic ahead', src: '/hazard-clips/junction.webm', duration: 24,
    hazards: [
      { id: 'joining', start: 5, end: 10, label: 'Vehicle pulls out from the side road', explanation: 'The vehicle moves beyond the junction edge towards your lane. Reduce speed and create space.' },
      { id: 'braking', start: 15, end: 20, label: 'Vehicle ahead brakes', explanation: 'Brake lights illuminate as the vehicle ahead slows. Ease off and maintain a safe following distance.' },
    ] },
]

export function invalidClickPattern(clicks) {
  if (clicks.length > 24) return 'Too many clicks in one clip.'
  for (let i = 5; i < clicks.length; i++) {
    if (clicks[i] - clicks[i - 5] < 2) return 'Continuous rapid clicking detected.'
    const gaps = clicks.slice(i - 5, i + 1).slice(1).map((time, j) => time - clicks[i - 5 + j])
    if (gaps.every(gap => gap >= 0.25 && gap <= 2) && Math.max(...gaps) - Math.min(...gaps) < 0.12) return 'Regular repeated clicking detected.'
  }
  return ''
}

export function scoreClip(clip, clicks) {
  const valid = clicks.filter(time => Number.isFinite(time) && time >= 0 && time <= clip.duration).sort((a, b) => a - b)
  const invalidReason = invalidClickPattern(valid)
  const hazards = clip.hazards.map(hazard => {
    const hit = valid.find(time => time >= hazard.start && time < hazard.end)
    const points = hit === undefined || invalidReason ? 0 : Math.max(1, 5 - Math.floor((hit - hazard.start) / ((hazard.end - hazard.start) / 5)))
    return { ...hazard, hit, points }
  })
  return { clipId: clip.id, clicks: valid, invalidReason, hazards, score: hazards.reduce((total, hazard) => total + hazard.points, 0), maximum: hazards.length * 5 }
}
