import test from 'node:test'
import assert from 'node:assert/strict'
import { hazardClips, youtubeHazardClip, practicePassPercent, scoreClip } from './public/hazard-data.mjs'

test('hazard windows score from five to one; early and late clicks miss', () => {
  const clip = hazardClips[0]
  for (let i = 0; i < 5; i++) assert.equal(scoreClip(clip, [7 + i + .1]).score, 5 - i)
  assert.equal(scoreClip(clip, [0, 6.99, 12, 17]).score, 0)
  assert.equal(scoreClip(clip, [7]).score, 5)
  assert.equal(scoreClip(clip, []).score, 0)
})
test('multiple clicks count each hazard only once', () => {
  assert.equal(scoreClip(hazardClips[0], [7.1, 7.7, 8.4]).score, 5)
  const two = scoreClip(hazardClips[1], [5.4, 6.1, 15.3, 16.5])
  assert.equal(two.score, 10)
  assert.equal(two.hazards.filter(h => h.points).length, 2)
  assert.equal(scoreClip(hazardClips[1], [5.4]).score, 5)
})
test('rapid, rhythmic and excessive clicking invalidate the whole clip', () => {
  for (const clicks of [[7, 7.1, 7.2, 7.3, 7.4, 7.5], [2, 3, 4, 5, 6, 7], Array.from({ length: 25 }, (_, i) => i * .7)]) {
    const result = scoreClip(hazardClips[0], clicks)
    assert.ok(result.invalidReason)
    assert.equal(result.score, 0)
  }
  assert.equal(scoreClip(hazardClips[0], [2, 4.3, 7.2, 7.8, 11.7]).invalidReason, '')
})
test('malformed times cannot award points; configured media and windows agree', () => {
  assert.equal(scoreClip(hazardClips[0], [NaN, Infinity, -1, 999]).score, 0)
  for (const clip of hazardClips) {
    let previousEnd = 0
    for (const hazard of clip.hazards) {
      assert.ok(hazard.start >= previousEnd && hazard.end > hazard.start && hazard.end < clip.duration)
      previousEnd = hazard.end
    }
  }
  assert.equal(Math.ceil(15 * practicePassPercent / 100), 9)
})

test('Test 2 uses the supplied video and scores its guided hazard independently', () => {
  assert.equal(youtubeHazardClip.youtubeId, 'SdQRkmdhwJs')
  assert.equal(hazardClips.length, 2, 'Test 1 retains both animated clips')
  assert.equal(scoreClip(youtubeHazardClip, []).score, 0)
  assert.equal(scoreClip(youtubeHazardClip, [63.9, 69]).score, 0)
  for (let i = 0; i < 5; i++) assert.equal(scoreClip(youtubeHazardClip, [64 + i + .1]).score, 5 - i)
  assert.equal(scoreClip(youtubeHazardClip, [64.1, 64.6, 65.4]).score, 5)
  assert.equal(scoreClip(youtubeHazardClip, [64.1,64.2,64.3,64.4,64.5,64.6]).score, 0)
  assert.equal(Math.ceil(scoreClip(youtubeHazardClip, []).maximum * practicePassPercent / 100), 3)
})
