import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkBrief } from './checker.js'
const cfg = { frame: [1400, 0, 900, 1050], regions: [{ name: 'woman', box: [1552, 456, 208, 550], z: 70 }] }
const sq = (o) => ({ type: 'rectangle', x: 1500, y: 100, width: 50, height: 50, z: 50, ...o })
test('valid shape passes', () => assert.equal(checkBrief(1, [sq()], cfg).ok, true))
test('outside frame rejected', () => assert.match(checkBrief(1, [sq({ x: 1380 })], cfg).errors[0], /outside the frame/))
test('missing z rejected', () => assert.match(checkBrief(1, [sq({ z: undefined })], cfg).errors[0], /missing numeric z/))
test('round-2 haze in front of her rejected', () => {
  const r = checkBrief(2, [sq({ x: 1400, y: 640, width: 900, height: 80, z: 80 })], cfg)
  assert.equal(r.ok, false); assert.match(r.errors[0], /would cover "woman"/)
})
test('same haze behind her (z 35) passes', () => assert.equal(checkBrief(2, [sq({ x: 1400, y: 640, width: 900, height: 80, z: 35 })], cfg).ok, true))
test('declared cover passes', () => assert.equal(checkBrief(3, [sq({ x: 1552, y: 456, width: 208, height: 300, z: 80, covers: ['woman'] })], cfg).ok, true))
test('own part passes', () => assert.equal(checkBrief(3, [sq({ x: 1589, y: 598, width: 90, height: 130, z: 72, part: 'woman' })], cfg).ok, true))
test('river strip (round 8) in front of her legs rejected', () => {
  const r = checkBrief(8, [sq({ x: 1400, y: 772, width: 900, height: 26, z: 75 })], cfg)
  assert.equal(r.ok, false)
})
test('line bbox uses points', () => assert.equal(checkBrief(1, [{ type: 'line', x: 2290, y: 10, points: [[0, 0], [20, 0]], z: 50 }], cfg).ok, false))
test('commands skip shape rules', () => assert.equal(checkBrief(1, [{ type: 'view', x: 0, y: 0, w: 1, h: 1 }], cfg).ok, true))
test('missing x rejected (NaN hole from run 2)', () => assert.match(checkBrief(1, [{ type: 'rectangle', y: 10, width: 5, height: 5, z: 50 }], cfg).errors[0], /non-numeric x/))
test('line without points rejected', () => assert.match(checkBrief(1, [{ type: 'line', x: 1500, y: 10, z: 50 }], cfg).errors[0], /needs points/))
test('absolute-point line (x 0) measured at its real place', () => assert.equal(checkBrief(1, [{ type: 'line', x: 0, y: 0, points: [[1600, 1000], [1655, 1000]], z: 56 }], cfg).ok, true))
