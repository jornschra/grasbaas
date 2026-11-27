# De Grasbaas · website

A new website for De Grasbaas (robot mowers, Husqvarna Automower® specialist) with an Apple-like look.

## What's in it
- **Intro**: a robot mower drives across the screen in lanes and mows the grass into stripes (canvas 2D, with flying grass clippings). It can be skipped with "Overslaan", Esc or scrolling. Skipped automatically when *reduced motion* is on.
- **3D showcase** (three.js): a procedurally modelled robot mower that keeps driving through 50–90k instanced blades of grass and leaves a mowed strip behind it. The camera follows the scroll position across four scenes: hero → wireless (EPOS™ boundary + satellite signal) → whisper-quiet → slopes (AWD).
- Statement text that lights up word by word, animated counters, a bento grid with an app mockup, horizontal scroll-driven "Werkwijze" (process) section, model carousel with filters, interactive **advice tool** (area, slope, complexity, wireless) with a live animation, service per season, FAQ and a contact form (opens a pre-filled e-mail).

## Edit before going live
At the top of `js/main.js`:
- `SITE`: e-mail, phone, WhatsApp, service area, KvK number (empty fields are not shown)
- `MODELS`: models and specifications (indicative; check against husqvarna.com)

## Run locally
```sh
cd docs && python3 -m http.server 8000
```
Static site without a build step; three.js r160 is in `vendor/`.
