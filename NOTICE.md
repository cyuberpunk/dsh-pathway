# Third-party notices

dsh-pathway vendors skill content under `vendor/` and generates namespaced copies under `skills/`. Each upstream project keeps its own license. The snapshots were taken on 2026-12-23.

| Creator | Upstream | License | Local notice |
| --- | --- | --- | --- |
| Addy Osmani | [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | MIT, Copyright (c) 2025 Addy Osmani | `vendor/addy/LICENSE` |
| Emil Kowalski | [emilkowalski/skills](https://github.com/emilkowalski/skills) | MIT, Copyright (c) 2026 Emil Kowalski | `vendor/emil/LICENSE` |
| Matt Pocock | [mattpocock/skills](https://github.com/mattpocock/skills) | MIT, Copyright (c) 2026 王辰浩 | `vendor/matt/LICENSE` and `vendor/matt/skills/LICENSE` |
| pstack | [cursor/plugins pstack](https://github.com/cursor/plugins/tree/main/pstack) | MIT, Copyright (c) 2026-PRESENT leiwang | `vendor/pstack/LICENSE` |
| Superpowers | [obra/superpowers](https://github.com/obra/superpowers) | MIT, Copyright Jesse Vincent and contributors | `vendor/superpowers/README.md`, License section |

The Superpowers snapshot comes from the DeepSeek Harness adaptation `superpowers-dsh` version 0.5.0. Its README states that the skills are MIT-licensed content adapted from obra/superpowers. The snapshot has a README and package metadata but no standalone license file.

The local bundle copies upstream skill directories and renames frontmatter skill ids to `<creator>-<skill>`. It removes `disable-model-invocation` from vendored skill frontmatter so DSH can offer those skills to the model.

## References

The DSH integration follows the public plugin API and the interface patterns demonstrated by these projects. Their code is not vendored.

- [FeatherHunter/dsh-mattpocock-skills-deck](https://github.com/FeatherHunter/dsh-mattpocock-skills-deck): deck above the chat bar.
- [l246804/dsh-pstack](https://github.com/l246804/dsh-pstack): chat bar shortcut, session command, and remote service patterns.

The dsh-pathway source in this repository is released under the MIT License. See [LICENSE](LICENSE).
