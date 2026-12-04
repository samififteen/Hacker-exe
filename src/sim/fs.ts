import { b64encode, caesar } from './crypto'

export interface SimFile {
  type: 'file'
  name: string
  content: string
  meta?: Record<string, string>
  hidden?: boolean
}

export interface SimDir {
  type: 'dir'
  name: string
  children: Record<string, SimNode>
}

export type SimNode = SimFile | SimDir

export function file(name: string, content: string, meta?: Record<string, string>, hidden = false): SimFile {
  return { type: 'file', name, content, meta, hidden }
}

export function dir(name: string, children: SimNode[]): SimDir {
  const map: Record<string, SimNode> = {}
  for (const child of children) map[child.name] = child
  return { type: 'dir', name, children: map }
}

/** Normalises a path against a current working directory. Never touches the host. */
export function resolvePath(input: string, cwd: string): string {
  let raw = (input || '.').trim()
  if (raw === '~' || raw.startsWith('~/')) raw = `/home/ghost${raw.slice(1)}`
  const base = raw.startsWith('/') ? [] : cwd.split('/').filter(Boolean)
  const parts = [...base]
  for (const segment of raw.split('/')) {
    if (!segment || segment === '.') continue
    if (segment === '..') {
      parts.pop()
      continue
    }
    parts.push(segment)
  }
  return '/' + parts.join('/')
}

export function dirname(path: string): string {
  const parts = path.split('/').filter(Boolean)
  parts.pop()
  return '/' + parts.join('/')
}

export function basename(path: string): string {
  const parts = path.split('/').filter(Boolean)
  return parts[parts.length - 1] ?? '/'
}

export class VirtualFS {
  root: SimDir

  constructor(root: SimDir) {
    this.root = root
  }

  get(path: string): SimNode | null {
    if (path === '/') return this.root
    let node: SimNode = this.root
    for (const part of path.split('/').filter(Boolean)) {
      if (node.type !== 'dir') return null
      const next: SimNode | undefined = node.children[part]
      if (!next) return null
      node = next
    }
    return node
  }

  exists(path: string): boolean {
    return this.get(path) !== null
  }

  readFile(path: string): string | null {
    const node = this.get(path)
    return node && node.type === 'file' ? node.content : null
  }

  list(path: string, all = false): SimNode[] {
    const node = this.get(path)
    if (!node || node.type !== 'dir') return []
    return Object.values(node.children)
      .filter((child) => all || !(child.type === 'file' ? child.hidden : false))
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  mkdir(path: string): { ok: boolean; error?: string } {
    if (path === '/' || this.exists(path)) return { ok: false, error: 'File exists.' }
    const parent = this.get(dirname(path))
    if (!parent || parent.type !== 'dir') return { ok: false, error: 'No such directory.' }
    const name = basename(path)
    if (!name) return { ok: false, error: 'Invalid path.' }
    parent.children[name] = dir(name, [])
    return { ok: true }
  }

  writeFile(path: string, content: string): { ok: boolean; error?: string } {
    const parent = this.get(dirname(path))
    if (!parent || parent.type !== 'dir') return { ok: false, error: 'No such directory.' }
    const name = basename(path)
    const existing = parent.children[name]
    if (existing && existing.type === 'dir') return { ok: false, error: 'Is a directory.' }
    parent.children[name] = file(name, content)
    return { ok: true }
  }

  tree(path: string, maxDepth = 4): string[] {
    const lines: string[] = []
    const walk = (node: SimNode, prefix: string, depth: number) => {
      if (depth > maxDepth) return
      if (node.type === 'dir') {
        const children = Object.values(node.children)
          .filter((c) => !(c.type === 'file' && c.hidden))
          .sort((a, b) => a.name.localeCompare(b.name))
        children.forEach((child, index) => {
          const last = index === children.length - 1
          lines.push(`${prefix}${last ? '└── ' : '├── '}${child.name}${child.type === 'dir' ? '/' : ''}`)
          if (child.type === 'dir') walk(child, `${prefix}${last ? '    ' : '│   '}`, depth + 1)
        })
      }
    }
    const start = this.get(path)
    if (start) {
      lines.push(path)
      walk(start, '', 1)
    }
    return lines
  }

  /** Flat list of file paths, used for discovery and tests. */
  allFiles(path = '/', acc: string[] = []): string[] {
    const node = this.get(path)
    if (!node) return acc
    if (node.type === 'file') {
      acc.push(path)
      return acc
    }
    for (const [name, child] of Object.entries(node.children)) {
      this.allFiles(`${path === '/' ? '' : path}/${name}`, acc)
      if (child.type === 'dir' && name === '') acc.pop()
    }
    return acc
  }
}

const AUTH_LOG = `[2026-11-28T22:14:03Z] sshd[4011]: Accepted publickey for analyst from 10.0.4.21 port 51244
[2026-11-28T22:19:55Z] sudo: analyst : TTY=pts/0 ; PWD=/var/www ; COMMAND=/bin/systemctl status nginx
[2026-11-29T03:14:07Z] sshd[8821]: Failed password for root from 10.0.4.99 port 44112
[2026-11-29T03:14:09Z] sshd[8821]: Failed password for root from 10.0.4.99 port 44112
[2026-11-29T03:14:12Z] sshd[8821]: Failed password for root from 10.0.4.99 port 44112
[2026-11-29T03:14:16Z] sshd[8822]: Failed password for admin from 10.0.4.99 port 44118
[2026-11-29T03:15:02Z] sshd[8822]: Accepted password for admin from 10.0.4.99 port 44118
[2026-11-29T03:16:44Z] useradd[8830]: new user: name=svc-maint, UID=1042
[2026-11-29T03:17:21Z] sudo: admin : TTY=pts/2 ; PWD=/ ; COMMAND=/usr/bin/chmod 777 /var/backups
[2026-11-29T04:02:11Z] CRON[8899]: (root) CMD (/opt/tools/cache_clean --quiet)
[2026-11-29T07:41:30Z] sshd[9102]: Accepted publickey for analyst from 10.0.4.21 port 55802
[2026-11-30T01:12:48Z] kernel: audit: type=1326 audit(1700000000.0): auid=1042
`

const NET_LOG = `[2026-11-27T18:00:03Z] edge-gw DNS query sensor-2 -> dns.ghost.internal A 10.0.4.10
[2026-11-28T02:00:04Z] edge-gw DNS query sensor-2 -> dns.ghost.internal A 10.0.4.10
[2026-11-29T03:14:00Z] ghost-relay TCP 10.0.9.66:8443 -> 172.31.9.13:443 ESTABLISHED bytes=3184
[2026-11-29T03:14:05Z] ghost-relay TLS SNI=nx-13.ghost.internal ja3=a0f2c1b9 cipher=TLS_AES_256_GCM
[2026-11-29T03:14:40Z] ghost-relay DNS query nx-13.ghost.internal A 172.31.9.13 (beacon jitter 4.2s)
[2026-11-29T03:15:20Z] ghost-relay DNS query nx-13.ghost.internal A 172.31.9.13 (beacon jitter 4.4s)
[2026-11-29T03:16:01Z] ghost-relay DNS query nx-13.ghost.internal A 172.31.9.13 (beacon jitter 4.1s)
[2026-11-29T03:17:33Z] core-gw ACL DENY 10.0.9.0/24 -> 10.0.0.0/24 proto=tcp dport=5432
[2026-11-29T09:44:19Z] edge-gw TCP 10.0.4.21:52100 -> 10.0.4.10:443 ESTABLISHED
[2026-11-30T03:14:02Z] ghost-relay TCP 10.0.9.66:8443 -> 172.31.9.13:443 ESTABLISHED bytes=3201
`

const GHOST_LOG = `[SIGNAL] carrier lock acquired on 10.0.9.66
[TRACE ] hop 3 latency anomaly: 244ms (baseline 12ms)
[NOTE  ] the relay repeats three packets every night. It is not a coincidence.
[GHOST ] You are close. The core mirrors what the perimeter forgets.
`

const AUTH_HINT = `# SECURITY NOTICE — LEGACY DB (fictional)

The legacy database db-01 still permits password authentication for the
recovery account. The recovery phrase was written down by the previous
administrator and encoded with a Caesar shift of 4. It is in your notes.

Do not attempt this against a real system. Weak passwords and legacy
protocols like this are exactly why key-based auth and segmentation exist.
`

const VAULT_README = `VAULT MANIFEST // node db-01
===============================
archive.enc   AES-256 simulation envelope, sealed 2026-11-02
key.b64       base64 key envelope (yes, really)

Procedure:
  1. decode key.b64 in the cipher lab
  2. analyze archive.enc  (metadata only, do not cat encrypted blobs)
  3. decrypt /var/vault/archive.enc <key>

The archive belongs to the "Ghost Signal" case. Handle it accordingly.
`

const ARCHIVE_BLOB = `\\x89ENC\\x00\\x02SIMULATED-AES256\\x00\\x1f
9f 2c 71 a4 13 be 00 da 5d 44 e1 07 88 b3 22 19
c0 4d aa 77 61 f2 9b 3e 58 0e 91 cc 39 7e 12 8d
... 2,184 more bytes ...
[encrypted payload — use the decrypt command with the vault key]
`

export const ENCRYPTED_PAYLOADS: Record<
  string,
  { key: string; output: string[]; fact: string; label: string }
> = {
  '/var/vault/archive.enc': {
    key: 'vault-key-7781',
    label: 'ARCHIVE',
    fact: 'decrypt:/var/vault/archive.enc',
    output: [
      'decrypt: key accepted. Unsealing simulated AES-256 envelope...',
      '  archive/manifest.json .......... recovered',
      '  archive/ghost_route.dot ........ recovered',
      '  archive/memo.txt ............... recovered',
      '',
      'MEMO // GHOST SIGNAL',
      '"The relay at 10.0.9.66 is not ours. It beacons to 172.31.9.13',
      ' every night at 03:14 and fakes DNS jitter to look like a sensor.',
      ' The core mirror at 10.0.0.66 still trusts the old phantoms.',
      ' If this archive is open, you already know too much."',
      '',
    ],
  },
  '/ghost/final.vault': {
    key: 'PHANTOM-PROTOCOL',
    label: 'FINAL VAULT',
    fact: 'decrypt:/ghost/final.vault',
    output: [
      'decrypt: final vault accepted the phantom passphrase.',
      '',
      '  ┌──────────────────────────────────────────────┐',
      '  │  PROTOCOL COMPLETE — GHOST PROTOCOL          │',
      '  │  You restored the mirror core without        │',
      '  │  touching a single real packet.              │',
      '  │  The simulation remembers.                   │',
      '  └──────────────────────────────────────────────┘',
      '',
      'Recovered artifact: /ghost/README.txt (unlocked)',
    ],
  },
}

export function createFS(): VirtualFS {
  const root = dir('/', [
    dir('home', [
      dir('ghost', [
        file(
          'notes.txt',
          `FIELD NOTES — ghost@hacker.exe
================================
01  The forgotten test server still answers on 10.0.4.0/24.
    Their admin left a recovery phrase as a Caesar cipher (shift 4).
    Decode it in the cipher lab, then: connect db-01 --password <phrase>

02  /var/vault holds an encrypted archive. The key file is base64.
    Decode it in the cipher lab, then:
    decrypt /var/vault/archive.enc <key>

03  Something is beaconing out of 10.0.9.0/24.
    scan 10.0.9.0/24 -> logs --net -> analyze beacon -> trace 172.31.9.13

04  The auth logs on this box are not the whole story.
    Open the Forensics Lab and reconstruct the breach timeline.

05  /ghost/final.vault is sealed by the phantom protocol.
    Everything you learned gets you in. Nothing else will.

-- admin note: stop leaving these in /home. (this one is a simulation, it's fine)
`,
        ),
        file('.profile', `# ghost profile
export PS1="ghost@hacker.exe:\\w$ "
alias scan='scan --passive'
# if you are reading this: the corpus is a lie, the packets are honest.
`),
        file(
          '.ghost.key',
          `ghost-protocol // class-7 clearance
"Seven protocols. One mirror. The perimeter forgets; the core remembers."
This file is not listed without ls -a. Some things are meant to be found.
`,
          { owner: 'ghost', mode: '0400' },
          true,
        ),
        dir('projects', [
          file(
            'trace.py',
            `#!/usr/bin/env python3
"""Simulation-only tracer stub. Never imported by the terminal."""
HOPS = ["10.0.4.1", "10.0.4.2", "10.0.9.1", "10.0.9.66", "172.31.9.13"]

def trace(target: str) -> list[str]:
    return [f"{i+1:>2}  {hop}" for i, hop in enumerate(HOPS)]
`,
            { owner: 'ghost', mode: '0755' },
          ),
        ]),
      ]),
    ]),
    dir('etc', [
      file('motd', `HACKER.EXE SIMULATION KERNEL v3.14.7
All hosts, networks and credentials are fictional.
No packet from this shell can leave the simulation.
`),
      file(
        'hosts',
        `10.0.4.1    gw-01.edge.ghost.internal
10.0.4.2    fw-01.edge.ghost.internal
10.0.4.10   srv-01.edge.ghost.internal
10.0.4.15   db-01.edge.ghost.internal
10.0.9.66   ghost-relay.ghost.internal
10.0.0.66   core-01.ghost.internal
`,
      ),
      file(
        'recovery.notice',
        AUTH_HINT,
        { owner: 'root', mode: '0444' },
      ),
    ]),
    dir('var', [
      dir('log', [
        file('auth.log', AUTH_LOG, { owner: 'root', mode: '0640' }),
        file('net.log', NET_LOG, { owner: 'root', mode: '0640' }),
        file('ghost.log', GHOST_LOG, { owner: 'ghost', mode: '0640' }),
      ]),
      dir('vault', [
        file('README.md', VAULT_README),
        file('archive.enc', ARCHIVE_BLOB, { sealed: 'true', cipher: 'AES-256-SIM' }),
        file('key.b64', `${b64encode('vault-key-7781')}\n`),
      ]),
      dir('tmp', [file('scan_cache.tmp', '10.0.4.0/24  cached hosts=6  ts=2026-11-29T03:14:00Z\n')]),
    ]),
    dir('opt', [
      dir('tools', [
        file(
          'README.md',
          `SIMULATED TOOLBELT
------------------
recon:    scan, inspect, trace
access:   connect, crack (simulated dictionary only)
crypto:   analyze, decrypt
forensics: logs, forensics lab
Never real. Never external. Never yours to point at production.
`,
        ),
        file('hashcat.sim', '#!/bin/sim\n# simulated dictionary attack harness\necho "simulation only — no GPU, no targets, no packets"\n', {
          mode: '0755',
        }),
      ]),
    ]),
    dir('ghost', [
      file(
        'final.vault',
        `SEALED // PHANTOM PROTOCOL
cipher: Vigenere(core) + simulated AES-256
key hint: the phrase you recover from the phantom puzzle
attempts: 0x000000
`,
        { sealed: 'true' },
      ),
      file(
        'README.txt',
        `ghost protocol // postscript
-----------------------------
You finished the chain: recon, cipher, archive, signal, forensics.

What was real here: the reasoning. Caesar and Vigenere really do fall to
frequency analysis. Base64 really is not encryption. A 32-character hash
really is probably MD5. Beacon jitter really is a detection signal.

What was not real: every host, every IP, every credential, every packet.
Keep the reasoning. Leave the targets in the simulation.
`,
      ),
    ]),
  ])
  return new VirtualFS(root)
}

/** Files that are interesting to `cat`/discovery and should mention themselves. */
export const LOG_FACTS: Record<string, string> = {
  '/var/log/net.log': 'logs:net',
  '/var/log/auth.log': 'logs:auth',
  '/var/log/ghost.log': 'logs:ghost',
}
