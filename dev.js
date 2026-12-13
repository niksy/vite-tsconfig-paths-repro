import { createServer } from 'vite';

const server = await createServer({
  root: import.meta.dirname,
  logLevel: 'silent',
  server: { middlewareMode: true, ws: false }
});

// `src/dev/<name>.ts` re-exports one specifier each, so an error for one does not hide the others
const names = ['a', 'b', 'c'];
const report = async (specifier, resolve) => {
  try {
    console.log(`${specifier} -> ${await resolve()}`);
  } catch (error) {
    console.log(`${specifier} -> ERROR ${error.message.split('\n')[0]}`);
  }
};

console.log('--- dev client, JS import');
for (const name of names) {
  await report(`#x/${name}.ts`, async () => {
    const { code } = await server.transformRequest(`/src/dev/${name}.ts`);
    return code.match(/from "([^"?]*)/)[1];
  });
}

console.log('--- dev client, CSS url()');
const { code: css } = await server.transformRequest('/src/style.css');
[...css.matchAll(/url\(([^)]*)\)/g)].forEach(([, url]) => console.log(url));

console.log('--- dev SSR, JS import');
for (const name of names) {
  await report(`#x/${name}.ts`, async () => `"${(await server.ssrLoadModule(`/src/dev/${name}.ts`)).default}"`);
}

await server.close();
