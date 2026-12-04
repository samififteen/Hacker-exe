import { describe, expect, it } from 'vitest'
import {
  M1_PASSWORD,
  M2_KEY,
  M5_PASSPHRASE,
  MISSION_PUZZLES,
  b64decode,
  b64encode,
  caesar,
  checkAnswer,
  fromBinary,
  fromHex,
  identifyHash,
  passwordStrength,
  randomChallenge,
  toBinary,
  toHex,
  transform,
  vigenere,
} from '../src/sim/crypto'
import { mulberry32 } from '../src/lib/random'

describe('ciphers and codecs', () => {
  it('round-trips a Caesar cipher and preserves digits', () => {
    const encoded = caesar(M1_PASSWORD, 4)
    expect(encoded).not.toBe(M1_PASSWORD)
    expect(caesar(encoded, -4)).toBe(M1_PASSWORD)
    expect(encoded).toContain('7')
  })

  it('round-trips Vigenère with a keyword', () => {
    const encoded = vigenere(M5_PASSPHRASE, 'ghost', 'encode')
    expect(vigenere(encoded, 'ghost', 'decode')).toBe(M5_PASSPHRASE)
  })

  it('round-trips base64 including unicode', () => {
    const text = 'ghost ✅ packet'
    expect(b64decode(b64encode(text))).toBe(text)
    expect(b64decode('!!!')).toBeNull()
  })

  it('round-trips binary and hex', () => {
    const text = 'firewall-42'
    expect(fromBinary(toBinary(text))).toBe(text)
    expect(fromHex(toHex(text))).toBe(text)
    expect(fromBinary('101')).toBeNull()
    expect(fromHex('zz')).toBeNull()
  })

  it('validates shift/key inputs through the codec API', () => {
    expect(transform('caesar', 'encode', 'abc', 'x').error).toBeDefined()
    expect(transform('vigenere', 'encode', 'abc', '').error).toBeDefined()
    expect(transform('base64', 'encode', 'abc', '').output).toBe(b64encode('abc'))
    expect(transform('hex', 'decode', '6869', '').output).toBe('hi')
  })
})

describe('analysis helpers', () => {
  it('identifies common hash lengths', () => {
    expect(identifyHash('a'.repeat(32)).name).toBe('MD5')
    expect(identifyHash('a'.repeat(40)).name).toBe('SHA-1')
    expect(identifyHash('a'.repeat(64)).name).toBe('SHA-256')
    expect(identifyHash('a'.repeat(128)).name).toBe('SHA-512')
    expect(identifyHash('$2b$12$abcdefghijklmnopqrstuv').name).toBe('bcrypt')
    expect(identifyHash('not-a-hash').name).toBe('unknown')
  })

  it('flags common passwords and rewards length and variety', () => {
    expect(passwordStrength('password').crushed).toBe(true)
    expect(passwordStrength('password').score).toBeLessThanOrEqual(1)
    const strong = passwordStrength('Tr0ub4dor&3-Vault!x9')
    expect(strong.score).toBeGreaterThanOrEqual(4)
    expect(strong.suggestions.length).toBeGreaterThan(0)
    expect(passwordStrength('aaaaaaaaaaaa').suggestions.join(' ')).toContain('repeated')
  })
})

describe('mission puzzles', () => {
  it('has consistent, solvable mission ciphers', () => {
    const m1 = MISSION_PUZZLES.find((puzzle) => puzzle.id === 'm1-password')!
    const m2 = MISSION_PUZZLES.find((puzzle) => puzzle.id === 'm2-key')!
    const m5 = MISSION_PUZZLES.find((puzzle) => puzzle.id === 'm5-passphrase')!

    expect(caesar(m1.encoded, -4)).toBe(M1_PASSWORD)
    expect(b64decode(m2.encoded)).toBe(M2_KEY)
    expect(vigenere(m5.encoded, 'ghost', 'decode')).toBe(M5_PASSPHRASE)
    expect(checkAnswer(m1.answer, m1.answer.toLowerCase())).toBe(true)
    expect(checkAnswer(m1.answer, 'wrong')).toBe(false)
  })
})

describe('practice challenge generator', () => {
  it('is deterministic for a given seed and always has an answer', () => {
    const a = randomChallenge(mulberry32(42))
    const b = randomChallenge(mulberry32(42))
    expect(a.id).toBe(b.id)
    expect(a.answer.length).toBeGreaterThan(0)
    expect(a.encoded.length).toBeGreaterThan(0)
  })

  it('generates decodable challenges', () => {
    for (let seed = 1; seed < 30; seed += 1) {
      const challenge = randomChallenge(mulberry32(seed))
      if (challenge.kind === 'base64') expect(b64decode(challenge.encoded)).toBe(challenge.answer)
      if (challenge.kind === 'binary') expect(fromBinary(challenge.encoded)).toBe(challenge.answer)
      if (challenge.kind === 'hex') expect(fromHex(challenge.encoded)).toBe(challenge.answer)
      if (challenge.kind === 'caesar') {
        const shift = Number(challenge.title.split(' ').pop())
        expect(caesar(challenge.encoded, -shift)).toBe(challenge.answer)
      }
    }
  })
})
