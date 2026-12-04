import { pick, randInt } from '../lib/random'

/**
 * Educational crypto/encoding helpers.
 *
 * Everything here is real arithmetic on fictional data. Two rules are made
 * explicit in the UI and docs: encodings are reversible, hashing is one-way,
 * and "encryption" in this simulation is a keyed puzzle rather than real crypto.
 */

export type CipherMode = 'encode' | 'decode'

export function caesar(text: string, shift: number): string {
  const s = ((shift % 26) + 26) % 26
  return text.replace(/[a-z]/gi, (char) => {
    const base = char <= 'Z' ? 65 : 97
    return String.fromCharCode(((char.charCodeAt(0) - base + s) % 26) + base)
  })
}

export function vigenere(text: string, key: string, mode: CipherMode = 'encode'): string {
  const clean = key.toUpperCase().replace(/[^A-Z]/g, '')
  if (!clean) return text
  let index = 0
  return text.replace(/[a-z]/gi, (char) => {
    const base = char <= 'Z' ? 65 : 97
    const shift = clean.charCodeAt(index % clean.length) - 65
    index += 1
    const delta = mode === 'encode' ? shift : -shift
    return String.fromCharCode(((char.charCodeAt(0) - base + delta + 26) % 26) + base)
  })
}

export function b64encode(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}

export function b64decode(text: string): string | null {
  try {
    const binary = atob(text.trim().replace(/\s+/g, ''))
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
    return new TextDecoder().decode(bytes)
  } catch {
    return null
  }
}

/** Every UTF-8 byte as an 8-bit binary group. */
export function toBinary(text: string): string {
  return Array.from(new TextEncoder().encode(text))
    .map((byte) => byte.toString(2).padStart(8, '0'))
    .join(' ')
}

export function fromBinary(text: string): string | null {
  const clean = text.replace(/\s+/g, '')
  if (!clean || !/^[01]+$/.test(clean) || clean.length % 8 !== 0) return null
  const bytes = new Uint8Array(clean.length / 8)
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(clean.slice(i * 8, i * 8 + 8), 2)
  }
  return new TextDecoder().decode(bytes)
}

export function toHex(text: string): string {
  return Array.from(new TextEncoder().encode(text))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export function fromHex(text: string): string | null {
  const clean = text.replace(/\s+/g, '').toLowerCase()
  if (!clean || !/^[0-9a-f]+$/.test(clean) || clean.length % 2 !== 0) return null
  const bytes = new Uint8Array(clean.length / 2)
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16)
  }
  return new TextDecoder().decode(bytes)
}

export interface HashGuess {
  name: string
  confidence: 'high' | 'medium' | 'low'
  note: string
}

export function identifyHash(hash: string): HashGuess {
  const value = hash.trim()
  if (!/^[0-9a-f]+$/i.test(value)) {
    if (value.startsWith('$2')) {
      return { name: 'bcrypt', confidence: 'high', note: '60-character modular crypt format with a salt.' }
    }
    if (value.startsWith('$argon2')) {
      return { name: 'Argon2', confidence: 'high', note: 'Modern memory-hard password hash.' }
    }
    return { name: 'unknown', confidence: 'low', note: 'Not a recognised hexadecimal digest.' }
  }
  if (value.length === 32) return { name: 'MD5', confidence: 'high', note: '128-bit legacy digest. Fast and unsuitable for passwords.' }
  if (value.length === 40) return { name: 'SHA-1', confidence: 'high', note: '160-bit digest. Deprecated for security use.' }
  if (value.length === 64) return { name: 'SHA-256', confidence: 'high', note: '256-bit digest. Still safe for integrity checks.' }
  if (value.length === 128) return { name: 'SHA-512', confidence: 'high', note: '512-bit digest. Common on Linux systems.' }
  if (value.length === 16) return { name: 'DES crypt', confidence: 'medium', note: 'Legacy 64-bit crypt(3) hash.' }
  if (value.length === 8) return { name: 'CRC32', confidence: 'low', note: 'Checksum, not a cryptographic hash.' }
  return { name: 'unknown', confidence: 'low', note: 'No length signature matched a common algorithm.' }
}

const COMMON_PASSWORDS = [
  'password',
  '123456',
  'qwerty',
  'letmein',
  'admin',
  'welcome',
  'iloveyou',
  'monkey',
  'dragon',
  'hunter2',
]

export interface PasswordReport {
  score: number
  label: 'critical' | 'weak' | 'moderate' | 'strong' | 'fortress'
  entropy: number
  suggestions: string[]
  crushed: boolean
}

export function passwordStrength(password: string): PasswordReport {
  const suggestions: string[] = []
  const lower = password.toLowerCase()
  const crushed = COMMON_PASSWORDS.some((entry) => lower.includes(entry))
  const classes =
    (/[a-z]/.test(password) ? 1 : 0) +
    (/[A-Z]/.test(password) ? 1 : 0) +
    (/[0-9]/.test(password) ? 1 : 0) +
    (/[^a-zA-Z0-9]/.test(password) ? 1 : 0)
  const pool = classes === 0 ? 0 : 26 * classes + (classes >= 4 ? 33 : 0)
  const entropy = Math.round(password.length * Math.log2(Math.max(pool, 1)))

  if (password.length < 12) suggestions.push('Use at least 12 characters.')
  if (classes < 3) suggestions.push('Mix upper case, lower case, digits and symbols.')
  if (/(.)\1{2,}/.test(password)) suggestions.push('Avoid repeated characters such as "aaa".')
  if (/(19|20)\d{2}/.test(password)) suggestions.push('Avoid years and dates.')
  if (crushed) suggestions.push('This password contains a commonly breached phrase.')
  if (suggestions.length === 0) suggestions.push('Good. Store it in a password manager and enable MFA.')

  let score = 0
  if (password.length >= 8) score += 1
  if (password.length >= 12) score += 1
  if (password.length >= 16) score += 1
  if (classes >= 3) score += 1
  if (entropy >= 90) score += 1
  if (crushed) score = Math.min(score, 1)
  score = Math.max(0, Math.min(5, score))

  const labels: PasswordReport['label'][] = ['critical', 'weak', 'weak', 'moderate', 'strong', 'fortress']
  return { score, label: labels[score], entropy, suggestions, crushed }
}

export type PuzzleKind = 'caesar' | 'vigenere' | 'base64' | 'binary' | 'hex' | 'hash' | 'pattern' | 'strength'

export interface MissionPuzzle {
  id: string
  missionId: string
  kind: PuzzleKind
  title: string
  prompt: string
  encoded: string
  answer: string
  fact: string
  hint: string
  explanation: string
  xp: number
  key?: string
}

export const M1_PASSWORD = 'NEBULA-7'
export const M2_KEY = 'vault-key-7781'
export const M5_PASSPHRASE = 'PHANTOM-PROTOCOL'

export const MISSION_PUZZLES: MissionPuzzle[] = [
  {
    id: 'm1-password',
    missionId: 'm1',
    kind: 'caesar',
    title: 'Recovery phrase',
    prompt:
      'The legacy database administrator left this note. It is a Caesar cipher with a shift of 4. Recover the password.',
    encoded: caesar(M1_PASSWORD, 4),
    answer: M1_PASSWORD,
    fact: 'puzzle:m1-password',
    hint: 'Caesar only shifts letters. The digits and hyphen are unchanged.',
    explanation:
      'A Caesar cipher shifts every letter by a fixed amount. With a shift of 4, R becomes N. Frequency analysis breaks it instantly, which is why it is not encryption in any serious sense.',
    xp: 50,
  },
  {
    id: 'm2-key',
    missionId: 'm2',
    kind: 'base64',
    title: 'Vault key envelope',
    prompt:
      'The key file /var/vault/key.b64 is base64. Decode it to recover the passphrase that unlocks the archive.',
    encoded: b64encode(M2_KEY),
    answer: M2_KEY,
    fact: 'puzzle:m2-key',
    hint: 'Base64 is an encoding, not encryption. Any decoder can reverse it.',
    explanation:
      'Base64 maps every 3 bytes to 4 printable characters. It protects data in transit from mangling, never from readers. Seeing base64 in a secrets file is a finding on its own.',
    xp: 50,
  },
  {
    id: 'm5-passphrase',
    missionId: 'm5',
    kind: 'vigenere',
    title: 'Phantom protocol key',
    prompt:
      'The final vault responds to a Vigenère cipher. The key is "ghost". Decode the string to recover the passphrase.',
    encoded: vigenere(M5_PASSPHRASE, 'ghost', 'encode'),
    answer: M5_PASSPHRASE,
    fact: 'puzzle:m5-passphrase',
    hint: 'Vigenère repeats the keyword across the message, shifting each letter by the matching key letter.',
    explanation:
      'Vigenère hides single-letter frequency patterns by using a repeating key. It held up for centuries, then fell to Kasiski examination and modern computation. Real systems use authenticated encryption instead.',
    xp: 120,
    key: 'ghost',
  },
]

export function getMissionPuzzle(id: string): MissionPuzzle | undefined {
  return MISSION_PUZZLES.find((puzzle) => puzzle.id === id)
}

export function checkAnswer(expected: string, input: string): boolean {
  return expected.trim().toLowerCase() === input.trim().toLowerCase()
}

export interface Challenge {
  id: string
  kind: PuzzleKind
  title: string
  prompt: string
  encoded: string
  answer: string
  hint: string
  explanation: string
  options?: string[]
}

const WORDS = ['firewall', 'ghost', 'packet', 'cipher', 'vector', 'beacon', 'kernel', 'quasar', 'phantom', 'socket']
const TOKENS = ['shadow-42', 'relay-7', 'nova-9', 'cipher-3', 'orbit-11', 'echo-5']

function hashOfLength(rng: () => number): { value: string; name: string } {
  const lengths: { length: number; name: string }[] = [
    { length: 32, name: 'MD5' },
    { length: 40, name: 'SHA-1' },
    { length: 64, name: 'SHA-256' },
    { length: 128, name: 'SHA-512' },
  ]
  const choice = pick(rng, lengths)
  const alphabet = '0123456789abcdef'
  let value = ''
  for (let i = 0; i < choice.length; i += 1) value += alphabet[randInt(rng, 0, 15)]
  return { value, name: choice.name }
}

/** Generates one practice challenge from a seedable RNG. */
export function randomChallenge(rng: () => number = Math.random): Challenge {
  const id = `ch-${Math.floor(rng() * 1e9).toString(36)}`
  const kind = pick(rng, ['caesar', 'base64', 'binary', 'hex', 'hash', 'pattern', 'strength'] as PuzzleKind[])

  if (kind === 'caesar') {
    const word = pick(rng, WORDS)
    const shift = randInt(rng, 1, 12)
    return {
      id,
      kind,
      title: `Caesar shift ${shift}`,
      prompt: `Decode this Caesar cipher with shift ${shift}.`,
      encoded: caesar(word, shift),
      answer: word,
      hint: 'Shift the letters backwards by the given amount.',
      explanation: 'Caesar is a fixed substitution. Shifting back by the same amount recovers the plaintext.',
    }
  }
  if (kind === 'base64') {
    const token = pick(rng, TOKENS)
    return {
      id,
      kind,
      title: 'Base64 envelope',
      prompt: 'Decode this base64 payload.',
      encoded: b64encode(token),
      answer: token,
      hint: 'Grab a base64 decoder from the tools tab.',
      explanation: 'Base64 is reversible by anyone. Treat encoded strings as plaintext, not secrets.',
    }
  }
  if (kind === 'binary') {
    const token = pick(rng, TOKENS)
    return {
      id,
      kind,
      title: 'Binary packet',
      prompt: 'Decode these 8-bit binary groups into text.',
      encoded: toBinary(token),
      answer: token,
      hint: 'Each group of eight bits is one ASCII byte.',
      explanation: 'Binary is the rawest representation of the bytes. Grouping must stay aligned on byte boundaries.',
    }
  }
  if (kind === 'hex') {
    const token = pick(rng, TOKENS)
    return {
      id,
      kind,
      title: 'Hex dump',
      prompt: 'Decode this hexadecimal string.',
      encoded: toHex(token),
      answer: token,
      hint: 'Every two hex digits form one byte.',
      explanation: 'Hexadecimal is just base-16 notation for bytes. It is a display encoding, not protection.',
    }
  }
  if (kind === 'hash') {
    const { value, name } = hashOfLength(rng)
    return {
      id,
      kind,
      title: 'Digest identification',
      prompt: 'Identify the algorithm that produces a digest of this length (MD5, SHA-1, SHA-256 or SHA-512).',
      encoded: value,
      answer: name,
      hint: `The digest is ${value.length} hex characters (${value.length * 4} bits).`,
      explanation: `${name} produces ${value.length * 4}-bit output. Length alone is a hint, not proof; real identification also considers prefixes and context.`,
    }
  }
  if (kind === 'pattern') {
    const start = randInt(rng, 2, 9)
    const step = randInt(rng, 2, 6)
    const sequence = [0, 1, 2, 3, 4].map((n) => start + n * step)
    return {
      id,
      kind,
      title: 'Signal pattern',
      prompt: `The sequence ${sequence.join(', ')} continues. What is the next value?`,
      encoded: sequence.join(', '),
      answer: String(start + 5 * step),
      hint: 'Measure the difference between neighbours.',
      explanation: `Each term increases by ${step}. Pattern recognition is the first step in spotting beacons hidden in noise.`,
    }
  }
  const options = ['Tr0ub4dor&3!x', 'sunshine2019', 'qwerty123']
  const strongest = 0
  return {
    id,
    kind: 'strength',
    title: 'Strength call',
    prompt: 'Which option is the strongest password?',
    encoded: options.join('   |   '),
    answer: options[strongest],
    hint: 'Length, character variety and predictability all matter.',
    explanation: 'The long mixed-case phrase wins: it has the most entropy and avoids common dictionary material.',
    options,
  }
}

export interface EncodeResult {
  output: string
  error?: string
}

/** Generic tool used by the Crypto Lab codecs. */
export function transform(
  method: 'caesar' | 'vigenere' | 'base64' | 'binary' | 'hex',
  mode: CipherMode,
  input: string,
  shiftOrKey: string,
): EncodeResult {
  if (!input) return { output: '', error: 'Input is empty.' }
  switch (method) {
    case 'caesar': {
      const shift = Number.parseInt(shiftOrKey, 10)
      if (Number.isNaN(shift)) return { output: '', error: 'Shift must be a number.' }
      return { output: caesar(input, mode === 'encode' ? shift : -shift) }
    }
    case 'vigenere': {
      if (!shiftOrKey.trim()) return { output: '', error: 'A key is required.' }
      return { output: vigenere(input, shiftOrKey, mode) }
    }
    case 'base64':
      if (mode === 'encode') return { output: b64encode(input) }
      return { output: b64decode(input) ?? '', error: b64decode(input) === null ? 'Not valid base64.' : undefined }
    case 'binary':
      if (mode === 'encode') return { output: toBinary(input) }
      return { output: fromBinary(input) ?? '', error: fromBinary(input) === null ? 'Expected groups of 8 binary digits.' : undefined }
    case 'hex':
      if (mode === 'encode') return { output: toHex(input) }
      return { output: fromHex(input) ?? '', error: fromHex(input) === null ? 'Expected an even number of hex digits.' : undefined }
    default:
      return { output: '', error: 'Unknown method.' }
  }
}
