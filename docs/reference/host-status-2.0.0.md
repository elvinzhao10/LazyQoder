# Host compatibility for 2.0.0

Vendor feeds were checked on 2026-12-19. These are separate from installed builds and previous observed compatibility. Newer vendor builds need their own native-session acceptance.

| Host or surface | Vendor feed | Observed compatibility |
| --- | --- | --- |
| Qoder CN IDE | [1.45.0](https://changelog.qoder.cn/en/ide) | 1.44.1 installed; earlier native browser |
| Qoder CN CLI | [1.2.1](https://changelog.qoder.cn/en/cli) | 1.2.1 staged previously |
| Qoder CN Desktop | [0.6.11](https://static.qoder.com.cn/qoder-app/releases/latest-mac.yml) | 0.6.11 hosted workflow and browser |
| QoderWake CN | [1.3.4-cn](https://ide.qoder.com.cn/qoderwake-cn/channels/manifest.json) | Documented external browser route; live activation pending |

Use the [host routes](host-routes.md) and [installation guide](../03-install-and-host-verification.md) for the selected native client. Keep native package pins and compatibility variants aligned with the installed host. Mainland releases are the primary targets where distinct channels exist. International editions with equivalent maintained capabilities are untested. Retired editions are outside active 2.0 support.

The 2.0 visual candidate passed Qoder CN Desktop 0.6.11 built-in browser, table sorting and the Agents board/graph. Isolated native CLI plugin installation passed. QoderWake has its own external-browser route, with live activation still pending. Check the matching [installation path](../03-install-and-host-verification.md) and [release notes](../../RELEASE_NOTES.md) before upgrading your active workspace.
