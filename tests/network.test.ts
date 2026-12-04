import { describe, expect, it } from 'vitest'
import { HOSTS, findHost, isVisible, visibleEdges, visibleHosts } from '../src/sim/network'

describe('fictional network model', () => {
  it('resolves hosts only by id, name or modelled IP', () => {
    expect(findHost('db-01')?.ip).toBe('10.0.4.15')
    expect(findHost('10.0.9.66')?.id).toBe('ghost-relay')
    expect(findHost('8.8.8.8')).toBeUndefined()
  })

  it('hides relay and core nodes until their discovery facts exist', () => {
    const base = visibleHosts([])
    expect(base.find((host) => host.id === 'ghost-relay')).toBeUndefined()
    expect(base.find((host) => host.id === 'core-01')).toBeUndefined()

    const traced = visibleHosts(['trace:172.31.9.13'])
    expect(traced.find((host) => host.id === 'ghost-relay')).toBeDefined()
    expect(traced.find((host) => host.id === 'ext-13')).toBeDefined()

    const core = visibleHosts(['mission:m4:complete'])
    expect(core.find((host) => host.id === 'core-01')).toBeDefined()
  })

  it('only exposes edges whose endpoints are discovered', () => {
    const base = visibleEdges([])
    expect(base.find((edge) => edge.id === 'e10')).toBeUndefined()
    const traced = visibleEdges(['trace:172.31.9.13'])
    expect(traced.find((edge) => edge.id === 'e10')).toBeDefined()
  })

  it('keeps every host inside a documented fictional subnet', () => {
    const subnets = new Set(['10.0.4.0/24', '10.0.9.0/24', '10.0.0.0/24', '172.31.9.0/24'])
    for (const host of HOSTS) {
      expect(subnets.has(host.subnet)).toBe(true)
      expect(isVisible(host, []) || host.visibility !== 'public').toBe(true)
    }
  })
})
