import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { Script } from 'node:vm';

const root = new URL('./', import.meta.url);
const readText = path => readFile(new URL(path, root), 'utf8');
const assets = new Map();
const modules = new Map();
const compiling = new Set();
const assetNames = [
  'wordmark-reference-extracted.png', 'wordmark-ivory.png',
  'flow.webp', 'eden.webp', 'cosmos.webp', 'aura.webp', 'scene-home.webp'
];
const namedImport = /^import[ \t]*\{([^}]+)\}[ \t]*from[ \t]*['"]\.\/([\w-]+\.js)['"];?[ \t]*$/gm;
const namedExport = /^export[ \t]+(?=(?:async[ \t]+)?(?:function|class|const|let)[ \t]+([\w$]+))/gm;
const assetResolver = /const\s+asset\s*=\s*name\s*=>\s*['"]\/assets\/['"]\s*\+\s*name\s*;/;
const directAsset = /\/assets\/([\w-]+\.(?:png|webp))/g;
const assetBase = /['"]\/assets\/['"]\s*\+\s*name\b/g;

function embedAssetUrls(text) {
  return text.replace(directAsset, (_, name) => {
    assert(assets.has(name), 'Unknown offline asset ' + name);
    return assets.get(name);
  });
}

async function compile(name) {
  if (modules.has(name)) return;
  assert(!compiling.has(name), 'Circular offline module dependency at ' + name);
  compiling.add(name);
  let source = await readText('src/' + name);
  const imports = [...source.matchAll(namedImport)];
  for (const [, , dependency] of imports) await compile(dependency);
  source = source.replace(namedImport, (_, names, dependency) => {
    const fields = names.trim().replace(/\s+as\s+/g, ': ');
    return 'const { ' + fields + ' } = modules[' + JSON.stringify(dependency) + '];';
  });
  const exports = [...source.matchAll(namedExport)].map(([, field]) => field);
  source = source.replace(namedExport, '');
  assert(!/^\s*(?:import|export)\s/m.test(source), 'Unsupported module syntax in ' + name);
  if (name === 'app.js') {
    assert(assetResolver.test(source), 'Offline build requires an application asset resolver');
    source = source.replace(assetResolver, 'const asset = name => embeddedAssets[name];');
  }
  source = embedAssetUrls(source.replace(assetBase, 'embeddedAssets[name]'));
  assert(!source.includes('/assets/'), 'Unresolved offline resource in ' + name);
  modules.set(name, [
    'modules[' + JSON.stringify(name) + '] = (() => {',
    "'use strict';",
    source,
    'return { ' + exports.join(', ') + ' };',
    '})();'
  ].join('\n'));
  compiling.delete(name);
}

const css = await readText('src/style.css');
for (const [, name] of css.matchAll(directAsset)) assetNames.push(name);
for (const name of new Set(assetNames)) {
  const bytes = await readFile(new URL('assets/' + name, root));
  const mime = name.endsWith('.png') ? 'image/png' : 'image/webp';
  assets.set(name, 'data:' + mime + ';base64,' + bytes.toString('base64'));
}

await compile('app.js');
const script = [
  '(() => {',
  'const modules = {};',
  'const embeddedAssets = ' + JSON.stringify(Object.fromEntries(assets)) + ';',
  ...modules.values(),
  '})();'
].join('\n');
assert(!/<\/script/i.test(script), 'Unescaped script end tag in offline app');
new Script(script, {filename: 'Open MUSE.html'});

const styleLink = '<link rel="stylesheet" href="/src/style.css">';
const appScript = '<script type="module" src="/src/app.js"></script>';
const html = await readText('index.html');
assert(html.includes(styleLink) && html.includes(appScript), 'Missing offline HTML entry point');
const offline = html
  .replace(styleLink, '<style>\n' + embedAssetUrls(css) + '\n</style>')
  .replace(appScript, '')
  .replace('</body>', '<script>\n' + script + '\n</script>\n</body>');
await writeFile(new URL('Open MUSE.html', root), offline);
console.log('Generated Open MUSE.html');
