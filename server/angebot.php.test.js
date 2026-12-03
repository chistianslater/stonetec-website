import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const script = path.resolve(here, '..', 'tests', 'php', 'angebot_test.php')
const hasPhp = spawnSync('php', ['-v']).status === 0

// Ablage, Paketwahl und PDF-Auslesen der Angebotsseiten sind PHP (läuft auf dem Hosting).
// Übersprungen, wenn lokal kein PHP installiert ist.
describe.skipIf(!hasPhp)('Angebotsseiten (PHP)', () => {
  it('besteht alle Prüfungen in tests/php/angebot_test.php', () => {
    const run = spawnSync('php', [script], { encoding: 'utf8' })
    expect(run.stderr).toBe('')
    expect(run.stdout).toContain('ALLE TESTS BESTANDEN')
    expect(run.status).toBe(0)
  })
})
