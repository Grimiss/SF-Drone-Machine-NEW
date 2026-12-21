# RC175a — Delometer Open-Controls / Right-Column Scaling Regression Repair

## Scope
Layout-only repair. Delometer DSP, AUX2 routing, tape-delay behaviour, CRT physics, trails, collisions, HEAD PERF, DOT PERF, Oscillifilter/AUX1 and all other audio systems are unchanged.

## Exact root cause

RC175's Delometer HTML replacement emitted one extra closing `</div>` immediately after the Delometer panel.

Instead of:

`.scopeStack`
- Oscillifilter
- Delometer
- Effexascope

followed by the sidebar,

the RC175 DOM became effectively:

`.scopeStack`
- Oscillifilter
- Delometer
`</scopeStack>`
- Effexascope
- later closing container
- sidebar in the altered surrounding hierarchy

### Why Effexascope escaped
The master geometry rules that constrain the compact modulation panels rely on them being direct children of `.scopeStack`. Once Effexascope was outside that container, the established fixed child geometry no longer applied. Its canvas retained `width:100%; height:100%`, but “100%” was now resolved against the wrong larger layout context. That is why the yellow waveform appeared enormous behind the machine.

### Why the sidebar shrank/scaled
The premature `.scopeStack` closure also shifted subsequent closing-tag ownership and changed the sidebar's effective parent/layout context. Although a fixed nav rule still existed, the malformed hierarchy allowed earlier grid/flex sizing rules to participate incorrectly, recreating the compressed sidebar appearance.

### RC175 change that caused it
The regression came from the RC175 Delometer panel replacement markup, not from Delometer DSP or from the global scaler. The replacement ended with `</div></div>` where only the Delometer panel's own closing `</div>` belonged.

## Repair
- Removed the single accidental extra closing `</div>` in `index.html`.
- Applied the identical repair in `_static_check.html`.
- Restored Oscillifilter, Delometer and Effexascope as three direct children of the same `.scopeStack`.
- Sidebar is once again a sibling following `.scopeStack`, matching the established pre-RC175 hierarchy.
- Added module-identity fixed-geometry rules so containment no longer depends solely on `nth-child` position.
- Added explicit Effexascope panel/canvas paint containment.
- Locked sidebar basis to 96px so it cannot flex-shrink.
- While Delometer is expanded, Oscillifilter/Effexascope UIs are `display:none`; their DSP/state remains untouched.
- HIDE returns all three compact panels to their established slots.

## Geometry preserved
- Oscillifilter compact: x1270 y75 w275 h267
- Delometer compact: x1270 y349 w275 h243
- Effexascope compact: x1270 y600 w275 h264
- Delometer expanded: x1270 y75 w275 h789
- Sound Factory sidebar: x1552 y75 w96 h789

No global scale, main-machine geometry or Delometer internal upper/CRT/lower arrangement was changed.

## Recurrence prevention
The new explicit `[data-scope-module=...]` geometry/containment rules remain valid even if the number/order of internal elements changes later. Expanded units hide sibling UI panels rather than allowing dormant canvases to remain visible under the expanded module.

## Manual visual verification still required
- compact state: three right-column modules + normal sidebar;
- Delometer OPEN: only Delometer visible in modulation column, sidebar unchanged;
- no yellow Effexascope canvas behind machine;
- Delometer HIDE restores all three slots;
- repeat OPEN → HIDE several times;
- later Oscillifilter/Effexascope OPEN states should be visually checked when implemented/tested.
