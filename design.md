# Vita design direction

## Monochrome Editorial Mobile

Vita uses a near-black canvas, white editorial headings, tracked uppercase metadata, sharp rectangular components, and one-pixel rules. The visual language is intentionally quiet so medication, appointments, and health notes remain the focal content.

- Canvas: `#121212`
- Surfaces: `#1E1E1E` and `#242424`
- Foreground: `#FAFAFA`
- Secondary text: `#8E8E8E`
- Borders: `#2E2E2E`
- Positive semantic accent only: `#22C55E`
- Radius: `0` everywhere except genuinely circular indicators
- Elevation: none; borders and whitespace establish hierarchy
- Heading voice: Instrument Sans, regular, tight tracking
- Body and metadata: Geist, with uppercase tracking for labels

## Implementation dials

- ENERGY 2: strong contrast and editorial headings, without decorative noise.
- RHYTHM 2: consistent data sections with larger breathing room around page headers.
- MOTION 1: interaction feedback only; no continuous animation.

The grayscale system is used because Vita presents sensitive health records and should keep attention on user data rather than colorful decoration. Green remains available only for positive semantic deltas, not general chrome.
