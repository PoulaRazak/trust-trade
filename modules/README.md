# Modules

Product code goes here, one folder per module.

| Module | Owns |
|---|---|
| `identity-access` | Accounts, sign-in, sessions and access rules ([contract](../specs/003-account-sign-up-sign-in/contracts/identity-access.md)) |

```text
modules/<name>/
├── contracts/     typed inputs and outputs other code may use
├── application/   business rules and use cases
└── data/          queries for this module's tables
```

## Allowed imports

ESLint enforces this (`layerRules` in `eslint.config.mjs`).

| From | May import |
|---|---|
| `app/`, `components/` | `modules/*/application`, `modules/*/contracts`, the shared kernel, `i18n`, `components` |
| `modules/<m>/application/` | Its own `data` and `contracts`, other modules' `contracts`, the shared kernel |
| `modules/<m>/data/` | `platform/db`, `platform/auth`, `platform/errors`, `platform/logging`, its own `contracts` |

The shared kernel is `platform/errors`, `validation`, `logging` and `boundary`.

- Cross-module use goes through `contracts` only.
- Inside a module, reach its other folders with a relative path (`../data/...`). Use `@/...` for everything else.
- In `data`, pass driver failures through `mapDbError` (`withTransaction` already does). The shared kernel cannot import `platform/db`, so an unmapped failure is reported as `unexpected`.
- Validate input with `parseInput`. Use `z.strictObject` for every object, nested ones included.

## Tables

A change that adds a table also adds it to `tests/db/allowed-tables.ts` and writes its Row Level Security policy and grants. New tables deny all access by default.
