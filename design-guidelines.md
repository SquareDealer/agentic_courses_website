# Anthropic Design Style Guidelines for React

## Color Palette

### Primary Colors
- **Background**: `#FFFFFF` (pure white)
- **Text Primary**: `#000000` (pure black)
- **Text Secondary**: `#666666` (medium gray)
- **Text Tertiary**: `#999999` (light gray)

### Accent Colors
- **Primary Blue**: `#0A66CC` (Anthropic blue)
- **Success Green**: `#10B981` (emerald)
- **Warning Amber**: `#F59E0B` (amber)
- **Error Red**: `#EF4444` (red)
- **Neutral Gray**: `#F3F4F6` (very light gray)

### Border & Divider
- **Border Light**: `#E5E7EB` (light gray)
- **Border Medium**: `#D1D5DB` (medium gray)
- **Hover Overlay**: `rgba(0, 0, 0, 0.03)` (subtle dark overlay)

## Typography

### Font Family
- **Primary**: `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', sans-serif`
- **Mono**: `'Courier New', monospace` (для кода)

### Font Sizes & Line Heights
- **Display**: 32px, 40px line-height (заголовки уровня 1)
- **Heading 1**: 24px, 32px line-height
- **Heading 2**: 20px, 28px line-height
- **Heading 3**: 16px, 24px line-height
- **Body Large**: 16px, 24px line-height
- **Body**: 14px, 20px line-height
- **Body Small**: 12px, 16px line-height
- **Caption**: 11px, 16px line-height

### Font Weights
- **Regular**: 400
- **Medium**: 500 (для кнопок, active элементов)
- **Semibold**: 600 (для заголовков)
- **Bold**: 700 (редко)

## Spacing System
Используется система, кратная 4px:
- `4px` - xs
- `8px` - sm
- `12px` - md
- `16px` - lg
- `24px` - xl
- `32px` - 2xl
- `48px` - 3xl
- `64px` - 4xl

## Border Radius
- **None**: 0px
- **Small**: 4px (для small элементов)
- **Medium**: 8px (для основных элементов)
- **Large**: 12px (для больших блоков)
- **Full**: 9999px (для pills, avatars)

## Shadow System
- **None**: нет тени
- **Subtle**: `0 1px 2px rgba(0, 0, 0, 0.05)`
- **Small**: `0 1px 3px rgba(0, 0, 0, 0.1), 0 1px 2px rgba(0, 0, 0, 0.06)`
- **Medium**: `0 4px 6px rgba(0, 0, 0, 0.1), 0 2px 4px rgba(0, 0, 0, 0.06)`
- **Large**: `0 10px 15px rgba(0, 0, 0, 0.1), 0 4px 6px rgba(0, 0, 0, 0.05)`

## Transitions & Animations
- **Duration Fast**: 150ms
- **Duration Normal**: 200ms
- **Duration Slow**: 300ms
- **Easing**: `cubic-bezier(0.4, 0, 0.2, 1)` (ease-in-out)
- **Timing Function**: preferredReducedMotion respecting

## Button Styles

### Primary Button
- Background: Anthropic blue (#0A66CC)
- Text: white
- Padding: 10px 16px (normal), 8px 12px (small)
- Border Radius: 6px
- Font Weight: 500
- Cursor: pointer
- Hover: darken background 10%
- Active: darken background 20%
- Disabled: opacity 0.5, cursor not-allowed

### Secondary Button
- Background: transparent
- Border: 1px solid #D1D5DB
- Text: #000000
- Hover: background #F3F4F6
- Active: background #E5E7EB

### Ghost Button
- Background: transparent
- Border: none
- Text: #0A66CC
- Hover: background #F3F4F6

### Danger Button
- Background: #EF4444
- Text: white
- Similar states as primary

## Input Fields

### Text Input / Textarea
- Border: 1px solid #D1D5DB
- Border Radius: 6px
- Padding: 10px 12px
- Font Size: 14px
- Background: #FFFFFF
- Focus: border #0A66CC, outline none, box-shadow subtle blue
- Disabled: background #F3F4F6, opacity 0.6
- Error: border #EF4444
- Placeholder color: #999999

## Cards & Containers

### Card
- Background: #FFFFFF
- Border: 1px solid #E5E7EB
- Border Radius: 8px
- Padding: 16px (default)
- Shadow: subtle
- Hover: border #D1D5DB, shadow small (if interactive)

### Panel / Aside
- Background: #F9FAFB (off-white)
- Border: 1px solid #E5E7EB
- Border Radius: 8px

## Layout & Spacing

### Container Width
- **Small**: 640px (mobile-first)
- **Medium**: 768px
- **Large**: 1024px
- **XL**: 1280px
- **2XL**: 1536px

### Padding
- **Page**: 16px (mobile), 24px (tablet), 32px (desktop)
- **Section**: 32px
- **Component**: 16px

### Gap Between Elements
- **Tight**: 8px
- **Normal**: 16px
- **Loose**: 24px

## Typography Rules

### Headings
- Всегда используйте semibold или bold
- Letter spacing: -0.5px (для больших заголовков)
- Margin-bottom: 12px
- Max width: 70 characters (для readability)

### Body Text
- Line length: 50-75 characters (оптимально)
- Margin-bottom: 16px
- Color: #666666 для secundary текста

### Links
- Color: #0A66CC
- Text decoration: none
- Hover: underline, color darker
- Active: color: #0952A6

## Component Patterns

### Badges
- Padding: 4px 8px
- Font Size: 12px
- Border Radius: 4px
- Background: зависит от типа
- Display: inline-flex, align-items center

### Tags / Pills
- Padding: 6px 12px
- Font Size: 13px
- Border Radius: 16px
- Background: #F3F4F6
- Color: #666666

### Dividers
- Height: 1px
- Background: #E5E7EB
- Margin: 16px 0

### Loading States
- Use opacity transitions
- Spinner: circular loading icon, 24px or 32px
- Duration: smooth 2s rotation

## Accessibility

### Color Contrast
- Normal text: minimum 4.5:1 contrast ratio
- Large text: minimum 3:1 contrast ratio
- Don't rely on color alone

### Focus States
- Visible focus ring: 2px solid #0A66CC
- Offset: 2px от элемента

### Interactive Elements
- Minimum touch target: 44x44px
- Clear hover/active states
- Keyboard navigation поддержка

## Responsive Design

### Breakpoints
- **Mobile**: 0px - 640px
- **Tablet**: 641px - 1024px
- **Desktop**: 1025px+

### Rules
- Mobile-first approach
- Stack elements vertically на мобилях
- Increase touch targets на мобилях
- Simplify на мобилях

## Dark Mode (если требуется)

### Dark Colors
- Background: #0F0F0F или #1A1A1A
- Text Primary: #FFFFFF
- Text Secondary: #B3B3B3
- Border: #333333
- Card Background: #1F1F1F
- Adjust shadows accordingly

## Visual Hierarchy

1. **Primary Actions**: Primary blue button
2. **Secondary Actions**: Secondary button or link
3. **Tertiary Actions**: Ghost button or text link
4. **Disabled**: Reduced opacity, no pointer

## Whitespace

- Use whitespace to separate concepts
- Don't pack elements too tightly
- Use padding over margin when possible
- Vertical rhythm: maintain consistent spacing

## Icons

- Size: 16px, 20px, 24px (standard)
- Color: inherit from context
- Stroke width: 2px
- Rounded corners: 2px-4px

## Code Examples in Visuals

- Font family: monospace
- Font size: 12px-13px
- Background: #F3F4F6
- Padding: 4px 6px
- Border radius: 3px
- Line height: 1.5