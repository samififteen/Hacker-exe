export type HostType = 'router' | 'firewall' | 'server' | 'workstation' | 'database' | 'external' | 'sensor'

export interface Service {
  port: number
  name: string
  version: string
  state: 'open' | 'filtered'
}

export interface Host {
  id: string
  name: string
  ip: string
  subnet: string
  type: HostType
  os: string
  role: string
  description: string
  services: Service[]
  visibility: 'public' | { fact: string }
  password?: string
  note?: string
  pos: { x: number; y: number }
}

export interface NetEdge {
  id: string
  from: string
  to: string
  label?: string
}

export const SUBNETS: { cidr: string; label: string; story: string }[] = [
  { cidr: '10.0.4.0/24', label: 'EDGE-PERIMETER', story: 'The forgotten company perimeter. Public services, legacy auth.' },
  { cidr: '10.0.9.0/24', label: 'SENSOR-MESH', story: 'Sensor mesh. Mostly noise — except for one relay.' },
  { cidr: '10.0.0.0/24', label: 'MIRROR-CORE', story: 'Restricted core. Only routed after the ghost case closes.' },
  { cidr: '172.31.9.0/24', label: 'EXTERNAL-RELAY', story: 'Outside the perimeter. Fictional, unreachable, observed only.' },
]

export const HOSTS: Host[] = [
  {
    id: 'gw-01',
    name: 'gw-01',
    ip: '10.0.4.1',
    subnet: '10.0.4.0/24',
    type: 'router',
    os: 'GhostEdge OS 7.2',
    role: 'Perimeter gateway',
    description: 'NAT and routing for the edge subnet. Logs every flow it forwards.',
    services: [
      { port: 22, name: 'ssh', version: 'OpenSSH 8.9 (sim)', state: 'open' },
      { port: 161, name: 'snmp', version: 'net-snmp 5.9', state: 'filtered' },
    ],
    visibility: 'public',
    pos: { x: 0, y: 130 },
  },
  {
    id: 'fw-01',
    name: 'fw-01',
    ip: '10.0.4.2',
    subnet: '10.0.4.0/24',
    type: 'firewall',
    os: 'CinderWall 4.1',
    role: 'Perimeter firewall',
    description: 'Default-deny firewall with one legacy allow rule for the database.',
    services: [
      { port: 443, name: 'https', version: 'admin-ui 2.4', state: 'open' },
      { port: 5432, name: 'postgres', version: 'pass-through', state: 'open' },
    ],
    visibility: 'public',
    pos: { x: 210, y: 130 },
  },
  {
    id: 'srv-01',
    name: 'srv-01',
    ip: '10.0.4.10',
    subnet: '10.0.4.0/24',
    type: 'server',
    os: 'Ubuntu 22.04 (sim)',
    role: 'Test web server',
    description: 'Staging web server. Public banner says "test", which is a lie.',
    services: [
      { port: 22, name: 'ssh', version: 'OpenSSH 8.9', state: 'open' },
      { port: 80, name: 'http', version: 'nginx 1.24', state: 'open' },
      { port: 443, name: 'https', version: 'nginx 1.24', state: 'open' },
    ],
    visibility: 'public',
    pos: { x: 430, y: 20 },
  },
  {
    id: 'db-01',
    name: 'db-01',
    ip: '10.0.4.15',
    subnet: '10.0.4.0/24',
    type: 'database',
    os: 'Debian 11 (sim)',
    role: 'Legacy PostgreSQL',
    description: 'Forgotten database. Password authentication still enabled for the recovery account.',
    services: [
      { port: 22, name: 'ssh', version: 'OpenSSH 8.4', state: 'open' },
      { port: 5432, name: 'postgresql', version: '13.11', state: 'open' },
    ],
    visibility: 'public',
    password: 'NEBULA-7',
    note: 'Admin recovery phrase is a Caesar shift 4 cipher. See /home/ghost/notes.txt.',
    pos: { x: 430, y: 150 },
  },
  {
    id: 'ws-07',
    name: 'ws-07',
    ip: '10.0.4.21',
    subnet: '10.0.4.0/24',
    type: 'workstation',
    os: 'Windows 11 (sim)',
    role: 'Analyst workstation',
    description: 'The analyst who found the archive. Browsing history is immaculate.',
    services: [
      { port: 445, name: 'smb', version: 'SMB 3.1.1', state: 'filtered' },
      { port: 3389, name: 'rdp', version: 'Windows RDP', state: 'filtered' },
    ],
    visibility: 'public',
    pos: { x: 430, y: 280 },
  },
  {
    id: 'ws-12',
    name: 'ws-12',
    ip: '10.0.4.22',
    subnet: '10.0.4.0/24',
    type: 'workstation',
    os: 'Fedora 39 (sim)',
    role: 'QA workstation',
    description: 'Used for load tests. Has a habit of scanning the perimeter at 03:00.',
    services: [{ port: 22, name: 'ssh', version: 'OpenSSH 9.3', state: 'open' }],
    visibility: 'public',
    pos: { x: 430, y: 410 },
  },
  {
    id: 'gw-09',
    name: 'gw-09',
    ip: '10.0.9.1',
    subnet: '10.0.9.0/24',
    type: 'router',
    os: 'GhostEdge OS 6.8',
    role: 'Sensor mesh gateway',
    description: 'Routes the sensor mesh. Uplink to the core is ACL-blocked.',
    services: [
      { port: 53, name: 'dns', version: 'unbound 1.18', state: 'open' },
      { port: 22, name: 'ssh', version: 'OpenSSH 9.0', state: 'filtered' },
    ],
    visibility: 'public',
    pos: { x: 660, y: 130 },
  },
  {
    id: 'sensor-2',
    name: 'sensor-2',
    ip: '10.0.9.22',
    subnet: '10.0.9.0/24',
    type: 'sensor',
    os: 'SensorOS 2.1',
    role: 'Telemetry sensor',
    description: 'Emits a DNS heartbeat every four seconds with low jitter. Boring on purpose.',
    services: [{ port: 53, name: 'dns', version: 'sensor-agent 2.1', state: 'open' }],
    visibility: 'public',
    pos: { x: 660, y: 20 },
  },
  {
    id: 'c2-node',
    name: 'c2-node',
    ip: '10.0.9.13',
    subnet: '10.0.9.0/24',
    type: 'server',
    os: 'Alpine 3.18 (sim)',
    role: 'Unknown appliance',
    description: 'A small appliance with no CMDB record. Forwards encrypted traffic eastward.',
    services: [
      { port: 8443, name: 'ghost-beacon', version: 'unidentified', state: 'open' },
      { port: 22, name: 'ssh', version: 'Dropbear 2022.83', state: 'open' },
    ],
    visibility: 'public',
    pos: { x: 660, y: 260 },
  },
  {
    id: 'ghost-relay',
    name: 'ghost-relay',
    ip: '10.0.9.66',
    subnet: '10.0.9.0/24',
    type: 'server',
    os: 'Alpine 3.18 (sim)',
    role: 'Ghost relay',
    description: 'The source of the ghost signal. Behaves like a sensor but beacons to an external relay every night.',
    services: [
      { port: 8443, name: 'ghost-relay', version: 'phantom 0.9', state: 'open' },
      { port: 443, name: 'https', version: 'phantom-tls', state: 'open' },
      { port: 22, name: 'ssh', version: 'Dropbear 2022.83', state: 'filtered' },
    ],
    visibility: { fact: 'trace:172.31.9.13' },
    note: 'Beacon interval 4.1-4.4s with DNS jitter. Classic covert-channel signature.',
    pos: { x: 660, y: 400 },
  },
  {
    id: 'ext-13',
    name: 'ext-13',
    ip: '172.31.9.13',
    subnet: '172.31.9.0/24',
    type: 'external',
    os: 'unknown',
    role: 'External relay',
    description: 'Outside the perimeter. The simulation can observe it; it cannot be connected to.',
    services: [{ port: 443, name: 'https', version: 'unknown', state: 'filtered' }],
    visibility: { fact: 'trace:172.31.9.13' },
    pos: { x: 900, y: 400 },
  },
  {
    id: 'core-gw',
    name: 'core-gw',
    ip: '10.0.0.1',
    subnet: '10.0.0.0/24',
    type: 'router',
    os: 'MirrorCore 1.0',
    role: 'Core gateway',
    description: 'The mirror core gateway. It only answers to the phantom protocol.',
    services: [
      { port: 22, name: 'ssh', version: 'OpenSSH 9.6', state: 'filtered' },
      { port: 443, name: 'https', version: 'ghost-api', state: 'open' },
    ],
    visibility: { fact: 'mission:m4:complete' },
    pos: { x: 210, y: 570 },
  },
  {
    id: 'core-db',
    name: 'core-db',
    ip: '10.0.0.10',
    subnet: '10.0.0.0/24',
    type: 'database',
    os: 'MirrorCore 1.0',
    role: 'Mirror database',
    description: 'Replica of the forgotten database. Kept the archive key after everyone forgot.',
    services: [{ port: 5432, name: 'postgresql', version: '16.1-sim', state: 'open' }],
    visibility: { fact: 'mission:m4:complete' },
    pos: { x: 430, y: 570 },
  },
  {
    id: 'core-01',
    name: 'core-01',
    ip: '10.0.0.66',
    subnet: '10.0.0.0/24',
    type: 'server',
    os: 'MirrorCore 1.0',
    role: 'Mirror core',
    description: 'The final protocol host. Holds the sealed vault and the postscript.',
    services: [
      { port: 22, name: 'ssh', version: 'OpenSSH 9.6', state: 'open' },
      { port: 8443, name: 'phantom-core', version: 'protocol-7', state: 'open' },
    ],
    visibility: { fact: 'mission:m4:complete' },
    password: 'PHANTOM-PROTOCOL',
    pos: { x: 660, y: 570 },
  },
]

export const NETWORK_EDGES: NetEdge[] = [
  { id: 'e1', from: 'gw-01', to: 'fw-01', label: 'uplink' },
  { id: 'e2', from: 'fw-01', to: 'srv-01', label: '443/80' },
  { id: 'e3', from: 'fw-01', to: 'db-01', label: '5432' },
  { id: 'e4', from: 'fw-01', to: 'ws-07' },
  { id: 'e5', from: 'fw-01', to: 'ws-12' },
  { id: 'e6', from: 'gw-01', to: 'gw-09', label: 'mesh tunnel' },
  { id: 'e7', from: 'gw-09', to: 'sensor-2' },
  { id: 'e8', from: 'gw-09', to: 'c2-node' },
  { id: 'e9', from: 'gw-09', to: 'ghost-relay' },
  { id: 'e10', from: 'ghost-relay', to: 'ext-13', label: '8443/443' },
  { id: 'e11', from: 'core-gw', to: 'core-db' },
  { id: 'e12', from: 'core-gw', to: 'core-01' },
  { id: 'e13', from: 'core-01', to: 'db-01', label: 'mirror sync' },
]

export function findHost(query: string): Host | undefined {
  const value = query.trim().toLowerCase()
  return HOSTS.find((host) => host.id === value || host.ip === value || host.name === value)
}

export function isVisible(host: Host, facts: readonly string[]): boolean {
  return host.visibility === 'public' || facts.includes(host.visibility.fact)
}

export function subnetHosts(subnet: string, facts: readonly string[]): Host[] {
  return HOSTS.filter((host) => host.subnet === subnet && isVisible(host, facts))
}

export function visibleHosts(facts: readonly string[]): Host[] {
  return HOSTS.filter((host) => isVisible(host, facts))
}

export function visibleEdges(facts: readonly string[]): NetEdge[] {
  const ids = new Set(visibleHosts(facts).map((host) => host.id))
  return NETWORK_EDGES.filter((edge) => ids.has(edge.from) && ids.has(edge.to))
}

export const HOST_TYPE_LABEL: Record<HostType, string> = {
  router: 'router',
  firewall: 'firewall',
  server: 'server',
  workstation: 'workstation',
  database: 'database',
  external: 'external',
  sensor: 'sensor',
}

/** Purely cosmetic live "traffic" for the explorer. Never a real packet. */
export function trafficHint(host: Host): string {
  const base = host.type === 'database' ? 4 : host.type === 'external' ? 1 : 12
  const wave = Math.round(Math.sin(Date.now() / 2200 + host.ip.length) * base)
  return `${Math.max(0, base + wave)} pkt/s`
}
