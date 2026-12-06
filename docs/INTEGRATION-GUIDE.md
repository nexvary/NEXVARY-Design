# Integration guide

The current reference runs as a React/Vite application. Clone the destination, run `npm ci` and `npm run dev`. Build with `npm run build` to produce the static reference. A published npm package is outside the current milestone.

Set the root language/direction and apply [the theme stylesheet](VISUAL-IDENTITY.md). Connect the shell to the consuming application's route state through the active navigation item, hrefs and callback. Provide an actual destination per anchor to preserve opening in a new tab. Use the synthetic fixtures as examples of presentation shapes.

Use the product backend for auth, authorization, tenant boundaries and any change to live data. Treat display preferences as untrusted, local presentation state. Dedicated Laravel/Inertia and REST consumer examples and product-specific guides are tracked in P10.
