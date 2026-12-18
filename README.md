# Swagger UI: padlocks closed until you authorize, open after

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by SmartBear or the Swagger UI project.

![Swagger UI before authorizing: secured operations and the Authorize button show a closed padlock](images/before.png)

In [Swagger UI](https://github.com/swagger-api/swagger-ui) **v5.36.0**, a secured operation and the Authorize button show a **closed** padlock until you have authorized and an **open** one after, like a real lock. Stock shows them the other way round.

**Asked for in** [swagger-ui #4402](https://github.com/swagger-api/swagger-ui/issues/4402) ([our answer](https://github.com/swagger-api/swagger-ui/issues/4402#issuecomment-7825188076)).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. On Linux there is a known issue: in a Debian 13 VM, `npm ci` (npm 10.9) says Swagger UI v5.36.0's own lock file is out of sync, so it stops before the mod.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me swagger-api/swagger-ui with this exact mod: https://github.com/modjolt/swagger-ui-lock-icon/tree/370642c12a4fb78a8740e31b36dc0d7b3f14890f/lock-icon and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the swagger-ui version the mod names. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `370642c12a4fb78a8740e31b36dc0d7b3f14890f`.

## What it does and does not do

Secured operations and the top Authorize button show a closed padlock (labelled "locked") until authorized and an open one after; logging out closes them again. An operation that needs two schemes stays closed while only one is authorized. The top button opens as soon as any scheme is authorized, as in stock. Label texts and CSS are unchanged, so the closed padlock is now full strength and the open one dimmed; custom CSS or scripts that target the `locked`/`unlocked` classes see the swap. No colour change, no third state for optional security. Checked in headless Chrome against the built bundle with OpenAPI 3.0 and Swagger 2.0 specs, including the real Authorize dialog and logout; a guard compares 20 whole-page snapshots with stock, padlocks masked. Swagger UI's related unit tests pass (55, with 4 new). It answers [swagger-ui#4402](https://github.com/swagger-api/swagger-ui/issues/4402).

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-15, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. They passed on the maintainers' Mac when the mod was saved, 2026-12-13. Code: Swagger UI v5.36.0, mod tree `370642c12a4fb78a8740e31b36dc0d7b3f14890f`. Evidence: `lock-icon/images/before.png` in that tree. Checks: `lock-shown` and `stock-unchanged`. |
| Linux | Known issue: in a Debian 13 VM, `npm ci` (npm 10.9) says Swagger UI v5.36.0's own lock file is out of sync, so it stops before the mod. | Not recorded. |

Checked with Node.js 22. Builds the app before its checks. Same Swagger UI v5.36.0 whose `npm ci` failed in the Debian 13 VM for example-placeholders; its build uses BSD `sed -i ""` (not exercised on Linux).

## Licence

Independent mod, not endorsed by SmartBear or the Swagger UI project; the code change follows Swagger UI's Apache-2.0 licence ([UPSTREAM-LICENSE](lock-icon/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
