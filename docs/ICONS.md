# NEXVARY icons

Use `Icon` from `@nexvary/icons` for functional graphics and conventional controls. `AdminIcon` maps existing navigation IDs to the same catalog. `iconNames`, `artworkIconNames`, `symbolIconNames` and `brandIconNames` provide typed catalog entries.

```tsx
import { Icon } from '@nexvary/icons';
import shieldUrl from '@nexvary/icons/svg/shield.svg?url';

<Icon name="shield" size={18} />
<Icon name="chevron-right" directional />
```

Supply visible text or an accessible label on a button or link. Icons are decorative by default. A standalone graphic can use the `label` property. Use `directional` for a control whose direction follows reading order. Brand logos and trend indicators retain their orientation. Import `@nexvary/tokens/theme.css` for RTL and forced-color presentation.

The full-color artwork uses original vector housings, faces and details on a 24-unit grid. Package builds also ship standalone SVGs for non-React consumers. Their gradients reference IDs in the same file. The asset audit checks the local references and an explicit passive element and attribute list. There is no runtime CDN dependency.

The official platform links use the Facebook, GitHub, YouTube and X mark outlines from Font Awesome Free 6.7.2. Their CC BY 4.0 attribution and source revision accompany the application and package. The previously extracted redirect artwork is retained as a licensed reference. [Platform mark attribution](../public/licenses/FONT-AWESOME-BRANDS.txt) · [Redirect notices](../public/licenses/LICENSE-REDIRECT-ICONS.txt)

The live component catalog under **Tokens and icons** lists every packaged icon. Its search also recognizes existing sidebar route names.
