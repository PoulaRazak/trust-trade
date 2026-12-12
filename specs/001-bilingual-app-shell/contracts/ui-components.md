# Contract: Shared UI Building Blocks

**Spec**: FR-003, FR-013, FR-014, FR-017, FR-018, FR-019, FR-020, FR-022, FR-024 | **Owner**: `components/`

Presentation only. Components take already-prepared text and values as props. They hold no business rules and import nothing from data access. All are direction-aware through logical CSS only. Server Components unless marked.

| Component | Purpose | Props (indicative) | Accessibility rules | Notes |
|---|---|---|---|---|
| `SkipLink` | First focusable element, jumps to `#main-content` | `label` | Visible on focus; correct side for the direction | Label from dictionary |
| `SiteHeader` | Product name link to the home page and the switcher | `homeHref`, `name` | `header` landmark | No navigation items beyond home in this Spec |
| `LanguageSwitcher` (**client**) | Link to the same path in the other language; writes `tt-lang` on activation | `current`, `targetHref`, `labels` | Link text names the target language in its own script, with `lang` set on it | Works without JavaScript but is then not remembered |
| `SiteFooter` | Footer landmark with product name only | `name` | `footer` landmark | No legal or policy text (out of scope) |
| `FormField` | Label, control, help and error tied together | `id`, `label`, `error?`, `hint?`, `children` | `label for`; `aria-describedby` for hint and error; `aria-invalid` when `error` is set; error text is not colour-only | Error text is supplied by the caller from the dictionary. The component never alters entered values. |
| `StateMessage` | One component for the standard states | `variant: "loading"\|"empty"\|"error"\|"notFound"`, `title`, `body?`, `actions?` | `role="status"` for loading and empty; `role="alert"` for error; no technical detail ever accepted as a prop | Used by `not-found`, `error`, `loading`, and by later empty lists |
| `UserText` | Wraps user-supplied text so mixed-direction text displays correctly | `children: string` | Renders `<bdi dir="auto">`; never changes, translates, truncates or strips the text | Required wrapper for any user-supplied text from later Specs |
| `MessagesProvider` (**client**) | Carries the small string subset client components need | `messages` | None | Renders no markup |

## Page contract

| Page | Contents |
|---|---|
| `/{lang}` home | `SkipLink`, `SiteHeader`, `main` with the product name as the single `h1`, the description and the subtle launch-status label (not a heading, button or link), `SiteFooter`. No call to action, no data (FR-024). |
| not-found (`app/[lang]/not-found.tsx`) | Translated `StateMessage` (variant `notFound`) with a link home, in the prefix's language, HTTP 404 |
| system not-found (`app/(system)/not-found.tsx`) | Same `StateMessage`, always in Arabic (`lang="ar" dir="rtl"`), link to `/ar`. Shown for unsupported or missing prefixes, HTTP 404 |
| error | Translated `StateMessage` (variant `error`) with retry and home actions. No stack trace, no error message text, no digest or identifier shown (FR-018). |
| loading | Translated `StateMessage` (variant `loading`) |
| global error | Short message shown in Arabic and English at once, each block with its own `lang` and `dir`, with no technical detail |

## Rules

1. No physical-direction utilities (`ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-`, `text-left`, `text-right`) and no physical CSS properties.
2. No string literal rendered to the user inside a component. Text comes from props supplied by dictionary values.
3. Interactive elements have a visible focus style that meets WCAG 2.2 AA non-text contrast.
4. Text and borders meet WCAG 2.2 AA contrast in both colour schemes defined in `globals.css`.
5. No wording that recommends, ranks or endorses (Principle I).
