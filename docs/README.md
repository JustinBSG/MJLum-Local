# MJLum documentation

The current release is **Version 1 · Release 2 (1.5.0 / Build 10)**. UAT was accepted on 24 December 2026 (Hong Kong time). The source branch is `main`; release tag `v1.5.0` is the current tag. `v1.0.0` stays on `e50f8ec`.

MJLum (麻雀諗) is a scorekeeper for in-person Hong Kong Mahjong. The third character of its Chinese name is 諗 (U+8AD7). Players use physical tiles; the app records their results.

| Document | Purpose |
|---|---|
| [releases/v1.5.0.md](releases/v1.5.0.md) | Current Version 1.5.0 wireless TV display, Spotify now-playing, dark mode, and Liquid Glass TV UI |
| [releases/v1.4.0.md](releases/v1.4.0.md) | Version 1.4.0 Apple Liquid Glass buttons, table shortcut & stats upgrades, and size/RAM optimizations |
| [releases/v1.3.0.md](releases/v1.3.0.md) | Version 1.3.0 animal player logos with unique picker and Version 2 doc cleanup |
| [releases/v1.2.0.md](releases/v1.2.0.md) | Version 1.2.0 iPadOS landscape UI, redesigned popups & history, and performance upgrades |
| [releases/v1.1.0.md](releases/v1.1.0.md) | Version 1.1.0 Apple Liquid Glass & iOS system theme redesign |
| [releases/v1.0.4.md](releases/v1.0.4.md) | Version 1.0.4 timeline ledger redesign |
| [releases/v1.0.3.md](releases/v1.0.3.md) | Version 1.0.3 share image capture and logo update |
| [releases/v1.0.2.md](releases/v1.0.2.md) | Version 1.0.2 share and table update |
| [releases/v1.0.1.md](releases/v1.0.1.md) | Version 1.0.1 table and home update |
| [releases/v1.0.0.md](releases/v1.0.0.md) | First-release scope, provenance, versions, and validation record |
| [deployment.md](deployment.md) | Android APKs, free iPhone installation and renewal, EAS/TestFlight, offline checks, and troubleshooting |
| [guide.md](guide.md) | Scoring, session behavior, and product decisions, with reference evidence distinguished from inference |
| [product.md](product.md) | Entry point to product rules |
| [features.md](features.md) | Implemented features and interface interactions |
| [development.md](development.md) | Development background, second-release TV display planning (iOS AirPlay and Android Hybrid Miracast + Local LAN Web Server, Spotify now-playing info, and phone status-bar info; notification setting removed for privacy), and a later-planning note on YouTube sharing the AirPlay screen |
| [../app/README.md](../app/README.md) | Environment setup, Expo Go, validation, and asset-generation commands |
| [../design-system/mjlum/MASTER.md](../design-system/mjlum/MASTER.md) | Adopted design system |
| [../design-system/mjlum/IMPLEMENTATION.md](../design-system/mjlum/IMPLEMENTATION.md) | Screen mapping and shared components |
| [../design-system/mjlum/pages/tv-display.md](../design-system/mjlum/pages/tv-display.md) | Confirmed 16:9 Layout A TV display design spec (Version 1 · Release 2) |
| [ui-ux-pro-max-skill.md](ui-ux-pro-max-skill.md) | Design-skill installation and usage background |

## Documentation language

Write documentation headings, explanations, and instructions in English. Keep the app's Chinese name, exact interface labels, preset names, and reference quotations when needed to identify them accurately, and provide an English explanation. The app interface remains Traditional Chinese (Hong Kong).

## Scope and evidence

The first release supports Hong Kong Mahjong on one device, with local data, no accounts, no ads, and no cloud synchronization or data sharing. Wireless TV score display is planned for Version 1 · Release 2 on iOS (AirPlay unique display) and Android (Hybrid: Miracast `Presentation` plus an embedded Local LAN Web Server opened in a TV browser), showing 現時賽果 only plus display-only Spotify now-playing info (via optional Spotify login with a Disconnect control) and current phone status-bar info across both OSes. A 21 December 2026 麻雀諗 product decision moved phone info into the second release, finalized these cross-OS wireless display rules, and removed the previously planned AirPlay notification setting for privacy. A 25 November 2026 later-planning product note records that only YouTube is fine to share the AirPlay screen with 現時賽果; official-doc and player-policy tensions stay open (see [guide.md](guide.md) and [development.md](development.md)). Taiwanese Mahjong, Japanese Mahjong, Pong/Kong (horse-racing) variants, and Hong Kong-style Taiwanese Mahjong are deferred until later.

The guide distinguishes **MJLum product decisions**, **reference-demonstrated behavior**, and **unspecified behavior**. A release designation does not turn a proposed formula into reference evidence. Unsupported scoring combinations remain blocked in the implementation.

## Promoting documentation from UAT to main

Documentation corrections and translations belong on `main` so users see them in the default branch. Commit and validate them on `uat`, review the differences, then promote the documentation commit to `main` and push both branches. If UAT also contains unreleased application changes, promote only the relevant documentation commits or files instead of merging unrelated work.

Keep published release tags at their designated commits. Documentation updates after `e50f8ec` appear on the branch tips; they do not move `v1.0.0` or change the app version.
