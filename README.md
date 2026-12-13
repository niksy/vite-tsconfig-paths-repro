# `resolve.tsconfigPaths`: `imports` win over tsconfig `paths`

With `resolve.tsconfigPaths: true`, Vite resolves a specifier that matches both the `package.json` `imports` field and tsconfig `paths` through `imports`. TypeScript resolves `paths` first.

`#x/*` maps to:

- `package.json` `imports`: `./shared/*`
- tsconfig `paths`: `./override/*`, then `./shared/*`

| File | `override/` | `shared/` |
| --- | --- | --- |
| `a` | ✓ | ✓ |
| `b` |   | ✓ |
| `c` | ✓ |   |

## Steps

```sh
npm install
npx tsc -p . --traceResolution | grep "Module name '#x"
npx vite build
cat dist/repro.js
cat dist/style.css
node dev.js
```

`dev.js` starts a dev server in middleware mode and prints how it resolves each specifier for the client and for SSR. `src/dev/a.ts`, `b.ts` and `c.ts` each re-export one specifier, so an error for one does not hide the others.

## Expected

The same result as `tsc` for JS imports and CSS `url()`, in `vite build` and in the dev server: `override/a`, `shared/b`, `override/c`.

## Actual

`vite build`:

| Specifier | `tsc` | Vite, JS import | Vite, CSS `url()` |
| --- | --- | --- | --- |
| `#x/a.*` | `override/a.ts` | `shared/a.ts` | `shared/a.svg` |
| `#x/b.*` | `shared/b.ts` | `shared/b.ts` | `shared/b.svg` |
| `#x/c.*` | `override/c.ts` | `override/c.ts` | not resolved, stays `url(#x/c.svg)` |

`dist/repro.js` contains `console.log("shared a", "shared b", "override c")`. `dist/style.css` references `/shared-a.svg` and `/shared-b.svg`, and leaves `url(#x/c.svg)` unchanged.

Dev server, from `node dev.js`:

| Specifier | Client, JS import | Client, CSS `url()` | SSR, JS import |
| --- | --- | --- | --- |
| `#x/a.*` | `/shared/a.ts` | `/shared/a.svg` | `shared a` |
| `#x/b.*` | `/shared/b.ts` | `/shared/b.svg` | `shared b` |
| `#x/c.*` | `Failed to resolve import "#x/c.ts"` | not resolved, stays `url(#x/c.svg)` | `Cannot find module '#x/c.ts'` |

In `vite build`, the JS import of `c` falls back to tsconfig `paths`. In the dev server, it fails.
