import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  SPACE_GROUPS_230,
  SPGLIB_DATASET_COMMIT,
  SPGLIB_DATASET_LICENCE,
} from '../src/crystallography/spaceGroups230.ts';
import { generateSpaceGroupOperations } from '../src/crystallography/symmetryEngine.ts';
import { ELEMENTS, SCATTERING_MODEL_NOTE } from '../src/crystallography/scattering.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(p));
    else out.push(p);
  }
  return out;
}

test('230-group Hall table is pinned to Spglib and all 230 expand cleanly', () => {
  assert.equal(SPGLIB_DATASET_COMMIT, '036dd9b270b38890ea1b23b848a1aad3cc3f5ac3');
  assert.equal(SPGLIB_DATASET_LICENCE, 'BSD-3-Clause');
  assert.equal(SPACE_GROUPS_230.length, 230);

  for (const sg of SPACE_GROUPS_230) {
    const ops = generateSpaceGroupOperations(sg.hall);
    assert.ok(ops.length >= 1 && ops.length <= 192, `Invalid order for SG ${sg.number}`);
  }
});

test('Old Vol. C scattering and anomalous coefficients are completely absent from source and standalone index.html', () => {
  const oldVolCTokens = [
    '20.8439', '12.2126', '-11.529', '11.4604', '17.1789',
    '-1.965', '0.589', '2.459', '6.1.1.4', '4.2.6.8',
  ];

  const srcFiles = walkFiles(path.join(ROOT, 'src'));
  for (const file of srcFiles) {
    const content = fs.readFileSync(file, 'utf8');
    for (const tok of oldVolCTokens) {
      assert.equal(
        content.includes(tok),
        false,
        `Old Vol. C token ${tok} found in source file ${path.relative(ROOT, file)}`
      );
    }
  }

  const standalone = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const tok of oldVolCTokens) {
    assert.equal(standalone.includes(tok), false, `Old Vol. C token ${tok} found in standalone index.html`);
  }
});

test('Synthetic scattering model is uncalibrated (not labelled Cu/Mo) and clearly marked illustrative in UI and bundle', () => {
  assert.match(SCATTERING_MODEL_NOTE, /illustrative|synthetic/i);
  for (const el of Object.values(ELEMENTS)) {
    assert.ok('strong' in el && 'weak' in el);
    assert.equal('Cu' in el, false);
    assert.equal('Mo' in el, false);
  }

  const realSpace = fs.readFileSync(path.join(ROOT, 'src/components/RealSpace.tsx'), 'utf8');
  assert.equal(/Cu Kα|Mo Kα/.test(realSpace), false, 'RealSpace.tsx must not label synthetic f″ as Cu/Mo');
  assert.match(realSpace, /Strong f″/);
  assert.match(realSpace, /Illustrative f″ \(synthetic\)/);

  const standalone = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(standalone, /Illustrative f″ \(synthetic\)/);
  assert.match(standalone, /illustrative synthetic scattering/i);
});

test('Full Spglib BSD-3-Clause copyright notice, conditions, and disclaimer travel verbatim in standalone index.html', () => {
  const standalone = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const m = standalone.match(
    /<script[^>]*id="third-party-notices"[^>]*>([\s\S]*?)<\/script>/
  );
  assert.ok(m, 'Standalone index.html must contain embedded <script type="text/plain" id="third-party-notices">');
  const embedded = m[1];

  assert.ok(embedded.includes('036dd9b270b38890ea1b23b848a1aad3cc3f5ac3'));
  assert.ok(embedded.includes('Copyright (c) 2024, Spglib team'));
  assert.ok(embedded.includes('Redistributions of source code must retain the above copyright'));
  assert.ok(embedded.includes('Redistributions in binary form must reproduce the above copyright'));
  assert.ok(embedded.includes('Neither the name of the <organization> nor the'));
  assert.ok(embedded.includes('THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS'));
  assert.ok(embedded.includes('SIL OPEN FONT LICENSE Version 1.1'));
  assert.ok(embedded.includes('Copyright © 2010-2025 three.js authors'));
  assert.equal(embedded.includes('Copyright © 2010-2026 three.js authors'), false);

  const noticesMd = fs.readFileSync(path.join(ROOT, 'THIRD-PARTY-NOTICES.md'), 'utf8');
  assert.equal(noticesMd.split('## Spglib space-group database').length - 1, 1);
  assert.equal(embedded.split('## Spglib space-group database').length - 1, 1);
  assert.equal(noticesMd.split('## IUCr Online Dictionary of Crystallography').length - 1, 1);
  assert.equal(embedded.split('## IUCr Online Dictionary of Crystallography').length - 1, 1);
});

test('PROVENANCE.md resolves from docs and unreleased BFDH/habit code is absent', () => {
  const provenanceMd = fs.readFileSync(path.join(ROOT, 'PROVENANCE.md'), 'utf8');
  const readmeMd = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const contentLicenseMd = fs.readFileSync(path.join(ROOT, 'CONTENT-LICENSE.md'), 'utf8');

  assert.ok(readmeMd.includes('(PROVENANCE.md)'));
  assert.ok(contentLicenseMd.includes('(PROVENANCE.md)'));
  assert.equal(/bfdh|habit|cifParser|spglibHallLookup|Change\s*2/i.test(provenanceMd), false);

  const unreleasedTokens = ['HabitLab', 'Crystal Habit', '#/habit', 'bfdh', 'spglibHallLookup', 'cifParser'];
  const srcFiles = walkFiles(path.join(ROOT, 'src'));
  for (const file of srcFiles) {
    const content = fs.readFileSync(file, 'utf8');
    for (const tok of unreleasedTokens) {
      assert.equal(
        content.toLowerCase().includes(tok.toLowerCase()),
        false,
        `Unreleased BFDH token ${tok} found in source file ${path.relative(ROOT, file)}`
      );
    }
  }

  const standalone = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const tok of unreleasedTokens) {
    assert.equal(
      standalone.toLowerCase().includes(tok.toLowerCase()),
      false,
      `Unreleased BFDH token ${tok} found in standalone index.html`
    );
  }
});

test('IUCr Online Dictionary quotations carry entry links, CC BY 4.0 link, and marked edits', () => {
  const defs = fs.readFileSync(path.join(ROOT, 'src/pages/defs.tsx'), 'utf8');
  const bg = fs.readFileSync(path.join(ROOT, 'src/pages/BackgroundPage.tsx'), 'utf8');
  const elPage = fs.readFileSync(path.join(ROOT, 'src/pages/ElementsPage.tsx'), 'utf8');
  const standalone = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  // Count distinct quote fields in defs.tsx (must be 7)
  const quoteMatches = defs.match(/\bquote:\s*'/g) || [];
  assert.equal(quoteMatches.length, 7);

  // Marked edits for H and ano quotes
  assert.ok(defs.includes('linear mappings […] that map'));
  assert.ok(defs.includes('[Friedel’s law] is true either'));
  assert.ok(defs.includes("editNote: 'edited:"));

  // CC BY 4.0 attribution link rendered in both BackgroundPage and Definition + index.html
  assert.ok(defs.includes('https://creativecommons.org/licenses/by/4.0/'));
  assert.ok(bg.includes('https://creativecommons.org/licenses/by/4.0/'));
  assert.ok(standalone.includes('https://creativecommons.org/licenses/by/4.0/'));

  // Graphics separated from ITA table claims
  assert.equal(elPage.includes('Symbols after ITA Vol. A'), false);
  assert.ok(elPage.includes('Independently drawn schematic symbols'));
});

test('User-facing theme switcher copy uses British English', () => {
  const themeTs = fs.readFileSync(path.join(ROOT, 'src/lib/suiteTheme.ts'), 'utf8');
  const standalone = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  assert.ok(themeTs.includes('>Colours<'));
  assert.ok(themeTs.includes('Customise Colours…'));
  assert.ok(themeTs.includes('Greyscale Print'));
  assert.ok(standalone.includes('Customise Colours…'));
  assert.ok(standalone.includes('Greyscale Print'));
});

test('Homepage uses minimalist two-line footer with concise Notices dialog linking provenance and third-party notices', () => {
  const boldHome = fs.readFileSync(path.join(ROOT, 'src/pages/BoldHome.tsx'), 'utf8');
  const modal = fs.readFileSync(path.join(ROOT, 'src/components/NoticesModal.tsx'), 'utf8');
  const standalone = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  assert.equal(boldHome.includes('<footer><span>Short quotations'), false);
  assert.ok(boldHome.includes('<footer><p class="cite">'));
  assert.ok(boldHome.includes('class="js-notices"'));
  assert.ok(boldHome.includes('>Notices</a>'));

  assert.ok(modal.includes('Scope &amp; teaching model.'));
  assert.ok(modal.includes('PROVENANCE.md'));
  assert.ok(modal.includes('THIRD-PARTY-NOTICES.md'));
  assert.equal(modal.includes('Full licence texts'), false);
  assert.ok(standalone.includes('js-notices'));
  assert.ok(standalone.includes('THIRD-PARTY-NOTICES.md'));
});
