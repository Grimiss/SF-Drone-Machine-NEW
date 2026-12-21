# RC169a — Keyboard focus correction

Small corrective build only.

- SPACE still routes through the authoritative PLAY/PAUSE commands.
- Before invoking transport, SPACE now blurs any previously focused non-editable hardware control (for example a range/fader or button), preventing the browser from also visually selecting/pressing that control.
- `*` applies the same focus-release rule before routing through the existing REC command.
- Editable text/number/contenteditable fields remain protected by the existing shortcut guard and are not blurred/overridden.
- No transport, scrub, DSP, geometry or state behaviour was otherwise changed.
