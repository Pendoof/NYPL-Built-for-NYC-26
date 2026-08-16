import assert from 'node:assert'
import { BOROUGH_APPROVAL_INIT, ISSUES_BY_BOROUGH, PROJECT_TEMPLATES } from '../src/data.ts'
import { preferenceScore, rankAll, selectProjectPool } from '../src/preferences.ts'
import type { PrefState } from '../src/preferences.ts'

const state: PrefState = {
  issues: structuredClone(ISSUES_BY_BOROUGH) as PrefState['issues'],
  boroughApproval: { ...BOROUGH_APPROVAL_INIT },
  deptSatisfaction: {
    education: 50, police: 65, health: 58, housing: 52, transport: 62, sanitation: 68,
  },
}

const a = rankAll([], {
  queens: { schools: 0, hospitals: 0, transit: 0, water: 0, housing: 0, safety: 0 },
  brooklyn: { schools: 0, hospitals: 0, transit: 0, water: 0, housing: 0, safety: 0 },
  manhattan: { schools: 0, hospitals: 0, transit: 0, water: 0, housing: 0, safety: 0 },
  bronx: { schools: 0, hospitals: 0, transit: 0, water: 0, housing: 0, safety: 0 },
  statenisland: { schools: 0, hospitals: 0, transit: 0, water: 0, housing: 0, safety: 0 },
}, state)
const b = rankAll([], {
  queens: { schools: 0, hospitals: 0, transit: 0, water: 0, housing: 0, safety: 0 },
  brooklyn: { schools: 0, hospitals: 0, transit: 0, water: 0, housing: 0, safety: 0 },
  manhattan: { schools: 0, hospitals: 0, transit: 0, water: 0, housing: 0, safety: 0 },
  bronx: { schools: 0, hospitals: 0, transit: 0, water: 0, housing: 0, safety: 0 },
  statenisland: { schools: 0, hospitals: 0, transit: 0, water: 0, housing: 0, safety: 0 },
}, state)
assert.deepStrictEqual(a, b, 'same state -> identical ranking')
assert.ok(a.length >= 5 * 6, 'program recommendations exist per borough')

const severe: PrefState = structuredClone(state)
severe.issues.bronx[0].severity = 95
severe.issues.bronx[1].severity = 95
severe.issues.bronx[2].severity = 95
severe.issues.manhattan[0].severity = 10
severe.issues.manhattan[1].severity = 10
severe.issues.manhattan[2].severity = 10

const bxSchools = preferenceScore(
  { dept: 'education', borough: 'bronx', issueMatch: ['bx-schools'] },
  severe,
)
const mhTransit = preferenceScore(
  { dept: 'transport', borough: 'manhattan', issueMatch: ['mh-transit'] },
  severe,
)
assert.ok(bxSchools > mhTransit, 'severely affected borough scores higher')

const improved: PrefState = structuredClone(severe)
improved.issues.bronx[0].severity = 30
const bxBefore = preferenceScore({ dept: 'education', borough: 'bronx', issueMatch: ['bx-schools'] }, severe)
const bxAfter = preferenceScore({ dept: 'education', borough: 'bronx', issueMatch: ['bx-schools'] }, improved)
assert.ok(bxAfter < bxBefore, 'fixing an issue lowers its score')

const poolA = selectProjectPool(7, PROJECT_TEMPLATES, state)
const poolB = selectProjectPool(7, PROJECT_TEMPLATES, state)
assert.deepStrictEqual(poolA.map((p) => p.id), poolB.map((p) => p.id), 'same seed+state -> same pool')
assert.ok(poolA.length >= 5 && poolA.length <= 7, 'pool is 5-7 projects')

console.log('preferences smoke: PASS')