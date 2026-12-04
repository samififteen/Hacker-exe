import { describe, expect, it } from 'vitest'
import { checkFinding, createCase } from '../src/sim/forensics'

describe('forensics case generator', () => {
  it('is deterministic for a seed', () => {
    const first = createCase(1234)
    const second = createCase(1234)
    expect(first.logs).toEqual(second.logs)
    expect(first.answer).toEqual(second.answer)
    expect(first.title).toBe(second.title)
  })

  it('produces internally consistent evidence', () => {
    for (let seed = 1; seed < 25; seed += 1) {
      const incident = createCase(seed)
      expect(incident.logs.length).toBeGreaterThan(8)
      expect(incident.suspects).toContain(incident.answer.suspect)
      expect(incident.options.map((option) => option.id)).toContain(incident.answer.persistenceEventId)

      const persistence = incident.logs.find((log) => log.id === incident.answer.persistenceEventId)!
      expect(persistence.event).toContain('useradd')
      expect(persistence.severity).toBe('critical')

      const times = incident.timeline.map((event) => event.ts)
      expect([...times].sort()).toEqual(times)
    }
  })

  it('accepts the true finding and rejects mismatches', () => {
    const incident = createCase(77)
    expect(checkFinding(incident, incident.answer).solved).toBe(true)

    const wrongSuspect = checkFinding(incident, {
      suspect: '10.0.4.1',
      persistenceEventId: incident.answer.persistenceEventId,
    })
    expect(wrongSuspect.suspectOk).toBe(false)
    expect(wrongSuspect.persistenceOk).toBe(true)
    expect(wrongSuspect.solved).toBe(false)
  })
})
