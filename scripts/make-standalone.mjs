import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.resolve(rootDir, 'dist');

const jsPath = path.resolve(distDir, 'bundle.js');
const cssPath = path.resolve(distDir, 'bundle.css');

if (!fs.existsSync(jsPath)) {
  throw new Error(`Missing built JS bundle at ${jsPath}`);
}

const rawJs = fs.readFileSync(jsPath, 'utf-8');
const rawCss = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, 'utf-8') : '';
const noticesPath = path.resolve(rootDir, 'THIRD-PARTY-NOTICES.md');
const rawNotices = fs.existsSync(noticesPath) ? fs.readFileSync(noticesPath, 'utf-8') : '';

// Prevent premature </script> or </style> closing tags when inlined into HTML
const safeJs = rawJs.replace(/<\/script/gi, '<\\/script');
const safeCss = rawCss.replace(/<\/style/gi, '<\\/style');
const safeNotices = rawNotices.replace(/<\/script/gi, '<\\/script');

// Syntax-validate the inlined JS via Node's V8 parser to guarantee zero corruption
new vm.Script(safeJs, { filename: 'inlined-bundle.js' });

const standaloneHtml = [
  '<!doctype html>',
  '<html lang="en">',
  '  <head>',
  '    <meta charset="UTF-8" />',
  '    <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
  '    <title>Crystallographic Groups</title>',
  '    <style>',
  safeCss,
  '    </style>',
  '    <script type="text/plain" id="third-party-notices" data-provenance="bundled-licences">',
  safeNotices,
  '    </script>',
  '    <script>window.goatcounter={path:function(){return location.pathname+location.search+location.hash}};addEventListener(\'hashchange\',function(){var g=window.goatcounter;if(g&&g.count)g.count({path:location.pathname+location.search+location.hash})})</script>',
  '    <script data-goatcounter="https://jliu-science.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>',
  '  </head>',
  '  <body >',
  '    <div id="root"></div>',
  '    <script>',
  safeJs,
  '    </script>',
  '  </body>',
  '</html>',
  '',
].join('\n');

const rootIndexPath = path.resolve(rootDir, 'index.html');
const distIndexPath = path.resolve(distDir, 'index.html');

fs.writeFileSync(rootIndexPath, standaloneHtml, 'utf-8');
fs.writeFileSync(distIndexPath, standaloneHtml, 'utf-8');

// Clean up intermediate split files in dist so dist/index.html is also cleanly standalone
fs.unlinkSync(jsPath);
if (fs.existsSync(cssPath)) fs.unlinkSync(cssPath);

const sizeKb = (Buffer.byteLength(standaloneHtml, 'utf-8') / 1024).toFixed(1);
console.log(`✓ Standalone file:// HTML generated (${sizeKb} KB):`);
console.log(`  - ${rootIndexPath}`);
console.log(`  - ${distIndexPath}`);
