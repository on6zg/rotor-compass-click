# rotor-compass-click

A small, dependency-free SVG compass widget for pointing an antenna rotor
(or anything else you aim by bearing): draws a dial with degree tick marks
and a beam wedge, and double-clicking anywhere on it computes a bearing
(0-359°, 0 = north, clockwise) and hands it to a callback you provide.

Live demo: open `index.html` directly in a browser, or see it on
[GitHub Pages](https://on6zg.github.io/rotor-compass-click/) once enabled for
this repo.

## Why

Built as one panel of a ham radio station dashboard (click a spot on an
azimuthal map to re-point a Yaesu/K3NG-driven rotor), then pulled out into
its own file since the compass math and click handling have nothing
station-specific about them.

## Usage

```html
<div id="compass"></div>
<script type="module">
  import { createCompass } from "./compass.js";

  const compass = createCompass(document.getElementById("compass"), {
    getBearing: () => myRotor.currentHeading,   // 0-359, called on every render()
    getTarget: () => myRotor.pendingTarget,      // optional second wedge, or null
    getWind: () => null,                         // optional thin indicator line, or null
    onPick: (bearingDeg) => myRotor.sendTarget(bearingDeg),
  });

  // Call compass.render() whenever your own state changes (e.g. on your
  // poll loop's tick, or after a fetch() resolves).
  setInterval(compass.render, 1000);
</script>
```

No build step, no dependencies -- it's one ES module. `backgroundUrl` lets
you drop in your own map image (e.g. an azimuthal projection centered on
your own station) behind the dial; without it you get a plain dark circle.

## License

MIT -- see [LICENSE](LICENSE).
