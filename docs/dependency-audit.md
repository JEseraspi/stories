# Dependency audit snapshot

30 October 2026 landscape conversion: network-enabled Expo Doctor now passes 19/20 checks and reports 15 existing SDK-managed packages behind its current patch recommendations. The conversion changes no dependency versions. Offline `npm run check` and Android/iOS/web bundle exports pass; this does not supersede the security-audit snapshot below.

Checked on 18 October 2026 after installing the Expo SDK 58 foundation.

`npm audit` reports 57 affected dependency entries: 31 high and 26 moderate, with no critical entries. These counts include parent packages affected by the same transitive advisory; they do not represent 57 independent vulnerabilities.

The underlying advisories in this snapshot concern `braces`, `node-forge`, `sprintf-js`, and `uuid`. Parent entries include Expo, Metro, React Native, and test/build tooling. Expo dependency compatibility and all 20 Expo Doctor checks pass independently.

Several npm remediation proposals downgrade Expo to SDK 44, React Native to 0.72, Skia to v1, or Jest to v25. Those proposals conflict with the selected architecture and are not suitable automated fixes. No forced dependency downgrade or unverified package override is applied. Recheck compatible upstream patches before distributing a release and assess advisories against the actual shipped/runtime and development paths when implementation exists.

A nonbreaking `npm audit fix --dry-run --ignore-scripts --json` check still reported the same 57 affected entries. Its proposed tooling patch changes were not applied because they did not resolve the reported advisories; the validated SDK baseline and lockfile are retained.

To refresh the report:

```sh
npm audit
```

Do not treat a successful compatibility check as a clean security audit, or a successful JavaScript bundle as native/device verification.
