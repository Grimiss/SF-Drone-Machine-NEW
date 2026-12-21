# RC178a — Automation Settings visibility and AUX feedback repair

## Cause
RC178 appended the Automation Settings navigation to `.expansionHeader`, but an older rule in `style.css` hides that container (`display:none!important`). The Automation Settings panel therefore existed but could not be opened via the UI.

## Fix
- Moved the navigation to the visible `#expansionSurface` overlay, placing buttons in unused hardware panel space.
- Switched the separate Automation Settings face into the existing first-two-column expansion footprint with a return-to-hardware button.
- Added a live eight-value AUX send monitor on the Automation Settings face, updated at most every 250 ms through the existing playback update.
- Kept the existing eligibility checkbox bindings and existing mixer automation unchanged.

## AUX behaviour
AUX1 and AUX2 can be independently automated only when their individual send values are above zero, eligibility is ON, Auto Mix is running, and PLAY is active. At MED rates, a parameter may wait 16–32 seconds for a scheduled move and interpolate for 18–43 seconds, which makes it subtle to see. View the sends on the main four-track screen, or view their current percentages in the Expansion Module's Automation Settings face. These are values, not fake meter activity.

## Files changed
- `fourtrack-wireframe.js`
- `style.css`
- `index.html` (build label)

## Verification
- 164/164 current unit tests passed.
- JavaScript syntax checks passed.
- Manual browser visual test and audible AUX evolution check required.
