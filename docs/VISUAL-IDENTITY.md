# Visual identity

NEXVARY Signature uses the supplied reference colors `#020817`, `#63E7FF`, `#3B82F6` and `#D8F6FF`. The standalone showcase also includes Enterprise Light, Enterprise Dark, and Security Command. The appearance section in Settings previews the four themes and persists visual preferences for this browser.

## Applying a theme

Load `packages/tokens/theme.css` and set `data-theme` on the document root to `signature`, `light`, `dark` or `command`. Set the document's `lang` and `dir` from the user's locale. Arabic uses the bundled Noto Kufi Arabic font.

Products can layer custom properties over the default style sheet using product selectors after the theme. Set accent, accent background, focus and semantic status tokens together and verify their contrast on the chosen surfaces.

```css
:root[data-product="sample"] {
  --nx-accent-foreground: #8ce3ff;
  --nx-accent-solid: #8ce3ff;
  --nx-on-accent: #06202b;
  --nx-accent-border: #3a8ca8;
  --nx-focus: 2px solid var(--nx-accent-foreground);
}
```

| Token family | Examples |
| --- | --- |
| Surface and text | `--nx-background`, `--nx-panel`, `--nx-text`, `--nx-muted` |
| Accents and gradients | `--nx-accent-foreground`, `--nx-brand-gradient` |
| Status | `--nx-positive`, `--nx-warning`, `--nx-critical` |
| Typography | `--nx-font-latin`, `--nx-font-rtl`, `--nx-text-sm` |
| Space, border and corner radius | `--nx-space-4`, `--nx-border-width`, `--nx-radius-sm` |
| Elevation and overlay | `--nx-shadow`, `--nx-overlay`, `--nx-z-overlay` |
| Motion and keyboard focus | `--nx-motion-fast`, `--nx-ease`, `--nx-focus` |

The showcase layout changes at 560px, 850px and 1120px. These thresholds are also exported for consumers from `packages/tokens/preferences.ts`. Native CSS media queries use numeric values because standard custom properties cannot be read in a media condition. High contrast increases border prominence and focus width while preserving the active theme. Reduced motion follows operating system preferences and can also be enabled locally. Forced colors use platform focus and border colors.

Playwright exercises all four theme selections, samples color contrast using Axe, and checks Arabic display, persistence, high contrast, and operating-system motion and forced-color preferences.

## Official artwork

The shared admin stylesheet loads the official day artwork for `light` and the night artwork for the dark palettes. It selects one width using viewport breakpoints. In system mode the effective palette follows the OS. The workspace layer has no animation, honors intensity settings, and is suppressed when high contrast or forced colors are active.

Products that use a different approved image can pass a root-relative or document-relative local WebP or AVIF path for either `AdminShell.backgroundImages` slot. The other slot uses the official default. Keep these assets deployable from that product's own origin. See the [asset manifest](BRAND-ASSET-MANIFEST.md) and [visual verification](BRAND-VISUAL-VERIFICATION.md).
