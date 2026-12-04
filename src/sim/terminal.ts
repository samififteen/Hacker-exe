import {
  ENCRYPTED_PAYLOADS,
  LOG_FACTS,
  VirtualFS,
  basename,
  createFS,
  dirname,
  resolvePath,
} from './fs'
import { HOSTS, SUBNETS, findHost, isVisible, subnetHosts, visibleHosts } from './network'
import { identifyHash, passwordStrength } from './crypto'
import { MISSION_MAP } from './missions'

export type Tone = 'green' | 'cyan' | 'purple' | 'red' | 'yellow' | 'dim' | 'white'

export interface Line {
  text: string
  tone?: Tone
}

export interface TermResult {
  lines: Line[]
  clear?: boolean
  exit?: boolean
}

export interface TerminalBridge {
  facts: readonly string[]
  addFact: (fact: string) => void
  addFacts: (facts: string[]) => void
  runCommand: () => void
  setTheme?: (theme: string) => void
}

export interface CommandDoc {
  name: string
  category: string
  usage: string
  summary: string
  detail: string
  aliases?: string[]
}

export const COMMAND_DOCS: CommandDoc[] = [
  {
    name: 'help',
    category: 'general',
    usage: 'help [command]',
    summary: 'List commands or read the manual for one command.',
    detail:
      'Every command in this terminal is resolved through an allowlisted registry. Nothing is executed by the host operating system.',
  },
  {
    name: 'clear',
    category: 'general',
    usage: 'clear',
    summary: 'Clear the terminal buffer.',
    detail: 'Removes the visible scrollback for this session only.',
  },
  {
    name: 'whoami',
    category: 'general',
    usage: 'whoami',
    summary: 'Show the simulated operator identity.',
    detail: 'Prints your fictional handle, shell and sandbox identifier.',
  },
  {
    name: 'date',
    category: 'general',
    usage: 'date',
    summary: 'Show the real clock and the simulation clock.',
    detail: 'The simulation clock is fixed to the fictional campaign window; the real clock is your machine.',
  },
  {
    name: 'history',
    category: 'general',
    usage: 'history',
    summary: 'Print this session command history.',
    detail: 'History is per terminal session and persists while the session is open.',
  },
  {
    name: 'status',
    category: 'general',
    usage: 'status',
    summary: 'Show simulated workstation health.',
    detail: 'Displays the status of the simulation subsystems: filesystem, network model, cipher engine and bridge.',
  },
  {
    name: 'exit',
    category: 'general',
    usage: 'exit',
    summary: 'Close the current terminal session.',
    detail: 'The simulation core keeps running; only this shell session ends.',
    aliases: ['quit'],
  },
  {
    name: 'ls',
    category: 'filesystem',
    usage: 'ls [-a] [path]',
    summary: 'List directory contents.',
    detail: 'Use -a to include hidden files. Directories are cyan, executables green.',
    aliases: ['dir'],
  },
  {
    name: 'cd',
    category: 'filesystem',
    usage: 'cd [path]',
    summary: 'Change directory inside the simulated filesystem.',
    detail: 'Supports ~, .. and absolute paths. The virtual filesystem is isolated from your real disk.',
  },
  {
    name: 'pwd',
    category: 'filesystem',
    usage: 'pwd',
    summary: 'Print the working directory.',
    detail: 'Always a path inside the simulation root.',
  },
  {
    name: 'cat',
    category: 'filesystem',
    usage: 'cat <file>',
    summary: 'Print a file from the simulated filesystem.',
    detail: 'Reading logs registers forensic evidence with the mission tracker.',
  },
  {
    name: 'mkdir',
    category: 'filesystem',
    usage: 'mkdir <path>',
    summary: 'Create a directory in the simulated filesystem.',
    detail: 'Created directories live only in memory until the page reloads.',
  },
  {
    name: 'tree',
    category: 'filesystem',
    usage: 'tree [path]',
    summary: 'Render a directory tree.',
    detail: 'Hidden files stay hidden; use ls -a in the directory to reveal them.',
  },
  {
    name: 'scan',
    category: 'simulation',
    usage: 'scan <subnet>',
    summary: 'Enumerate fictional hosts on a simulated subnet.',
    detail:
      'Accepts only subnets present in the simulation model (10.0.4.0/24, 10.0.9.0/24, 10.0.0.0/24). No external addresses are ever scanned.',
  },
  {
    name: 'connect',
    category: 'simulation',
    usage: 'connect <host> [--password <phrase>]',
    summary: 'Open a simulated session to a discovered host.',
    detail: 'Hosts with password auth reject unknown phrases. External relays cannot be connected to.',
  },
  {
    name: 'disconnect',
    category: 'simulation',
    usage: 'disconnect',
    summary: 'Drop the simulated host session.',
    detail: 'No network socket is ever opened.',
  },
  {
    name: 'inspect',
    category: 'simulation',
    usage: 'inspect <host|path>',
    summary: 'Inspect a fictional host or a file metadata record.',
    detail: 'Host inspection lists simulated open services, OS fingerprint and analyst notes.',
  },
  {
    name: 'analyze',
    category: 'simulation',
    usage: 'analyze <beacon|host|file>',
    summary: 'Run a simulated analysis routine.',
    detail: 'Supports beacon pattern analysis, host hash dumps and encrypted file metadata.',
  },
  {
    name: 'decrypt',
    category: 'simulation',
    usage: 'decrypt <file> <key>',
    summary: 'Unseal a simulated encrypted payload.',
    detail: 'Keys are fictional passphrases recovered from puzzles. Wrong keys are rejected without side effects.',
  },
  {
    name: 'crack',
    category: 'simulation',
    usage: 'crack <hash|host>',
    summary: 'Run a simulated dictionary attack.',
    detail:
      'Prints simulated progress only. It never sends traffic, never uses a real wordlist and never targets a real hash. The lab puzzle is the intended path.',
  },
  {
    name: 'trace',
    category: 'simulation',
    usage: 'trace <ip>',
    summary: 'Trace a fictional route across the simulated topology.',
    detail: 'Requires the source subnet to have been scanned. External hops are observed, never contacted.',
  },
  {
    name: 'processes',
    category: 'system',
    usage: 'processes',
    summary: 'List simulated workstation processes.',
    detail: 'A fixed synthetic process table owned by the simulation daemon.',
  },
  {
    name: 'memory',
    category: 'system',
    usage: 'memory',
    summary: 'Show simulated memory pressure.',
    detail: 'Derived from the number of open terminal sessions and rendered as a bar.',
  },
  {
    name: 'uptime',
    category: 'system',
    usage: 'uptime',
    summary: 'Show sandbox uptime and load.',
    detail: 'Counts from the moment this simulation session started.',
  },
  {
    name: 'logs',
    category: 'system',
    usage: 'logs [--net|--auth|--ghost|--all]',
    summary: 'Read simulated system logs.',
    detail: 'Logs are fictional records stored in /var/log inside the sandbox.',
  },
  {
    name: 'theme',
    category: 'system',
    usage: 'theme <green|amber|cyan|purple|ice>',
    summary: 'Switch the workstation accent theme.',
    detail: 'Changes the visual accent across the whole simulation.',
  },
  {
    name: 'neofetch',
    category: 'general',
    usage: 'neofetch',
    summary: 'Show simulation system information.',
    detail: 'A fictional system banner.',
  },
]

const DOC_MAP: Record<string, CommandDoc> = {}
for (const doc of COMMAND_DOCS) {
  DOC_MAP[doc.name] = doc
  for (const alias of doc.aliases ?? []) DOC_MAP[alias] = doc
}

export const COMMAND_NAMES = Array.from(
  new Set(COMMAND_DOCS.flatMap((doc) => [doc.name, ...(doc.aliases ?? [])])),
).sort()

const THEMES = ['green', 'amber', 'cyan', 'purple', 'ice']
const HIDDEN_COMMANDS = new Set(['sudo', 'matrix', 'ghost', 'coffee', 'rm'])
const START_TIME = Date.now()

function tokenize(input: string): string[] {
  const tokens: string[] = []
  const regex = /"([^"]*)"|'([^']*)'|(\S+)/g
  let match: RegExpExecArray | null
  while ((match = regex.exec(input)) !== null) {
    tokens.push(match[1] ?? match[2] ?? match[3])
  }
  return tokens
}

function splitFlags(args: string[]): { flags: string[]; positional: string[]; values: Record<string, string> } {
  const flags: string[] = []
  const positional: string[] = []
  const values: Record<string, string> = {}
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]
    if (arg.startsWith('--')) {
      const [key, inline] = arg.slice(2).split('=')
      flags.push(key)
      if (inline !== undefined) values[key] = inline
      else if (args[i + 1] && !args[i + 1].startsWith('--') && key === 'password') {
        values[key] = args[i + 1]
        i += 1
      }
    } else {
      positional.push(arg)
    }
  }
  return { flags, positional, values }
}

function bar(fraction: number, width = 22): string {
  const filled = Math.max(0, Math.min(width, Math.round(width * fraction)))
  return '█'.repeat(filled) + '░'.repeat(width - filled)
}

function hostLabel(id: string): string {
  const host = HOSTS.find((h) => h.id === id)
  return host ? `${host.id} (${host.ip})` : id
}

export const ROUTE_HOPS: Record<string, string[]> = {
  'ext-13': ['10.0.4.1', '10.0.4.2', '10.0.9.1', '10.0.9.66', '172.31.9.13'],
  'ghost-relay': ['10.0.4.1', '10.0.4.2', '10.0.9.1', '10.0.9.66'],
  'core-01': ['10.0.4.1', '10.0.4.2', '10.0.0.1', '10.0.0.66'],
}

export class TerminalSession {
  fs: VirtualFS
  cwd = '/home/ghost'
  connected: string | null = null
  history: string[] = []
  sessionId: number
  bridge: TerminalBridge

  constructor(bridge: TerminalBridge, fs: VirtualFS = createFS(), sessionId = 1) {
    this.bridge = bridge
    this.fs = fs
    this.sessionId = sessionId
  }

  get hostname(): string {
    return this.connected ?? 'hacker.exe'
  }

  prompt(): string {
    return `ghost@${this.hostname}:${this.cwd}$ `
  }

  private out(text = '', tone?: Tone): Line {
    return { text, tone }
  }

  private has(fact: string): boolean {
    return this.bridge.facts.includes(fact)
  }

  execute(raw: string): TermResult {
    const input = raw.trim()
    this.bridge.runCommand()
    if (!input) return { lines: [] }
    this.history.push(input)

    if (/[;&|><`$]|\n/.test(input)) {
      return {
        lines: [
          this.out('sandbox: shell operators are disabled.', 'red'),
          this.out('This interpreter accepts one simulated command at a time. Nothing is passed to a real shell.', 'dim'),
        ],
      }
    }

    const tokens = tokenize(input)
    const name = tokens[0].toLowerCase()
    const args = tokens.slice(1)
    const doc = DOC_MAP[name]
    if (!doc) {
      if (HIDDEN_COMMANDS.has(name)) return this.cmdEasterEgg(name)
      return {
        lines: [
          this.out(`command not found: ${name}`, 'red'),
          this.out('The registry is allowlisted. Run `help` to see supported commands.', 'dim'),
        ],
      }
    }

    try {
      switch (doc.name) {
        case 'help':
          return this.cmdHelp(args)
        case 'clear':
          return { lines: [], clear: true }
        case 'whoami':
          return this.cmdWhoami()
        case 'date':
          return this.cmdDate()
        case 'history':
          return this.cmdHistory()
        case 'status':
          return this.cmdStatus()
        case 'exit':
          return {
            lines: [this.out(`session ${this.sessionId} closed. The simulation core keeps running.`, 'dim')],
            exit: true,
          }
        case 'ls':
          return this.cmdLs(args)
        case 'cd':
          return this.cmdCd(args)
        case 'pwd':
          return { lines: [this.out(this.cwd, 'cyan')] }
        case 'cat':
          return this.cmdCat(args)
        case 'mkdir':
          return this.cmdMkdir(args)
        case 'tree':
          return this.cmdTree(args)
        case 'scan':
          return this.cmdScan(args)
        case 'connect':
          return this.cmdConnect(args)
        case 'disconnect':
          return this.cmdDisconnect()
        case 'inspect':
          return this.cmdInspect(args)
        case 'analyze':
          return this.cmdAnalyze(args)
        case 'decrypt':
          return this.cmdDecrypt(args)
        case 'crack':
          return this.cmdCrack(args)
        case 'trace':
          return this.cmdTrace(args)
        case 'processes':
          return this.cmdProcesses()
        case 'memory':
          return this.cmdMemory()
        case 'uptime':
          return this.cmdUptime()
        case 'logs':
          return this.cmdLogs(args)
        case 'theme':
          return this.cmdTheme(args)
        case 'neofetch':
          return this.cmdNeofetch()
        default:
          return this.cmdEasterEgg(name)
      }
    } catch {
      return {
        lines: [
          this.out('simulation fault: the command handler rejected that input.', 'red'),
          this.out('Nothing outside the sandbox was touched.', 'dim'),
        ],
      }
    }
  }

  private cmdHelp(args: string[]): TermResult {
    if (args.length > 0) {
      const doc = DOC_MAP[args[0].toLowerCase()]
      if (!doc) return { lines: [this.out(`no manual entry for ${args[0]}`, 'red')] }
      return {
        lines: [
          this.out(`${doc.name.toUpperCase()} — ${doc.summary}`, 'green'),
          this.out(`usage: ${doc.usage}`, 'cyan'),
          this.out(''),
          this.out(doc.detail, 'white'),
          ...(doc.aliases ? [this.out(`aliases: ${doc.aliases.join(', ')}`, 'dim')] : []),
        ],
      }
    }
    const lines: Line[] = [
      this.out('HACKER.EXE — simulated shell', 'green'),
      this.out('Everything below operates on an internal fictional environment.', 'dim'),
      this.out(''),
    ]
    const categories = Array.from(new Set(COMMAND_DOCS.map((doc) => doc.category)))
    for (const category of categories) {
      lines.push(this.out(`[${category}]`, 'purple'))
      const docs = COMMAND_DOCS.filter((doc) => doc.category === category)
      docs.forEach((doc) => {
        lines.push(this.out(`  ${doc.name.padEnd(12)} ${doc.summary}`, 'white'))
      })
      lines.push(this.out(''))
    }
    lines.push(this.out('help <command> for details. Tab completes. ↑/↓ walks history.', 'dim'))
    return { lines }
  }

  private cmdWhoami(): TermResult {
    return {
      lines: [
        this.out('ghost', 'green'),
        this.out(`uid=1000(ghost) gid=1000(ghost) groups=ghost,analyst,sandbox`, 'dim'),
        this.out(`sandbox=sim-${this.sessionId} host=${this.hostname}`, 'dim'),
        this.out('role: security analyst (fictional). clearance: protocol-track.', 'cyan'),
      ],
    }
  }

  private cmdDate(): TermResult {
    const real = new Date()
    return {
      lines: [
        this.out(`real : ${real.toUTCString()}`, 'white'),
        this.out('sim  : 2026-11-30T03:14:00Z (campaign window)', 'dim'),
        this.out('the simulation clock only moves when you do.', 'dim'),
      ],
    }
  }

  private cmdHistory(): TermResult {
    if (this.history.length === 0) return { lines: [this.out('history is empty', 'dim')] }
    return {
      lines: this.history.map((entry, index) => this.out(`${String(index + 1).padStart(3)}  ${entry}`, 'dim')),
    }
  }

  private cmdStatus(): TermResult {
    const facts = this.bridge.facts
    const rows: [string, string, Tone][] = [
      ['filesystem', `mounted (${Object.keys(this.fs.root.children).length} roots)`, 'green'],
      ['network-model', `${visibleHosts(facts).length}/${HOSTS.length} hosts discovered`, 'cyan'],
      ['cipher-engine', 'online (caesar, vigenere, base64, hex, binary)', 'green'],
      ['forensics', 'bridge ready', 'green'],
      ['egress', 'blocked by design', 'yellow'],
      ['session', this.connected ? `attached to ${this.connected}` : 'local', 'dim'],
    ]
    return {
      lines: [
        this.out('SIMULATION STATUS', 'green'),
        ...rows.map(([name, value, tone]) => this.out(`  ${name.padEnd(16)} ${value}`, tone)),
      ],
    }
  }

  private cmdLs(args: string[]): TermResult {
    const all = args.includes('-a') || args.includes('-la') || args.includes('-al')
    const target = args.find((arg) => !arg.startsWith('-')) ?? '.'
    const path = resolvePath(target, this.cwd)
    const node = this.fs.get(path)
    if (!node) return { lines: [this.out(`ls: cannot access '${target}': no such file or directory`, 'red')] }
    if (node.type === 'file') return { lines: [this.out(node.name, 'white')] }
    const children = this.fs.list(path, all)
    if (children.length === 0) return { lines: [this.out('(empty)', 'dim')] }
    return {
      lines: [
        this.out(
          children
            .map((child) => {
              if (child.type === 'dir') return `${child.name}/`
              if (child.meta?.mode?.includes('755')) return `${child.name}*`
              return child.name
            })
            .join('   '),
          'white',
        ),
        this.out(`${children.length} entries${all ? ' (including hidden)' : ' — use ls -a for hidden'}`, 'dim'),
      ],
    }
  }

  private cmdCd(args: string[]): TermResult {
    const target = args[0] ?? '/home/ghost'
    const path = resolvePath(target, this.cwd)
    const node = this.fs.get(path)
    if (!node) return { lines: [this.out(`cd: ${target}: no such directory`, 'red')] }
    if (node.type !== 'dir') return { lines: [this.out(`cd: ${target}: not a directory`, 'red')] }
    this.cwd = path
    return { lines: [this.out(`→ ${path}`, 'dim')] }
  }

  private cmdCat(args: string[]): TermResult {
    if (!args[0]) return { lines: [this.out('usage: cat <file>', 'red')] }
    const path = resolvePath(args[0], this.cwd)
    const node = this.fs.get(path)
    if (!node) return { lines: [this.out(`cat: ${args[0]}: no such file`, 'red')] }
    if (node.type === 'dir') return { lines: [this.out(`cat: ${args[0]}: is a directory`, 'red')] }

    this.bridge.addFact(`read:${path}`)
    if (LOG_FACTS[path]) this.bridge.addFact(LOG_FACTS[path])

    const content = node.content
    if (path.endsWith('.enc') || path.endsWith('.vault')) {
      return {
        lines: [
          ...content.split('\n').slice(0, 8).map((line) => this.out(line, 'dim')),
          this.out(''),
          this.out('encrypted payload — reading raw bytes is not analysis.', 'yellow'),
          this.out(`try: analyze ${path}`, 'dim'),
        ],
      }
    }
    const lines = content.split('\n').map((line) => this.out(line, 'white'))
    if (path === '/home/ghost/.ghost.key') {
      lines.push(this.out('', 'dim'))
      lines.push(this.out('achievement signal registered: hidden file discovered.', 'purple'))
    }
    return { lines }
  }

  private cmdMkdir(args: string[]): TermResult {
    if (!args[0]) return { lines: [this.out('usage: mkdir <path>', 'red')] }
    const path = resolvePath(args[0], this.cwd)
    const result = this.fs.mkdir(path)
    return {
      lines: [result.ok ? this.out(`created ${path}`, 'green') : this.out(`mkdir: ${result.error}`, 'red')],
    }
  }

  private cmdTree(args: string[]): TermResult {
    const path = resolvePath(args[0] ?? '.', this.cwd)
    const lines = this.fs.tree(path)
    if (lines.length === 0) return { lines: [this.out(`tree: ${args[0] ?? '.'}: not found`, 'red')] }
    return { lines: lines.map((line) => this.out(line, 'dim')) }
  }

  private cmdScan(args: string[]): TermResult {
    if (!args[0]) {
      return {
        lines: [
          this.out('usage: scan <subnet>', 'red'),
          this.out('known simulation subnets:', 'dim'),
          ...SUBNETS.map((subnet) => this.out(`  ${subnet.cidr.padEnd(14)} ${subnet.label}`, 'cyan')),
        ],
      }
    }
    const subnet = args[0]
    const known = SUBNETS.find((entry) => entry.cidr === subnet)
    if (!known) {
      return {
        lines: [
          this.out(`scan: no route to '${subnet}' inside the simulation model.`, 'red'),
          this.out('Only the documented fictional subnets exist here. Nothing was sent anywhere.', 'dim'),
        ],
      }
    }
    if (subnet === '10.0.0.0/24' && !this.has('mission:m4:complete')) {
      return {
        lines: [
          this.out('scan: ICMP unreachable — core subnet ACL denies your bridge.', 'red'),
          this.out('The mirror core only routes to analysts who closed the ghost case.', 'dim'),
        ],
      }
    }
    this.bridge.addFact(`scan:${subnet}`)
    const hosts = subnetHosts(subnet, this.bridge.facts).filter((host) => host.subnet === subnet)
    const lines: Line[] = [
      this.out(`scan ${subnet} — passive simulation sweep`, 'green'),
      this.out(`route via ${subnet === '10.0.0.0/24' ? 'core-gw' : 'gw-01'} · ${hosts.length} responsive hosts`, 'dim'),
      this.out(''),
    ]
    hosts.forEach((host) => {
      lines.push(
        this.out(
          `  ${host.ip.padEnd(14)} ${host.id.padEnd(12)} ${host.type.padEnd(11)} ${host.role}`,
          host.id === 'db-01' ? 'yellow' : 'white',
        ),
      )
    })
    const hiddenCount = HOSTS.filter((h) => h.subnet === subnet && !isVisible(h, this.bridge.facts)).length
    if (hiddenCount > 0) {
      lines.push(this.out('', 'dim'))
      lines.push(this.out(`  ${hiddenCount} host(s) did not answer the sweep. Passive recon has limits.`, 'dim'))
    }
    return { lines }
  }

  private cmdConnect(args: string[]): TermResult {
    const { positional, values } = splitFlags(args)
    const query = positional[0]
    if (!query) return { lines: [this.out('usage: connect <host|ip> [--password <phrase>]', 'red')] }
    const host = findHost(query)
    if (!host) return { lines: [this.out(`connect: unknown host '${query}'`, 'red')] }
    if (!isVisible(host, this.bridge.facts)) {
      return {
        lines: [
          this.out(`connect: ${host.id} is not in your discovered topology yet.`, 'red'),
          this.out('Scan its subnet first.', 'dim'),
        ],
      }
    }
    if (host.type === 'external') {
      return {
        lines: [
          this.out('connect: external relay is observe-only.', 'red'),
          this.out('The simulation will never open a session to anything outside the model.', 'dim'),
        ],
      }
    }
    if (host.password && values.password !== host.password) {
      return {
        lines: [
          this.out(`connect: authentication failed for ${host.id}.`, 'red'),
          this.out(
            values.password
              ? 'Recovery phrase rejected. The cipher lab may help.'
              : 'This host requires a password. Use --password <phrase>.',
            'dim',
          ),
        ],
      }
    }
    this.connected = host.id
    this.bridge.addFact(`connect:${host.id}`)
    const lines: Line[] = [
      this.out(`connected to ${host.id} (${host.ip}) — simulated session`, 'green'),
      this.out(`${host.os} · ${host.role}`, 'dim'),
    ]
    if (host.id === 'db-01') {
      lines.push(this.out('', 'dim'))
      lines.push(this.out('postgres=# SELECT * FROM recovery_notes;', 'cyan'))
      lines.push(this.out('  "the archive key is in /var/vault. the relay still runs."', 'white'))
    }
    if (host.id === 'core-01') {
      lines.push(this.out('', 'dim'))
      lines.push(this.out('phantom-core: welcome, ghost. the vault is at /ghost/final.vault', 'purple'))
    }
    return { lines }
  }

  private cmdDisconnect(): TermResult {
    if (!this.connected) return { lines: [this.out('not connected to a host.', 'dim')] }
    const previous = this.connected
    this.connected = null
    return { lines: [this.out(`disconnected from ${previous}.`, 'dim')] }
  }

  private cmdInspect(args: string[]): TermResult {
    if (!args[0]) return { lines: [this.out('usage: inspect <host|path>', 'red')] }
    const host = findHost(args[0])
    if (host) {
      if (!isVisible(host, this.bridge.facts)) {
        return {
          lines: [
            this.out(`inspect: ${host.id} is not in your discovered topology.`, 'red'),
            this.out('Scan the subnet that contains it.', 'dim'),
          ],
        }
      }
      this.bridge.addFact(`inspect:${host.id}`)
      const lines: Line[] = [
        this.out(`HOST ${host.id} — ${host.role}`, 'green'),
        this.out(`  address   ${host.ip}  (${host.subnet})`, 'white'),
        this.out(`  type      ${host.type}`, 'white'),
        this.out(`  os        ${host.os}`, 'dim'),
        this.out(`  ${host.description}`, 'dim'),
        this.out(''),
        this.out('  open services', 'purple'),
        ...host.services.map((service) =>
          this.out(
            `    ${String(service.port).padEnd(6)} ${service.name.padEnd(14)} ${service.version.padEnd(18)} ${service.state}`,
            service.state === 'open' ? 'cyan' : 'dim',
          ),
        ),
      ]
      if (host.note) {
        lines.push(this.out(''))
        lines.push(this.out(`  analyst note: ${host.note}`, 'yellow'))
      }
      if (host.password) {
        lines.push(this.out(`  auth: password required (recovery phrase, not brute force)`, 'yellow'))
      }
      return { lines }
    }
    const path = resolvePath(args[0], this.cwd)
    const node = this.fs.get(path)
    if (!node) return { lines: [this.out(`inspect: ${args[0]}: no such host or file`, 'red')] }
    this.bridge.addFact(`inspect:${path}`)
    const meta = node.type === 'file' ? node.meta ?? {} : {}
    return {
      lines: [
        this.out(`OBJECT ${path}`, 'green'),
        this.out(`  type      ${node.type}`, 'white'),
        ...Object.entries(meta).map(([key, value]) => this.out(`  ${key.padEnd(9)} ${value}`, 'dim')),
        node.type === 'file' ? this.out(`  size      ${node.content.length} bytes (simulated)`, 'dim') : this.out('  entries   directory', 'dim'),
      ],
    }
  }

  private cmdAnalyze(args: string[]): TermResult {
    if (!args[0]) return { lines: [this.out('usage: analyze <beacon|host|file>', 'red')] }
    const target = args[0]
    if (target.toLowerCase() === 'beacon') {
      this.bridge.addFact('analyze:beacon')
      return {
        lines: [
          this.out('BEACON ANALYSIS — sensor mesh', 'green'),
          this.out('  source        10.0.9.66 (ghost-relay)', 'white'),
          this.out('  destination   172.31.9.13:443 (external)', 'white'),
          this.out('  local port    8443/tcp', 'white'),
          this.out('  interval      4.1-4.4s with DNS jitter', 'yellow'),
          this.out('  SNI           nx-13.ghost.internal', 'white'),
          this.out('  bytes/session ~3.2 KiB, nightly at 03:14', 'white'),
          this.out(''),
          this.out('verdict: covert channel, not a sensor heartbeat.', 'red'),
          this.out('the relay is not in your topology yet. trace 172.31.9.13 to reveal it.', 'dim'),
        ],
      }
    }
    const host = findHost(target)
    if (host) {
      if (host.id === 'db-01') {
        this.bridge.addFact('analyze:db-01')
        return {
          lines: [
            this.out('PASSWORD AUDIT — db-01', 'green'),
            this.out('  account   recovery', 'white'),
            this.out('  hash      9f2c71a413be00da5d44e10788b32219 (md5, simulated)', 'white'),
            this.out(`  identified ${identifyHash('9f2c71a413be00da5d44e10788b32219').name} — ${identifyHash('9f2c71a413be00da5d44e10788b32219').note}`, 'dim'),
            this.out('  policy    legacy, no rate limit, no MFA', 'red'),
            this.out(''),
            this.out('a simulated dictionary run will not help here. the recovery phrase', 'yellow'),
            this.out('was a Caesar cipher. use the Cipher Lab instead.', 'yellow'),
          ],
        }
      }
      return {
        lines: [
          this.out(`ANALYSIS — ${host.id}`, 'green'),
          this.out(`  risk ${host.password ? 'elevated (password auth)' : 'low (no exposed credentials)'}`, 'white'),
          this.out(`  services ${host.services.filter((s) => s.state === 'open').length} open`, 'dim'),
          this.out('  no malware, no real traffic. this is a simulation analysis.', 'dim'),
        ],
      }
    }
    const path = resolvePath(target, this.cwd)
    if (path === '/var/vault/archive.enc') {
      this.bridge.addFact('analyze:/var/vault/archive.enc')
      return {
        lines: [
          this.out('FILE ANALYSIS — /var/vault/archive.enc', 'green'),
          this.out('  signature    SIMULATED-AES256', 'white'),
          this.out('  mode         sealed envelope (keyed)', 'white'),
          this.out('  key source   /var/vault/key.b64 (base64 envelope)', 'yellow'),
          this.out('  metadata     author=ghost-relay created=2026-11-02T03:14Z', 'white'),
          this.out(''),
          this.out('encryption is reversible only with the key. base64 is not encryption.', 'dim'),
          this.out('decode key.b64 in the Cipher Lab, then decrypt the archive.', 'dim'),
        ],
      }
    }
    const node = this.fs.get(path)
    if (!node || node.type !== 'file') {
      return { lines: [this.out(`analyze: ${target}: nothing to analyze`, 'red')] }
    }
    this.bridge.addFact(`analyze:${path}`)
    return {
      lines: [
        this.out(`ANALYSIS — ${path}`, 'green'),
        this.out(`  size ${node.content.length} bytes · simulated metadata only`, 'dim'),
        this.out('  entropy measurement unavailable for synthetic blobs.', 'dim'),
      ],
    }
  }

  private cmdDecrypt(args: string[]): TermResult {
    if (args.length < 2) {
      return {
        lines: [
          this.out('usage: decrypt <file> <key>', 'red'),
          this.out('the key is a fictional passphrase recovered from a cipher puzzle.', 'dim'),
        ],
      }
    }
    const path = resolvePath(args[0], this.cwd)
    const key = args.slice(1).join(' ')
    const payload = ENCRYPTED_PAYLOADS[path]
    if (!payload) {
      return { lines: [this.out(`decrypt: ${path}: not a sealed payload`, 'red')] }
    }
    if (!this.fs.exists(path)) {
      return { lines: [this.out(`decrypt: ${path}: no such file`, 'red')] }
    }
    if (key.trim() !== payload.key) {
      return {
        lines: [
          this.out('decrypt: key rejected. envelope remains sealed.', 'red'),
          this.out('double-check the decoded passphrase (case and hyphens matter).', 'dim'),
        ],
      }
    }
    this.bridge.addFact(payload.fact)
    return { lines: payload.output.map((line) => this.out(line, line.startsWith('  ') ? 'white' : 'green')) }
  }

  private cmdCrack(args: string[]): TermResult {
    if (!args[0]) return { lines: [this.out('usage: crack <hash|host>', 'red')] }
    const target = args[0]
    this.bridge.addFact(`crack:${target}`)
    const progress = [0.12, 0.38, 0.61, 0.88, 1]
    return {
      lines: [
        this.out(`simulated dictionary attack — target ${target}`, 'yellow'),
        this.out('wordlist: sim-rockyou (fictional, 12 entries)', 'dim'),
        ...progress.map((value) =>
          this.out(`  [${bar(value)}] ${Math.round(value * 100)}%  ${value * 12 | 0}/12 candidates`, 'dim'),
        ),
        this.out(''),
        this.out('attack stopped: the simulated corpus does not contain the phrase.', 'yellow'),
        this.out('this is deliberate. brute force is noisy, slow and usually the wrong lesson.', 'dim'),
        this.out('recover the cipher instead: the Cipher Lab has the note.', 'green'),
      ],
    }
  }

  private cmdTrace(args: string[]): TermResult {
    if (!args[0]) return { lines: [this.out('usage: trace <ip|host>', 'red')] }
    const host = findHost(args[0])
    if (!host) return { lines: [this.out(`trace: unknown destination '${args[0]}' in the model`, 'red')] }
    if (host.id === 'ext-13' && !this.has('scan:10.0.9.0/24')) {
      return {
        lines: [
          this.out('trace: no route in your bridge table.', 'red'),
          this.out('scan 10.0.9.0/24 first so the mesh is mapped.', 'dim'),
        ],
      }
    }
    if (host.subnet === '10.0.0.0/24' && !this.has('mission:m4:complete')) {
      return { lines: [this.out('trace: core subnet unreachable (ACL).', 'red')] }
    }
    if (!isVisible(host, this.bridge.facts) && host.id !== 'ext-13') {
      return { lines: [this.out(`trace: ${host.id} is not discoverable yet.`, 'red')] }
    }
    this.bridge.addFact(`trace:${host.ip}`)
    const hops = ROUTE_HOPS[host.id] ?? ['10.0.4.1', '10.0.4.2', host.ip]
    const lines: Line[] = [this.out(`traceroute to ${host.ip} (${host.id}) — simulation only`, 'green')]
    hops.forEach((hop, index) => {
      const latency = 3 + ((index * 17 + host.ip.length * 3) % 40)
      const external = hop.startsWith('172.')
      lines.push(
        this.out(
          ` ${String(index + 1).padStart(2)}  ${hop.padEnd(14)} ${latency} ms  ${external ? 'external relay (observe-only)' : 'mesh'}`,
          external ? 'red' : 'white',
        ),
      )
    })
    if (host.id === 'ext-13') {
      lines.push(this.out('', 'dim'))
      lines.push(this.out('trace complete: the exit is outside the perimeter but inside the model.', 'yellow'))
      lines.push(this.out('new topology nodes revealed: ghost-relay, ext-13.', 'green'))
    }
    return { lines }
  }

  private cmdProcesses(): TermResult {
    const rows = [
      ['1', 'sim-init', '0.0', '0.1', 'boots the sandbox'],
      ['42', 'hacker-core', '1.2', '4.8', 'simulation daemon'],
      ['128', 'term-bridge', '0.4', '1.9', `session ${this.sessionId}`],
      ['256', 'cipher-engine', '0.1', '0.6', 'encodings + ciphers'],
      ['512', 'net-model', '0.3', '2.2', `${visibleHosts(this.bridge.facts).length} hosts`],
      ['777', 'ghost-watch', '0.0', '0.3', 'easter egg guardian'],
    ]
    return {
      lines: [
        this.out('  PID  COMMAND        CPU%  MEM%  NOTE', 'purple'),
        ...rows.map(([pid, cmd, cpu, mem, note]) =>
          this.out(`  ${pid.padStart(4)} ${cmd.padEnd(13)} ${cpu.padStart(4)} ${mem.padStart(5)}  ${note}`, 'white'),
        ),
      ],
    }
  }

  private cmdMemory(): TermResult {
    const sessions = 1
    const used = 0.34 + sessions * 0.02
    return {
      lines: [
        this.out('MEMORY — simulated workstation', 'green'),
        this.out(`  [${bar(used)}] ${Math.round(used * 100)}% of 8192 MiB`, 'white'),
        this.out('  resident  hacker-core 384 MiB', 'dim'),
        this.out('  resident  net-model 212 MiB', 'dim'),
        this.out('  cache     cipher-engine 64 MiB', 'dim'),
        this.out('no real memory is allocated. the bar is honest fiction.', 'dim'),
      ],
    }
  }

  private cmdUptime(): TermResult {
    const seconds = Math.max(1, Math.floor((Date.now() - START_TIME) / 1000))
    const mins = Math.floor(seconds / 60)
    return {
      lines: [
        this.out(
          `up ${Math.floor(mins / 60)}h ${mins % 60}m ${seconds % 60}s · load 0.42 0.31 0.18 · sandbox pid isolated`,
          'white',
        ),
        this.out('the simulation is the only thing running.', 'dim'),
      ],
    }
  }

  private cmdLogs(args: string[]): TermResult {
    const flags = args.filter((arg) => arg.startsWith('--')).map((arg) => arg.slice(2))
    const all = flags.includes('all') || flags.length === 0
    const wanted = new Set(flags.length === 0 ? ['net', 'auth'] : flags)
    const sources: { flag: string; path: string; title: string }[] = [
      { flag: 'net', path: '/var/log/net.log', title: 'NETWORK LOG' },
      { flag: 'auth', path: '/var/log/auth.log', title: 'AUTH LOG' },
      { flag: 'ghost', path: '/var/log/ghost.log', title: 'GHOST LOG' },
    ]
    const lines: Line[] = []
    for (const source of sources) {
      if (!all && !wanted.has(source.flag)) continue
      const content = this.fs.readFile(source.path)
      if (!content) continue
      this.bridge.addFact(`read:${source.path}`)
      this.bridge.addFact(LOG_FACTS[source.path])
      lines.push(this.out(`== ${source.title} (${source.path}) ==`, 'purple'))
      content
        .trim()
        .split('\n')
        .forEach((line) => {
          const tone: Tone = /Failed|DENY|beacon|jitter|type=1326/i.test(line) ? 'yellow' : 'dim'
          lines.push(this.out(`  ${line}`, tone))
        })
      lines.push(this.out('', 'dim'))
    }
    if (lines.length === 0) {
      return { lines: [this.out('no log source matched those flags.', 'red')] }
    }
    lines.push(this.out('logs are fictional. evidence registered with the mission tracker.', 'dim'))
    return { lines }
  }

  private cmdTheme(args: string[]): TermResult {
    const theme = (args[0] ?? '').toLowerCase()
    if (!THEMES.includes(theme)) {
      return {
        lines: [
          this.out(`usage: theme <${THEMES.join('|')}>`, 'red'),
          this.out('the default is green. amber is for archivists.', 'dim'),
        ],
      }
    }
    this.bridge.setTheme?.(theme)
    this.bridge.addFact(`theme:${theme}`)
    return { lines: [this.out(`accent theme set to ${theme}.`, 'green')] }
  }

  private cmdNeofetch(): TermResult {
    return {
      lines: [
        this.out('        ▄▄▄▄▄        ghost@hacker.exe', 'green'),
        this.out('     ▄█████████▄     ------------------', 'green'),
        this.out('    ███▀     ▀███    OS: HackerOS 3.14 (simulation)', 'green'),
        this.out('   ███   ▄▄▄   ███   Shell: simsh 1.0', 'green'),
        this.out('   ███  █████  ███   Terminal: xterm.js', 'green'),
        this.out('    ███▄     ▄███    Network: fictional, offline', 'green'),
        this.out('     ▀█████████▀     Uptime: since you arrived', 'green'),
        this.out('        ▀▀▀▀▀        Theme: neon', 'green'),
        this.out('', 'dim'),
        this.out('no real system was inspected to produce this banner.', 'dim'),
      ],
    }
  }

  cmdEasterEgg(name: string): TermResult {
    switch (name) {
      case 'sudo':
        this.bridge.addFact('egg:sudo')
        return {
          lines: [
            this.out('ghost is not in the sudoers file. This incident has been logged.', 'red'),
            this.out('(and the incident log is as fictional as the sudoers file)', 'dim'),
          ],
        }
      case 'matrix':
        this.bridge.addFacts(['egg:matrix'])
        return {
          lines: Array.from({ length: 8 }, (_, index) =>
            this.out(
              Array.from({ length: 46 }, (_, i) => '01アイウエオカキクケコ'[(i * 7 + index * 13) % 20]).join(''),
              index % 3 === 0 ? 'green' : 'dim',
            ),
          ),
        }
      case 'ghost':
        this.bridge.addFact('egg:ghost')
        return {
          lines: [
            this.out('ghost: you called?', 'purple'),
            this.out('"the perimeter forgets. the core remembers. the archive is at /var/vault."', 'dim'),
            this.out('(a fictional administrator left this message. it is not a hint. probably.)', 'dim'),
          ],
        }
      case 'coffee':
        this.bridge.addFact('egg:coffee')
        return {
          lines: [
            this.out('brewing... [██████████] 100%', 'yellow'),
            this.out('caffeine.exe: simulation complete. productivity remains fictional.', 'dim'),
          ],
        }
      case 'rm':
        return {
          lines: [
            this.out('rm: destructive operations are disabled in the simulation.', 'red'),
            this.out('the virtual filesystem is rebuilt on reload anyway.', 'dim'),
          ],
        }
      default:
        this.bridge.addFact(`egg:${name}`)
        return {
          lines: [
            this.out(`${name}: not a registered command...`, 'yellow'),
            this.out('but the sandbox noted your curiosity.', 'dim'),
          ],
        }
    }
  }

  /** Tab completion: returns candidate list and the best completed line. */
  completeLine(input: string): { line: string; candidates: string[] } {
    const trailingSpace = /\s$/.test(input)
    const tokens = input.split(/\s+/).filter(Boolean)
    const isFirstToken = tokens.length <= 1 && !trailingSpace
    const prefix = trailingSpace ? '' : tokens[tokens.length - 1] ?? ''

    if (isFirstToken) {
      const candidates = COMMAND_NAMES.filter((name) => name.startsWith(prefix))
      return this.buildCompletion(input, prefix, candidates, true)
    }

    const command = tokens[0]
    let pool: string[] = []
    if (['cd', 'ls', 'cat', 'tree', 'inspect', 'analyze'].includes(command)) {
      pool = this.pathCandidates(prefix)
    }
    if (['connect', 'inspect', 'trace', 'analyze', 'crack'].includes(command)) {
      pool = pool.concat(visibleHosts(this.bridge.facts).flatMap((host) => [host.id, host.ip]))
    }
    if (command === 'decrypt') {
      pool = this.pathCandidates(prefix).concat(['vault-key-7781', 'PHANTOM-PROTOCOL'])
    }
    if (['logs', 'theme', 'help'].includes(command)) {
      if (command === 'logs') pool = ['--net', '--auth', '--ghost', '--all']
      if (command === 'theme') pool = THEMES
      if (command === 'help') pool = COMMAND_NAMES
    }
    const candidates = Array.from(new Set(pool.filter((item) => item.startsWith(prefix)))).sort()
    return this.buildCompletion(input, prefix, candidates, false)
  }

  private buildCompletion(
    input: string,
    prefix: string,
    candidates: string[],
    appendSpace: boolean,
  ): { line: string; candidates: string[] } {
    const base = input.slice(0, input.length - prefix.length)
    if (candidates.length === 1) {
      return { line: `${base}${candidates[0]}${appendSpace ? ' ' : ''}`, candidates }
    }
    if (candidates.length > 1) {
      let common = candidates[0]
      for (const candidate of candidates) {
        while (!candidate.startsWith(common)) common = common.slice(0, -1)
      }
      return { line: `${base}${common}`, candidates }
    }
    return { line: input, candidates: [] }
  }

  private pathCandidates(prefix: string): string[] {
    const absolutePrefix = prefix.startsWith('/') || prefix.startsWith('~')
    const rawDir = absolutePrefix ? dirname(prefix.replace(/^~/, '/home/ghost')) : '.'
    const dirPath = resolvePath(rawDir, this.cwd)
    const namePrefix = prefix.split('/').pop() ?? ''
    const node = this.fs.get(dirPath)
    if (!node || node.type !== 'dir') return []
    return this.fs
      .list(dirPath, true)
      .filter((child) => child.name.startsWith(namePrefix))
      .map((child) => {
        if (absolutePrefix) {
          const base = dirPath === '/' ? '' : dirPath
          return `${base}/${child.name}${child.type === 'dir' ? '/' : ''}`
        }
        return `${child.name}${child.type === 'dir' ? '/' : ''}`
      })
  }
}

/** Exposed for tests: answers "is this command allowlisted?". */
export function isAllowlisted(command: string): boolean {
  return COMMAND_NAMES.includes(command)
}

/** Exposed for tests: password strength helper reuse. */
export { passwordStrength }

export function objectiveFactForMission(missionId: string, objectiveId: string): string | undefined {
  return MISSION_MAP[missionId]?.objectives.find((objective) => objective.id === objectiveId)?.requires[0]
}

export function hostForIp(ip: string) {
  return findHost(ip)
}

export function basenameSafe(path: string): string {
  return basename(path)
}
