import { useMemo, useState } from 'react'
import { Activity, ExternalLink, Globe, Lock, Radar, Server, Shield, Wifi } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useGame } from '../state/game'
import { HOSTS, SUBNETS, type Host, visibleHosts } from '../sim/network'
import { NetworkGraph } from '../components/NetworkGraph'
import { NeonButton, Panel, ProgressBar } from '../components/ui'

const TYPE_COLORS: Record<string, string> = {
  router: 'text-cyber-cyan',
  firewall: 'text-cyber-purple',
  server: 'text-accent',
  workstation: 'text-white/70',
  database: 'text-cyber-amber',
  external: 'text-rose-400',
  sensor: 'text-cyber-cyan',
}

export function NetworkPage() {
  const { state } = useGame()
  const [selected, setSelected] = useState<Host | null>(null)
  const hosts = visibleHosts(state.facts)
  const discoveredSubnets = SUBNETS.filter((subnet) => state.facts.includes(`scan:${subnet.cidr}`))

  const events = useMemo(() => {
    const list: { id: string; text: string; tone: string }[] = []
    if (state.facts.includes('scan:10.0.4.0/24')) list.push({ id: 'e1', text: 'Perimeter sweep complete · 6 hosts surfaced', tone: 'text-white/50' })
    if (state.facts.includes('logs:net')) list.push({ id: 'e2', text: 'Net log: beacon jitter detected at 4.1–4.4s intervals', tone: 'text-amber-300' })
    if (state.facts.includes('analyze:beacon')) list.push({ id: 'e3', text: 'Covert channel inferred: 10.0.9.66 → 172.31.9.13:443', tone: 'text-rose-300' })
    if (state.facts.includes('trace:172.31.9.13')) list.push({ id: 'e4', text: 'External relay observed · ghost-relay revealed upstream', tone: 'text-accent' })
    if (state.facts.includes('mission:m4:complete')) list.push({ id: 'e5', text: 'Mirror core routes opened · 3 core nodes visible', tone: 'text-cyber-purple' })
    if (state.facts.includes('scan:10.0.0.0/24')) list.push({ id: 'e6', text: 'Core sweep complete · phantom-core service identified', tone: 'text-cyber-cyan' })
    if (list.length === 0) list.push({ id: 'e0', text: 'No network events yet. Scan a subnet from the terminal.', tone: 'text-white/35' })
    return list
  }, [state.facts])

  const hidden = HOSTS.length - hosts.length

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-white/10 bg-[#070c10] px-4 py-3">
          <div className="flex items-center justify-between">
            <span className="label">discovered</span>
            <Radar className="h-3.5 w-3.5 text-accent" />
          </div>
          <div className="mt-1 text-xl font-bold text-accent">
            {hosts.length}
            <span className="text-xs text-white/30"> / {HOSTS.length}</span>
          </div>
        </div>
        <div className="border border-white/10 bg-[#070c10] px-4 py-3">
          <div className="flex items-center justify-between">
            <span className="label">subnets</span>
            <Wifi className="h-3.5 w-3.5 text-cyber-cyan" />
          </div>
          <div className="mt-1 text-xl font-bold text-cyber-cyan">
            {discoveredSubnets.length}
            <span className="text-xs text-white/30"> / {SUBNETS.length}</span>
          </div>
        </div>
        <div className="border border-white/10 bg-[#070c10] px-4 py-3">
          <div className="flex items-center justify-between">
            <span className="label">undiscovered</span>
            <Lock className="h-3.5 w-3.5 text-white/40" />
          </div>
          <div className="mt-1 text-xl font-bold text-white/50">{hidden}</div>
        </div>
        <div className="border border-white/10 bg-[#070c10] px-4 py-3">
          <div className="flex items-center justify-between">
            <span className="label">egress</span>
            <Shield className="h-3.5 w-3.5 text-rose-400" />
          </div>
          <div className="mt-1 text-xl font-bold text-rose-300">blocked</div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <Panel
          title="fictional topology"
          icon={Radar}
          right={<span className="text-[10px] text-white/30">drag nodes · scroll to zoom</span>}
          bodyClass="p-0"
        >
          <div className="h-[540px] w-full">
            <NetworkGraph facts={state.facts} selectedId={selected?.id} onSelect={setSelected} />
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel
            title={selected ? `device // ${selected.id}` : 'device inspector'}
            icon={Server}
            right={
              selected && (
                <span className="chip border-white/15 text-white/50">{selected.type}</span>
              )
            }
          >
            {!selected ? (
              <div className="py-6 text-center text-xs text-white/35">
                Select a node in the topology to inspect its simulated services.
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-semibold ${TYPE_COLORS[selected.type] ?? 'text-white/80'}`}>
                      {selected.id}
                    </span>
                    <span className="text-[10px] text-white/30">{selected.role}</span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-cyber-cyan/80">
                    {selected.ip} · {selected.subnet}
                  </div>
                  <div className="mt-1 text-[10px] text-white/35">{selected.os}</div>
                </div>
                <p className="text-[11px] leading-relaxed text-white/50">{selected.description}</p>
                {selected.note && (
                  <div className="border border-cyber-amber/25 bg-cyber-amber/[0.05] p-2 text-[10px] text-cyber-amber/90">
                    {selected.note}
                  </div>
                )}
                <div>
                  <div className="mb-1 text-[9px] uppercase tracking-[0.2em] text-white/30">services</div>
                  <div className="space-y-1">
                    {selected.services.map((service) => (
                      <div
                        key={`${service.port}-${service.name}`}
                        className="flex items-center justify-between border border-white/10 bg-black/25 px-2 py-1.5"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-1.5 w-1.5 ${
                              service.state === 'open' ? 'bg-accent' : 'bg-white/20'
                            }`}
                          />
                          <span className="font-mono text-[10px] text-white/70">{service.port}</span>
                          <span className="text-[10px] text-white/45">{service.name}</span>
                        </div>
                        <span className="text-[9px] text-white/25">{service.version}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-white/5 pt-2 text-[9px] uppercase tracking-wider text-white/25">
                  <span>simulated link</span>
                  <span className="text-accent">stable</span>
                </div>
                <Link to="/workspace" className="block">
                  <NeonButton variant="ghost" className="w-full py-2">
                    open terminal workflow <ExternalLink className="h-3 w-3" />
                  </NeonButton>
                </Link>
              </div>
            )}
          </Panel>

          <Panel title="simulated events" icon={Activity} bodyClass="p-3">
            <ul className="space-y-2">
              {events.map((event) => (
                <li key={event.id} className={`flex gap-2 text-[10px] leading-relaxed ${event.tone}`}>
                  <span className="mt-1.5 h-1 w-1 shrink-0 bg-current" />
                  {event.text}
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="subnet coverage" icon={Globe} bodyClass="space-y-2 p-3">
            {SUBNETS.map((subnet) => {
              const scanned = state.facts.includes(`scan:${subnet.cidr}`)
              const count = hosts.filter((host) => host.subnet === subnet.cidr).length
              return (
                <div key={subnet.cidr}>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-mono text-white/60">{subnet.cidr}</span>
                    <span className={scanned ? 'text-accent' : 'text-white/25'}>
                      {scanned ? `${count} hosts` : 'unmapped'}
                    </span>
                  </div>
                  <ProgressBar value={scanned ? 100 : 0} height="h-0.5" tone="cyan" className="mt-1" />
                </div>
              )
            })}
            <p className="pt-1 text-[9px] leading-relaxed text-white/25">
              Hidden nodes appear only after the right discovery step. The model contains no real addresses.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  )
}
