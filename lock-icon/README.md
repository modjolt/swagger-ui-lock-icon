# swagger-api/swagger-ui: Swagger UI padlocks that read like real locks: closed until you authorize, open after

_In the author's words:_ Swagger UI issue #4402 'Authorization (lock symbol) is rendered incorrectly': secured operations show an open padlock until you authorize and a closed one after, which reads backwards. Show a closed padlock (label 'locked') on secured operations and on the Authorize button while not authorized, an open padlock (label 'unlocked') once authorized, and back to closed after logout. Unsecured operations and the rest of the page stay exactly as stock.

## What it does

**Benefit:** Swagger UI's padlocks now read like real locks. A secured operation shows a **closed** padlock while you have not authorized for it yet, and an **open** one once you have; after Logout it closes again. Stock Swagger UI does the opposite (open = not authorized, closed = authorized), which the request calls backwards.

- Each secured operation: closed padlock, accessible name "authorization button locked", until **every** scheme it needs is authorized; then the open padlock, "authorization button unlocked". An operation that needs two schemes stays closed while only one of them is authorized.
- The top **Authorize** button follows the same rule: closed until something is authorized, open after (as in stock, "authorized" there means at least one scheme).
- Same two icons, same styles and the same label texts as stock: only which icon (and label) goes with which state is swapped. The CSS classes `locked`/`unlocked` follow the icon, so the closed padlock is drawn at full strength and the open one dimmed.
- Operations without security, the Authorize dialog, Try it out, parameters and models are unchanged.

Answers [swagger-api/swagger-ui#4402 "Authorization (lock symbol) is rendered incorrectly"](https://github.com/swagger-api/swagger-ui/issues/4402).

![Before authorizing: closed padlocks on the secured operations and on the Authorize button (made-up test API)](images/before.png)

![After authorizing the API key only: GET /pets/{petId} is open; POST /pets (basic auth) and DELETE (needs both) stay closed](images/after-api-key.png)

![After authorizing both schemes: every padlock is open](images/after-both.png)

- **Verified on:** Swagger UI **v5.36.0** (commit `d157bfe09171`, released 2026-11-23, the latest release), macOS (darwin-arm64), **Node 22.22.1**. The repository's `.nvmrc` asks for Node 26.13; install (`npm ci`), build and tests all work on Node 22. This changes your own copy of Swagger UI (the copy you build or run with `npm run dev`), not a hosted Swagger UI or the `swagger-ui-dist` package you may already use.

**Checks** (headless Chrome against the built `swagger-ui-bundle.js`, offline, a made-up test API given as OpenAPI 3.0 and as Swagger 2.0: an API key scheme and an HTTP basic scheme; GET /pets/{petId} needs the API key, POST /pets needs basic, DELETE /pets/{petId} needs both, GET /pets and GET /health need nothing):

- `lock-shown` (proof, fails without the mod: `secured GET /pets/{petId} (not authorized) shows the open padlock (label "authorization button unlocked"), expected the closed padlock`): for both spec versions, reads which padlock drawing each secured operation and the Authorize button show, the button's accessible name, and that the icon is visible: before authorizing (all closed), after authorizing the API key through the real Authorize dialog (only GET /pets/{petId} and the top button open), after also authorizing basic (all open), after logging out of the API key (GET and DELETE closed again, POST open), after logging out of both (all closed). Unsecured operations never get a padlock.
- `stock-unchanged` (guard): the whole page, with only the padlock buttons masked, equals stock v5.36.0 in 10 states per spec version (20 snapshots in `checks/stock-dom.json`): the collapsed list, GET /pets expanded and in Try it out with a value typed, POST /pets expanded, the Pet model opened, the Authorize dialog before and after authorizing, the page while authorized and after logout, and a padlock dialog. Recorded from stock twice, byte-identical.
- The app's own tests (`modjolt test`): `jest` on the operation, operations and authorization-popup component tests, the auth plugin tests and the OpenAPI 3 auth selector tests: untouched v5.36.0 passes (8 suites, 51 tests, 2 skipped) and so does the mod (9 suites, 55 tests: the mod adds `test/unit/components/authorize-lock-icons.jsx` with 4 tests). `eslint` on the touched files: no errors.

**Limits**

- The top Authorize button shows the open padlock as soon as any scheme is authorized (stock's own rule), even if some operations still need another scheme; their own padlocks stay closed.
- Custom CSS or scripts that target the `locked`/`unlocked` classes or the old label texts will see the swap (for example the `onComplete` workaround from the issue thread, which swaps the icons itself, should be removed).
- Ideas from the thread that are not part of this mod: a coloured (green) padlock once authorized, a third state for optional security, replacing the padlock metaphor altogether (which maintainers mentioned in 2018-2019).
- The build command used by the checks runs macOS `sed -i ""`; on Linux the check build needs `sed -i`.

## Get this feature

_No link to this mod has been added yet, so there is no request to paste. Its author adds one when they publish it (`modjolt export lock-icon --url <its GitHub address, pinned to a commit>`)._

## What changes

- `src/core/components/auth/authorize-btn.jsx`
- `src/core/components/auth/authorize-operation-btn.jsx`
- `test/unit/components/authorize-lock-icons.jsx`

Flagged by the automatic screen (shown again before you approve):

- sign-in, permissions or secrets code (src/core/components/auth/authorize-btn.jsx, src/core/components/auth/authorize-operation-btn.jsx, test/unit/components/authorize-lock-icons.jsx)

## Compatibility and verification

| Field | Value |
|---|---|
| Upstream source | https://github.com/swagger-api/swagger-ui.git |
| Base / mod version | v5.36.0 (`d157bfe09171`) / mod `cdf465a36db3` |
| Last tested | VERIFIED on v5.36.0 · darwin-arm64 · Node 22.22.1 (`.nvmrc` says 26.13; 22 works) · 2026-12-13 |
| Behavioral checks | `lock-shown` (fail without the mod, pass with it); guards: `stock-unchanged` (must not change) |
| Application regression coverage | `modjolt test` run by the author on 2026-12-13: `jest` on the operation, operations, authorization-popup, auth plugin and OpenAPI 3 auth selector tests passes on untouched v5.36.0 (8 suites, 51 tests) and with the mod (9 suites, 55 tests), no failures added |
| Runtime | `modjolt use --link` gives you a command that runs the last verified copy |
| Permissions and trust | Someone else's code. Nothing of it runs before your own approval. Its checks, dependency install and build then run in the macOS sandbox: your home folder, other projects and drives closed, writes only inside the app copy, no network (the dependency download alone reaches package registries, with no install scripts). The app then runs with your own rights |
| Dependencies | none |

Author-reported evidence; your agent runs every check again on your copy before the mod is used. A passing check proves the behaviour it tests, not that the code is safe or bug-free. This is not a security certification.

## Make it yours

```text
Extend this mod with my idea: <your idea>. Keep lock-icon as a pinned parent, verify my new behavior independently and prepare my extension for sharing without publishing it yet.
```

## Update or remove

Ask your agent to update swagger-api/swagger-ui or remove this mod. An update carries the mod to the new release and checks it again; if it cannot be made green, your copy stays as it was. `modjolt undo` goes back one step. This covers the app's code only; data the app stored while the mod ran stays.

## Credits and license

- Swagger UI is made by SmartBear Software and the Swagger UI contributors (Apache-2.0). The request is #4402 by m-mohr (2018), with 64 thumbs-up; bmbell and IceflowRE described the expected behaviour in the thread.
- bmja62's `onComplete` workaround in the issue thread swaps the two icons from the outside without rebuilding Swagger UI.
- No upstream pull request changes which padlock is shown. #5298 by smhigley (open since 2019) improves the authorization buttons' accessible semantics and is complementary.
- Upstream: [swagger-api/swagger-ui](https://github.com/swagger-api/swagger-ui.git), Apache-2.0; its licence: [UPSTREAM-LICENSE](UPSTREAM-LICENSE); its NOTICE: [UPSTREAM-NOTICE](UPSTREAM-NOTICE) ("Copyright 2020-2021 SmartBear Software Inc."). The code change is a modification of swagger-api/swagger-ui and is shared under its licence; the modified files are listed under "What changes".
- This mod: ModJolt
- Independent mod, not endorsed by the swagger-api/swagger-ui project or SmartBear. Made with ModJolt (this line may be removed; licence notices stay).
