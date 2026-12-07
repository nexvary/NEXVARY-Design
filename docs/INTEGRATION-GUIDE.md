# Integration guide

The current reference runs as a React/Vite application. Clone the destination, run `npm ci` and `npm run dev`. Build with `npm run build` to produce the static reference. A published npm package is outside the current milestone.

Set the root language/direction and apply [the theme stylesheet](VISUAL-IDENTITY.md). Connect the shell to the consuming application's route state through the active navigation item, hrefs and callback. Provide an actual destination per anchor to preserve opening in a new tab. Use the synthetic fixtures as examples of presentation shapes.

Use the product backend for auth, authorization, tenant boundaries and any change to live data. Treat display preferences as untrusted, local presentation state. Dedicated Laravel/Inertia and REST consumer examples and product-specific guides are tracked in P10.

## Local package artifacts

Run `npm ci`, then `npm run build:packages` and `npm run verify:consumers`. The build emits ESM, TypeScript declarations and applicable styles/assets for ten packages. The verification command packs and installs all packages in three temporary consumers and builds them outside this checkout.

The independent consumers live in [React + Vite](../examples/react-vite), [React + REST](../examples/react-rest) and [Laravel + Inertia](../examples/laravel-inertia). In Laravel, install the locked PHP dependencies with Composer, build the example frontend using the local tarballs, and serve the example through `php -S 127.0.0.1:8000 -t public public/router.php`. `php verify.php` independently exercises the Inertia report route. Use a compatible PHP runtime with the Composer lockfile. The example was resolved with PHP 8.5.

| Product guide |
| --- |
| [NEXVARY-Web-Platform](integrations/NEXVARY-Web-Platform.md) |
| [NEXVARY CX Cloud](integrations/NEXVARY-CX-Cloud.md) |
| [NEXVARY Research Intelligence](integrations/NEXVARY-NRI.md) |
| [NEXVARY Mail Center](integrations/NEXVARY-Mail-Center.md) |
| [NEXVARY Panel](integrations/NEXVARY-Panel.md) |
| [P-Urban](integrations/P-Urban.md) |

The independently installed React/Vite consumer includes a lazy analytics route for CX Cloud, NRI, Mail Center, Panel, Web Platform and P-Urban fixtures. It imports `ChartCard` and `@nexvary/charts/styles.css` from the installed package. The examples contain synthetic product-shaped scenarios and can switch the chart data to Arabic. They run entirely inside this repository; integration into external product repositories still requires separate authorization.
