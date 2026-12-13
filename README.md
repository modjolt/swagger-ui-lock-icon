# Swagger UI: padlocks closed until you authorize, open after

> **Official ModJolt catalog mod.**

In [Swagger UI](https://github.com/swagger-api/swagger-ui) **v5.36.0**, a secured operation and the Authorize button show a **closed** padlock until you have authorized and an **open** one after, like a real lock. Stock shows them the other way round.

![Swagger UI before authorizing: secured operations and the Authorize button show a closed padlock](images/before.png)

## Try this mod

**Where it works** (ModJolt 0.4.0-rc.3, adding this mod as someone else's code):

| System | This mod | How we know |
|---|---|---|
| macOS (Apple silicon) | Not supported in 0.4.0-rc.3 | Its checks drive a browser, and on macOS ModJolt starts no browser for someone else's code. After your approval the import stops with the reason; `modjolt abort` leaves the mod out. |
| Linux | Known issue | In a Debian 13 VM, `npm ci` (npm 10.9) says Swagger UI v5.36.0's own lock file is out of sync, so it stops before the mod. |

Build notes: Node.js 22. Builds the app before its checks. Same Swagger UI v5.36.0 whose `npm ci` failed in the Debian 13 VM for example-placeholders; its build uses BSD `sed -i ""` (not exercised on Linux).

For Linux: paste this into Claude Code on a Linux machine. Expect it to stop: in a Debian 13 VM, `npm ci` (npm 10.9) says Swagger UI v5.36.0's own lock file is out of sync, so it stops before the mod. Browser checks of someone else's mods are verified on Linux only in the maintainers' virtual machines. On a Mac it stops after your approval (see above).

```text
Give me swagger-api/swagger-ui with this exact mod: https://github.com/modjolt/swagger-ui-lock-icon/tree/370642c12a4fb78a8740e31b36dc0d7b3f14890f/lock-icon and nothing else. If ModJolt is not installed, get it only from its official release https://github.com/modjolt/modjolt/releases/tag/v0.4.0-rc.3 and, before installing, verify the release and asset attestations with gh and check that the archive's SHA-256 is 0157dd5af28eb511f6777d3ef3fb35b0e6e86d9928a8ddb3c059999b18410053. Use a fresh copy of the Swagger UI version the mod names. Show me what the mods change and stop for my own approval before any third-party code runs. Then open the working app. Stop if any verification fails.
```

This link is pinned to one exact version (commit `370642c12a4fb78a8740e31b36dc0d7b3f14890f`); this page can change, the pinned files can't.

**Before you paste it:**
- Check that the ModJolt link in it really is `github.com/modjolt/modjolt`. An attestation shows the file came from that release; it doesn't make the code safe.
- It needs Claude Code on macOS (Apple silicon) or Linux ([see PLATFORMS](https://github.com/modjolt/modjolt/blob/main/docs/PLATFORMS.md)), Node.js 22, git, the GitHub CLI (`gh`) signed in to any GitHub account (to verify the release), on Linux also bubblewrap and Chromium from the distribution (not a snap), and a few GB free ([full list](https://github.com/modjolt/modjolt/blob/main/docs/QUICKSTART.md)).
- Use a test setup: the customised app runs with your own rights, and undo restores code, not data.

**What it does and doesn't do:** Secured operations and the top Authorize button show a closed padlock (labelled "locked") until authorized and an open one after; logging out closes them again. An operation that needs two schemes stays closed while only one is authorized. The top button opens as soon as any scheme is authorized, as in stock. Label texts and CSS are unchanged, so the closed padlock is now full strength and the open one dimmed; custom CSS or scripts that target the `locked`/`unlocked` classes see the swap. No colour change, no third state for optional security. Checked in headless Chrome against the built bundle with OpenAPI 3.0 and Swagger 2.0 specs, including the real Authorize dialog and logout; a guard compares 20 whole-page snapshots with stock, padlocks masked. Swagger UI's related unit tests pass (55, with 4 new). It answers [swagger-ui#4402](https://github.com/swagger-api/swagger-ui/issues/4402).

**[What it changes, its checks and evidence →](lock-icon/README.md)** · **Did it work for you? [Tell us](https://github.com/modjolt/modjolt/issues/new?template=it-worked.yml&title=Worked%3A%20modjolt/swagger-ui-lock-icon%20on%20%3Csystem%3E)** (two minutes, optional) · Problems with this mod: open an issue here (no tokens, private URLs or credentials). ModJolt itself: [its repository](https://github.com/modjolt/modjolt).

Made with [ModJolt](https://github.com/modjolt/modjolt): *Don't rebuild it. Make it yours.* Independent mod, not endorsed by SmartBear or the Swagger UI project; the code change follows Swagger UI's Apache-2.0 licence ([UPSTREAM-LICENSE](lock-icon/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

---

**This is a ModJolt mod:** one feature for your own copy of Swagger UI, with the checks that show it works and the exact version it was built on. [ModJolt](https://github.com/modjolt/modjolt) brings game-style modding to the open-source apps you use every day, powered by AI: create features, install and combine other people's mods, share your own, and keep them working as the app evolves.

**[More mods in the catalog →](https://github.com/modjolt/modjolt#the-catalog)** · **[Make your own →](https://github.com/modjolt/modjolt#what-would-you-change)** · *Make the feature. Keep the change.*
