import assert from 'node:assert'
import { CATEGORIES, CRISIS_TEMPLATES, MID_YEAR_EVENTS, PROGRAM_TYPES, PROJECT_TEMPLATES } from '../src/data.ts'

assert.ok(CATEGORIES.length >= 5, 'at least 5 categories')
for (const c of CATEGORIES) {
  assert.ok(c.id && c.name && c.dept, `category ${c.id} complete`)
}

assert.ok(PROJECT_TEMPLATES.length >= 10, 'at least 10 project templates')
for (const p of PROJECT_TEMPLATES) {
  assert.ok(p.baseCost[0] <= p.baseCost[1], `${p.id} cost range ordered`)
  assert.ok(p.baseBuildTurns[0] <= p.baseBuildTurns[1], `${p.id} turns range ordered`)
  assert.ok(p.controls.length >= 1, `${p.id} has controls`)
}

assert.strictEqual(CRISIS_TEMPLATES.length, 6, 'six crisis slots')
for (const c of CRISIS_TEMPLATES) {
  assert.ok(c.choices.length >= 4, `${c.title} has 4+ choices`)
}

assert.ok(MID_YEAR_EVENTS.length >= 8, 'at least 8 mid-year events')

assert.strictEqual(PROGRAM_TYPES.length, 6, 'six program types')
for (const p of PROGRAM_TYPES) {
  assert.ok(p.unitCost > 0, `${p.id} has positive unit cost`)
  assert.ok(p.operatingPerYear > 0, `${p.id} has positive operating cost`)
  assert.ok(p.issueMatch.length > 0, `${p.id} matches at least one issue`)
}

console.log('data smoke: PASS')
