# Vita design direction

## Light premium dashboard

Vita uses a soft gray canvas, white cards with generous rounded corners, one blue hero surface per screen, and an orange accent reserved for attention. The layout follows a mobile dashboard rhythm: personal header, one hero metric, quick actions, a reminder card, then data rows.

- Canvas: `#F4F6FB`
- Cards: `#FFFFFF`
- Primary: `#1D4ED8` (blue)
- Primary tint: `#E8F0FE`
- Attention: `#C2410C` on `#FFEDD5`
- Critical: `#B91C1C` on `#FEE2E2`
- Confirmed: `#15803D` on `#DCFCE7`
- Text: `#0F172A` / `#475569` / `#5B6B80`
- Border: `#E2E8F0`

## Layout rhythm

| Token | Value |
| --- | --- |
| Screen gutter | 24px |
| Section gap | 24px |
| Card gap | 12px |
| Card padding | 16-20px |
| Card radius | 20px |
| Hero radius | 24px |
| Button height | 48px |
| Button radius | 14-16px |
| List row height | 64-72px |
| Bottom tab bar | 72px |

## Components

- **Screen wrapper**: gray canvas, 24px horizontal gutter, 32px bottom breathing room.
- **Header**: avatar or back button, 22px semibold title, 44px circular icon button on a white surface.
- **Hero card**: blue surface with a 135 degree gradient, 22px padding, 44px metric, 8px progress track, inline secondary metric below a translucent divider.
- **Quick actions**: three equal white tiles, 38px tinted icon square, 12px semibold label, minimum 96px height.
- **Reminder card**: white card with a 44px icon tile and chevron; solid blue when the event is today, red tint when overdue.
- **List row**: white card, 44px icon tile, title plus 12px metadata, 44px action circle.
- **Badge**: pill, 10px uppercase label, tinted background, no border.
- **Bottom navigation**: white bar, 21px icons, 10px labels, blue active state.

## Color meaning

| Color | Meaning |
| --- | --- |
| Blue | primary information and progress |
| Orange | attention, low stock, upcoming action |
| Green | completed or safe |
| Red | overdue or destructive |
| Gray | metadata and secondary structure |

Color is never the only signal: every state also carries a label or an icon.

## Typography

System UI stack (`Segoe UI`, `system-ui`) on web so no font request is needed. Weights carry hierarchy: 700 for headings and metrics, 600 for titles and labels, 400 for body and metadata.

## Motion and elevation

Shadows are soft and low contrast: `0 6px 16px rgba(15, 23, 42, 0.07)` for cards and `0 12px 28px rgba(15, 23, 42, 0.12)` for raised surfaces. Interaction feedback only; no continuous animation.

## Screen map

- **Beranda**: header, medicine progress hero, quick actions, control reminder, today's medicine rows, secondary links (faskes, emergency).
- **Obat**: header with add action, stock cards with progress bars, finished medicine list.
- **Kontrol**: header with add action, upcoming visit card, visit history with vital pills.
- **Timeline**: header with view toggle, search field, filter chips, timeline list or calendar grid.
- **Pengaturan**: grouped white cards with 64px rows and 48px toggles.
- **Masuk**: centered brand block and a 420px form card.
