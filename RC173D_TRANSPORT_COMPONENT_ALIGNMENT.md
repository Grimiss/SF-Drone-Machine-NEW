# RC173d — Tape Transport Component Alignment

## Changes
1. RECORD head
   - Repositioned to the RC173c diagonal-to-horizontal lower-path transition.
   - Its lower working face meets the tape at y=145.
   - X position is derived from the current left-reel path transition (`leftLead`).

2. PINCH ROLLER
   - Repositioned to the first lower-path kink after the head area (x=212).
   - It sits below the tape; at engagement its upper circumference meets tape y=145.
   - Existing 7 px lateral engagement/retraction behaviour is preserved.

3. CAPSTAN
   - Repositioned to the final lower horizontal transition before the tape angles upward to the right reel.
   - Its lower circumference meets the tape at that path contact.
   - X position is derived from the current right-reel path transition (`rightLead`).

## Geometry source
Component contact points are derived from the existing RC173c path geometry through `TapeMechanismMath.componentGeometry(leftX,rightX)`. The RC173c `pathD()` implementation was not changed.

## Loop lengths
- Record-head and capstan contacts follow the path transition points where those transitions move with reel spacing.
- Pinch contact remains fixed because its RC173c lower-path kink is fixed at x=212.
- No new component motion was introduced beyond the existing pinch engagement movement and existing roller rotation.

## Protected behaviour
No changes to physical tape clock, loop phase, blue-splice mapping/orientation, PLAY-head phase reference, Track-O-View, reel animation, transport, Scrub, recording/SOS, Fixed/Polyloop, audio routing, DSP, AUX or UI panel geometry.

## Manual visual verification still required
Inspect shortest/default/longest loop geometry and one complete tape circulation in a browser, with special attention to component/tape contact and RC173b physical-splice/Track-O-View crossing sync.
