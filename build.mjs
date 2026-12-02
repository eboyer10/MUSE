import { cp, mkdir, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const modules = (await readdir('src')).filter(name => name.endsWith('.js'));
for (const path of ['server.mjs', 'build-offline.mjs', ...modules.map(name => 'src/' + name)]) {
  execFileSync(process.execPath, ['--check', path], {stdio: 'inherit'});
}
await mkdir('dist', {recursive: true});
for (const path of ['index.html', 'src', 'assets', 'server.mjs']) {
  await cp(path, 'dist/' + path, {recursive: true});
}
