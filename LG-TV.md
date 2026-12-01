# LIMI Lighting TV handoff

## Start here

LIMI Home is already installed on the LG. Its **LIMI Lighting** tile opens the hosted storefront in a separate-origin frame. Restarting or replacing the kiosk service is sufficient to publish the approved storefront build. Close and reopen the tile to load a published update.

The LG runs webOS with Chromium 79. The production build already targets Chrome 79. Keep TV interaction in that browser's feature set and confirm focus and layout on the physical screen.

## Connect to the TV

1. Join the site Wi-Fi, turn on the LG and open **LIMI Lighting** from the LIMI Home dock with the physical remote.
2. Use the arrow buttons to move focus, **OK** to select and **Back** to leave a view. **Explore lighting** opens the catalogue. **Next** and **Previous** turn pages. Open a product to see its real images, choose a variant or add it to **Your shortlist**.
3. For a voice check, use the paired **LIMI TV OS Companion**. If it needs pairing, go to LIMI Home **Settings → Phone microphone**, enter the code shown on the TV in the Companion and connect. Reopen **LIMI Lighting** before speaking. The phone supplies the request and the TV plays the reply. The app displays one caption over the current store view.

Use the site's normal TV and Companion access for development. TV administrator accounts, root keys and browser debugging access are reserved for the TV operator. The TV operator also owns the startup setup, LIMI Home package, system apps and recovery.

## Make a change

Use Node.js 22+ and start from the TV integration branch, which contains the kiosk developer's shared storefront and adviser plus the LG adaptation.

```sh
git clone --branch integration/lighting-tv https://github.com/lynnkayla964-coder/limi-lighting-retail-kiosk.git
cd limi-lighting-retail-kiosk
git switch -c fix/tv-storefront
npm ci
npm run build
python3 -m http.server 5179 --bind 127.0.0.1 --directory dist
```

Open `http://127.0.0.1:5179/?tv` on your computer. Use arrow keys, Enter and the visible close controls to check the UI. For a local desktop comparison, use the same URL without `?tv`.

For a physical TV preview, stop that preview process. Start it again bound to **your development computer's** site-network IPv4 address. In the LG's regular browser, open the generated URL. The supported setup uses the site's existing network access.

```sh
printf 'Development computer IPv4: '
read -r KIOSK_DEV_IPV4
python3 -m http.server 5179 --bind "$KIOSK_DEV_IPV4" --directory dist
```

Use `http://<development-computer-ip>:5179/?tv` on the LG. Serve only `dist` and stop the preview after checking it. If the site's network blocks the URL, finish the layout check on your computer and ask the site operator about preview access. The browser preview checks layout, catalogue, photos and remote focus. Check the Companion bridge and spoken replies from the installed **LIMI Lighting** tile on the approved release. For local adviser development, use the existing [Vertex setup](README.md#run-locally) with your own authorized account.

Start in `src/tv-storefront.jsx`, `src/tv-remote.js` and the TV styles in `src/style.css`. `src/main.jsx` owns the shared storefront state, product details and voice rendering. Keep the existing product and adviser contracts. Any shared adviser, handset or TV platform change goes through its own maintainer.

## Check and push

- Run `npm run build` and `git diff --check`. Check the computer preview and use the LG remote for the final 10-foot layout check.
- Check focus from the dock into the storefront, catalogue paging, product photos and variants, saving a light, opening the shortlist, and Back from a product. Use synthetic examples and remove any items you added for the check.
- For a published release, send a product request through the Companion. Confirm the intended product opens, the caption stays over the current screen, and the reply plays on the TV. Check a repeat request with another product open and exercise save and open shortlist as separate requests.
- Check responsiveness during focus moves, image loading and a spoken reply. Record device observations in the pull request. Specify the measurement and conditions if you report a frame rate.

```sh
git diff --name-status origin/integration/lighting-tv...HEAD
git push -u origin HEAD
```

Push to your own branch after committing your changes. Open a pull request targeting `integration/lighting-tv`. If you lack write access, push your branch to your fork and open the pull request from there. Include the commit, the LG checks and any remaining issues. A GitHub push publishes the source change. The release operator promotes the reviewed commit to the kiosk host.

## Release boundary

The existing service uses [Docker Compose](deploy/compose.yaml), a private HTTPS route and an approved Vertex identity. The designated release operator keeps a fixed source revision and the previous image, runs the approved kiosk release on the host, verifies the hosted storefront and then reopens the existing TV tile. Production access and host-specific configuration live in the private operator runbook. Leave the TV's package, startup and system settings in the operator's hands.
