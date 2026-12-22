import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const outil = fileURLToPath(new URL('../outils/classe-tickets/classe-tickets.js', import.meta.url));
const classer = (demande) => execFileSync(process.execPath, [outil, demande], {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'ignore'],
  env: { ...process.env, IA_MODE: 'simule', DELAI_SIMULE: '0' },
});

test('une demande donne une catégorie seule, en JSON', () => {
  assert.equal(classer("Je n'arrive plus à me connecter"), '{"categorie":"compte"}\n');
  assert.equal(classer(path.join(path.dirname(outil), 'exemples', 'facture.txt')), '{"categorie":"facturation"}\n');
});
