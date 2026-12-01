# LIMI Lighting TV work

Read [LG-TV.md](LG-TV.md) before changing the storefront for the LG. Start TV UI work from `integration/lighting-tv` and open a pull request back to that branch.

- Keep TV presentation and interaction changes in `src/`. Use the existing catalogue, design and adviser contracts. Check the desktop layout if a change touches shared code.
- Scope your work to this repository. Use the LG remote and the paired LIMI TV OS Companion for device checks. Ask the operator about anything that requires changing the TV, LIMI Home, the Companion, networking, the live service or its credentials.
- Use a local build or the LG browser preview for in-progress changes. Production releases use the approved kiosk host and an operator-selected commit.
- Keep device addresses, live host details, credentials, pairing codes and user data out of commits, screenshots and pull requests.

For work on the shared adviser, catalogue or server, use the relevant project brief and coordinate that change with the kiosk maintainer.
