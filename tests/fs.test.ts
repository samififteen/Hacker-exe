import { describe, expect, it } from 'vitest'
import { createFS, resolvePath, VirtualFS, dir, file } from '../src/sim/fs'

describe('virtual filesystem', () => {
  it('normalises relative and absolute paths', () => {
    expect(resolvePath('..', '/home/ghost')).toBe('/home')
    expect(resolvePath('~/notes.txt', '/')).toBe('/home/ghost/notes.txt')
    expect(resolvePath('/var/log/../log/net.log', '/home/ghost')).toBe('/var/log/net.log')
    expect(resolvePath('projects', '/home/ghost')).toBe('/home/ghost/projects')
  })

  it('never escapes the simulation root', () => {
    expect(resolvePath('../../../../../../etc/passwd', '/home/ghost')).toBe('/etc/passwd')
    const fs = createFS()
    expect(fs.exists('/etc/passwd')).toBe(false)
    expect(fs.exists('/home/ghost/notes.txt')).toBe(true)
  })

  it('reads seeded mission content', () => {
    const fs = createFS()
    const notes = fs.readFile('/home/ghost/notes.txt')
    expect(notes).toContain('FIELD NOTES')
    expect(fs.readFile('/var/vault/README.md')).toContain('archive.enc')
    expect(fs.readFile('/home/ghost/.ghost.key')).toContain('ghost-protocol')
  })

  it('hides dotfiles from default listings', () => {
    const fs = createFS()
    const visible = fs.list('/home/ghost')
    expect(visible.map((node) => node.name)).not.toContain('.ghost.key')
    const all = fs.list('/home/ghost', true)
    expect(all.map((node) => node.name)).toContain('.ghost.key')
  })

  it('creates directories and refuses duplicates', () => {
    const fs = createFS()
    expect(fs.mkdir('/var/tmp/recon').ok).toBe(true)
    expect(fs.mkdir('/var/tmp/recon').ok).toBe(false)
    expect(fs.mkdir('/nope/recon').ok).toBe(false)
  })

  it('renders a tree without hidden files', () => {
    const fs = createFS()
    const tree = fs.tree('/var')
    expect(tree.join('\n')).toContain('archive.enc')
    expect(tree.join('\n')).not.toContain('.ghost.key')
  })

  it('supports a minimal custom tree', () => {
    const fs = new VirtualFS(dir('/', [dir('a', [file('b.txt', 'hello')])]))
    expect(fs.readFile('/a/b.txt')).toBe('hello')
    expect(fs.get('/a')?.type).toBe('dir')
    expect(fs.list('/missing')).toEqual([])
  })
})
