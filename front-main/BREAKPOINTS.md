# Responsive Breakpoints

## Tailwind CSS Default Breakpoints

| Prefix | Min Width | CSS                        | Devices               |
|--------|-----------|----------------------------|-----------------------|
| `sm`   | 640px     | `@media (min-width: 640px)`  | Mobile landscape      |
| `md`   | 768px     | `@media (min-width: 768px)`  | Tablets               |
| `lg`   | 1024px    | `@media (min-width: 1024px)` | Laptops               |
| `xl`   | 1280px    | `@media (min-width: 1280px)` | Desktops              |
| `2xl`  | 1536px    | `@media (min-width: 1536px)` | Large screens         |

## Usage Examples

```tsx
// Mobile first approach
<div className="text-sm md:text-base lg:text-lg xl:text-xl">
  Responsive text
</div>

// Hide on mobile, show on desktop
<div className="hidden md:block">
  Desktop only content
</div>

// Show on mobile, hide on desktop
<div className="block md:hidden">
  Mobile only content
</div>

// Responsive grid
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
  Grid items
</div>

// Responsive padding
<div className="p-4 md:p-6 lg:p-8 xl:p-12">
  Content with responsive padding
</div>
```

## Device Reference

| Device Type        | Width Range     | Breakpoint |
|--------------------|-----------------|------------|
| Mobile (portrait)  | < 640px         | default    |
| Mobile (landscape) | 640px - 767px   | `sm:`      |
| Tablet             | 768px - 1023px  | `md:`      |
| Laptop             | 1024px - 1279px | `lg:`      |
| Desktop            | 1280px - 1535px | `xl:`      |
| Large Desktop      | >= 1536px       | `2xl:`     |
