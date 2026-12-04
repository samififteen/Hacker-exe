import { describe, expect, it } from 'vitest'
import { TerminalSession, isAllowlisted } from '../src/sim/terminal'
import { makeBridge, textOf } from './helpers'

function session() {
  const bridge = makeBridge()
  return { session: new TerminalSession(bridge), bridge }
}

describe('terminal interpreter', () => {
  it('lists the seeded home directory', () => {
    const { session: shell } = session()
    const output = textOf(shell.execute('ls'))
    expect(output).toContain('notes.txt')
    expect(output).toContain('projects/')
  })

  it('navigates the virtual filesystem and prints the working directory', () => {
    const { session: shell } = session()
    shell.execute('cd /var/vault')
    expect(textOf(shell.execute('pwd'))).toContain('/var/vault')
    expect(textOf(shell.execute('ls'))).toContain('archive.enc')
    shell.execute('cd ..')
    expect(textOf(shell.execute('pwd'))).toContain('/var')
  })

  it('rejects unknown commands instead of forwarding them', () => {
    const { session: shell } = session()
    const output = textOf(shell.execute('nmap 10.0.4.0/24'))
    expect(output).toContain('command not found')
    expect(isAllowlisted('nmap')).toBe(false)
  })

  it('blocks shell metacharacters and chaining', () => {
    const { session: shell } = session()
    const output = textOf(shell.execute('ls; rm -rf /'))
    expect(output).toContain('shell operators are disabled')
    expect(textOf(shell.execute('pwd'))).toContain('/home/ghost')
  })

  it('refuses destructive-host style arguments and keeps the filesystem intact', () => {
    const { session: shell } = session()
    shell.execute('rm -rf /home')
    expect(textOf(shell.execute('cat /home/ghost/notes.txt'))).toContain('FIELD NOTES')
  })

  it('supports help and command manuals', () => {
    const { session: shell } = session()
    const help = textOf(shell.execute('help'))
    expect(help).toContain('scan')
    expect(help).toContain('decrypt')
    const manual = textOf(shell.execute('help scan'))
    expect(manual).toContain('simulated subnet')
  })

  it('scans only modelled subnets and records the discovery', () => {
    const { session: shell, bridge } = session()
    const rejected = textOf(shell.execute('scan 8.8.8.8'))
    expect(rejected).toContain('no route')
    expect(bridge.facts).toHaveLength(0)

    const output = textOf(shell.execute('scan 10.0.4.0/24'))
    expect(output).toContain('db-01')
    expect(output).toContain('10.0.4.15')
    expect(bridge.facts).toContain('scan:10.0.4.0/24')
  })

  it('inspects hosts and registers the objective fact', () => {
    const { session: shell, bridge } = session()
    const output = textOf(shell.execute('inspect db-01'))
    expect(output).toContain('postgresql')
    expect(bridge.facts).toContain('inspect:db-01')
  })

  it('requires the correct recovery phrase to connect', () => {
    const { session: shell, bridge } = session()
    const failed = textOf(shell.execute('connect db-01 --password WRONG'))
    expect(failed).toContain('authentication failed')
    expect(bridge.facts).not.toContain('connect:db-01')

    const ok = textOf(shell.execute('connect db-01 --password NEBULA-7'))
    expect(ok).toContain('connected to db-01')
    expect(bridge.facts).toContain('connect:db-01')
    expect(shell.prompt()).toContain('db-01')
    shell.execute('disconnect')
    expect(shell.prompt()).toContain('hacker.exe')
  })

  it('never connects to the external relay', () => {
    const { session: shell, bridge } = session()
    shell.execute('scan 10.0.9.0/24')
    shell.execute('trace 172.31.9.13')
    const output = textOf(shell.execute('connect ext-13'))
    expect(output).toContain('observe-only')
    expect(bridge.facts).not.toContain('connect:ext-13')
  })

  it('rejects wrong decryption keys and accepts the real one', () => {
    const { session: shell, bridge } = session()
    const wrong = textOf(shell.execute('decrypt /var/vault/archive.enc nope'))
    expect(wrong).toContain('key rejected')
    expect(bridge.facts).not.toContain('decrypt:/var/vault/archive.enc')

    const ok = textOf(shell.execute('decrypt /var/vault/archive.enc vault-key-7781'))
    expect(ok).toContain('MEMO // GHOST SIGNAL')
    expect(bridge.facts).toContain('decrypt:/var/vault/archive.enc')
  })

  it('requires the mesh scan before tracing the external relay', () => {
    const { session: shell, bridge } = session()
    const blocked = textOf(shell.execute('trace 172.31.9.13'))
    expect(blocked).toContain('no route')
    expect(bridge.facts).not.toContain('trace:172.31.9.13')

    shell.execute('scan 10.0.9.0/24')
    const traced = textOf(shell.execute('trace 172.31.9.13'))
    expect(traced).toContain('172.31.9.13')
    expect(bridge.facts).toContain('trace:172.31.9.13')
  })

  it('gates the core subnet behind the forensic case', () => {
    const { session: shell, bridge } = session()
    expect(textOf(shell.execute('scan 10.0.0.0/24'))).toContain('ACL denies')
    expect(bridge.facts).not.toContain('scan:10.0.0.0/24')
    bridge.addFact('mission:m4:complete')
    expect(textOf(shell.execute('scan 10.0.0.0/24'))).toContain('core-01')
    expect(bridge.facts).toContain('scan:10.0.0.0/24')
  })

  it('writes logs and logs facts for forensic evidence', () => {
    const { session: shell, bridge } = session()
    const output = textOf(shell.execute('logs --net'))
    expect(output).toContain('beacon')
    expect(bridge.facts).toContain('logs:net')
    expect(bridge.facts).toContain('read:/var/log/net.log')
  })

  it('reveals hidden files only with ls -a', () => {
    const { session: shell, bridge } = session()
    expect(textOf(shell.execute('ls'))).not.toContain('.ghost.key')
    expect(textOf(shell.execute('ls -a'))).toContain('.ghost.key')
    shell.execute('cat /home/ghost/.ghost.key')
    expect(bridge.facts).toContain('read:/home/ghost/.ghost.key')
  })

  it('creates directories in the isolated filesystem', () => {
    const { session: shell } = session()
    shell.execute('mkdir recon')
    expect(textOf(shell.execute('ls'))).toContain('recon/')
    shell.execute('cd recon')
    expect(textOf(shell.execute('pwd'))).toContain('/home/ghost/recon')
  })

  it('completes commands and paths on tab', () => {
    const { session: shell } = session()
    const command = shell.completeLine('sca')
    expect(command.line).toBe('scan ')
    const path = shell.completeLine('cat /var/vaul')
    expect(path.line).toContain('/var/vault/')
    expect(path.candidates.length).toBeGreaterThan(0)
  })

  it('handles easter eggs without side effects', () => {
    const { session: shell, bridge } = session()
    expect(textOf(shell.execute('sudo'))).toContain('not in the sudoers file')
    expect(bridge.facts).toContain('egg:sudo')
    expect(textOf(shell.execute('coffee'))).toContain('caffeine.exe')
  })

  it('switches accents through the theme command', () => {
    const { session: shell, bridge } = session()
    const output = textOf(shell.execute('theme amber'))
    expect(output).toContain('amber')
    expect(bridge.themes).toContain('amber')
    expect(textOf(shell.execute('theme neon'))).toContain('usage')
  })

  it('exits the session cleanly', () => {
    const { session: shell } = session()
    const result = shell.execute('exit')
    expect(result.exit).toBe(true)
  })
})
