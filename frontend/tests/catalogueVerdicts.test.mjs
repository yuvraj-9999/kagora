import test, { describe } from 'node:test'
import assert from 'node:assert/strict'
import {
  EMPTY_KAGORA_METER,
  VERDICT_CONFIG,
  getOfficialVerdictConfig,
} from '../src/features/reviews/constants/verdicts.ts'

describe('Catalogue card official verdict selection', () => {
  test('returns null for UNRATED (0 reviews) and PROVISIONAL (1-4 reviews)', () => {
    assert.equal(getOfficialVerdictConfig(undefined), null)
    assert.equal(getOfficialVerdictConfig(null), null)
    assert.equal(getOfficialVerdictConfig(EMPTY_KAGORA_METER), null)

    assert.equal(
      getOfficialVerdictConfig({
        ...EMPTY_KAGORA_METER,
        status: 'PROVISIONAL',
        overallVerdict: 'ABSOLUTE_CINEMA',
        totalReviews: 4,
      }),
      null,
    )
  })

  test('returns official label and colour config for all four verdicts when status is OFFICIAL (5+ reviews)', () => {
    const expectations = [
      ['BRO_NEVER_AGAIN', 'Bro, Never Again', '#A64D55'],
      ['LOWKEY_GOOD', 'Lowkey Good', '#C18B45'],
      ['CERTIFIED_BANGER', 'Certified Banger', '#B96A4B'],
      ['ABSOLUTE_CINEMA', 'Absolute Cinema', '#30143D'],
    ]

    for (const [verdictKey, label, hex] of expectations) {
      const config = getOfficialVerdictConfig({
        ...EMPTY_KAGORA_METER,
        status: 'OFFICIAL',
        overallVerdict: verdictKey,
        totalReviews: 5,
      })

      assert.ok(config, `Expected official config for ${verdictKey}`)
      assert.equal(config.label, label)
      assert.equal(config.hex, hex)
      assert.deepEqual(config, VERDICT_CONFIG[verdictKey])
    }
  })
})
