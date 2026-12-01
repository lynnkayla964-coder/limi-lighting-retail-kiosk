# LIMI Lighting on the LG TV

This branch adds TV mode to the showroom prototype. It keeps the current
catalogue and Gemini Live lighting adviser. The paired LIMI Lux iPhone app
supplies text so the TV browser does not need a microphone or wake listener.
Open LIMI Lighting on the TV and select **Enable TV sound** once with the remote.
After that, voice requests go to the lighting adviser and it speaks from the TV.
Arrow keys move between visible rows, OK selects, and Back returns to the
selected light after closing its details. Browse two rows at a time and use
**Next** or **Previous** for the rest of the collection. Open any light to
choose an option, compare its photos or save it to **Your shortlist**. Back
from the catalogue returns to LIMI Home.

## Bundled catalogue preview

Run `npm ci` and `npm run build:tv` with ImageMagick available on your
build machine. On a Developer Mode TV, install it from the LIMI Home repo with
`LIMI_LUX_DIST=/absolute/path/to/dist-tv python3 -I tools/install.py lg_c1 --lighting`. The bundle includes the public catalogue and product photos
for browsing, filtering and shortlisting on the TV. The adviser, photo
search, and phone or staff sharing require the private pilot host. On the
founder’s LG, use its existing administrator SSH setup and preserve the active
LIMI Home release and startup configuration.

## Private pilot host

Build on the approved kiosk host with `npm ci` and `npm run build`. Use Node
22+ and the approved Vertex AI project, with Google authentication available
to the server process. Start with `npm start` under the host's service manager.

On a Linux Docker host, `deploy/compose.yaml` packages the build and keeps the
kiosk running across host reboots. With the approved source release checked out,
create `/etc/limi-lighting-kiosk/kiosk.env` (owner-only), plus a `vertex` directory
beside it. Put the project, region, voice mode, unused local port and proxy key
in the env file. If the host uses a workload credential file, mount it from the
`vertex` directory and set `GOOGLE_APPLICATION_CREDENTIALS=/run/vertex/adc.json`
in the env file. The container's unprivileged UID 1000 must be able to read the
credential. Use a dedicated Vertex identity with access to the kiosk project.

```sh
RELEASE=$(git rev-parse HEAD) LIMI_TV_ORIGIN=https://kiosk.example \
  docker compose -f deploy/compose.yaml up -d --build
```

- Set `LIMI_TV_ORIGIN` to the pilot's private HTTPS origin. Set
  `LIMI_TV_PROXY_KEY` to a private random value of at least 32 bytes.
- Put the HTTPS proxy on the same host and restrict access to the pilot network.
  Forward HTTP and WebSocket upgrades to the loopback service. Preserve the
  configured HTTPS Host and browser Origin, and overwrite the request header
  `X-Limi-TV-Proxy-Key` with the server-side value before forwarding. Keep this
  value in the proxy's secrets. The kiosk process binds to loopback in this mode.
- The phone also needs access to that private HTTPS origin if QR photo upload or
  shortlist sharing will be used. Proxy the scoped QR page and API routes and
  keep SSE unbuffered for photo upload notifications.
- Configure the active LIMI Home app with the resulting `https://…/?tv` URL.
  `LIMI_LUX_URL` sets this when building a fresh LIMI Home package.
  The storefront can be framed by the TV's packaged Home app. Keep the TV
  origin private and the Voice mode on Live for this pilot.

Before installing on the LG, check that the private service loads the catalogue
and can start a real Gemini Live session. On the TV verify remote focus, spoken
recommendations and the resulting product view, Back to LIMI Home, and the
phone microphone route after leaving the shop. Check QR uploads with synthetic
images from the pilot network. Refer to [KNOWN-ISSUES.md](KNOWN-ISSUES.md) for
the original kiosk's audit findings before considering a retail deployment.
