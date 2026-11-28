// Clickable azimuth compass for antenna rotor control.
//
// Double-click (configurable) anywhere on the dial to compute a bearing
// (0-359 degrees, 0 = up/north, clockwise) from the click position and get
// called back with it. Knows nothing about any specific rotor, protocol, or
// backend -- wire onPick() to whatever sends a bearing to your hardware.
//
// Originally built as one panel of a ham radio station dashboard (an SVG
// azimuthal map with a rotor beam overlay you could click to re-point), then
// extracted into this standalone, dependency-free module.

export function createCompass(container, options = {}) {
  const {
    size = 720,              // native square drawing size, in SVG units
    margin = 45,             // extra margin around the dial for tick labels
    trigger = "dblclick",    // "dblclick" or "click"
    backgroundUrl = null,    // optional background image (your own map); omit for plain rings
    getBearing = () => 0,    // () => current pointed bearing, 0-359
    getTarget = () => null,  // () => pending/target bearing to show as a second wedge, or null
    getWind = () => null,    // () => wind direction to show as a thin line, or null
    onPick = () => {},       // (bearingDeg) => called when the dial is clicked
  } = options;

  const canvas = size + margin * 2;
  const cx = size / 2, cy = size / 2;
  const edgeR = size / 2 - 0.1;

  // Polar -> cartesian, with 0deg pointing up (north) instead of the
  // mathematical convention of 0deg pointing right -- hence the `-90`.
  function pc(r, deg) {
    const rad = (deg - 90) * Math.PI / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  // Beam endpoint + a narrow wedge polygon either side of it, for drawing
  // "pointing in direction `deg`" as a filled shape rather than a bare line.
  function beamPoint(deg) { return pc(edgeR, deg); }
  function beamWedge(deg) {
    const a = pc(edgeR, deg - 8), b = pc(edgeR, deg + 8);
    return `${cx},${cy} ${a.x},${a.y} ${b.x},${b.y}`;
  }

  // Inverse of pc(): click position (relative to dial center) -> bearing.
  function pointToBearing(ex, ey) {
    let theta = Math.atan2(ey - cy, ex - cx) * 180 / Math.PI + 90;
    if (theta < 0) theta += 360;
    return Math.round(theta) % 360;
  }

  function ticks() {
    let svg = "";
    for (let deg = 0; deg < 360; deg += 10) {
      const cardinal = deg % 90 === 0;
      const major = deg % 30 === 0;
      const outer = pc(edgeR + 6, deg);
      const inner = pc(cardinal ? edgeR - 26 : major ? edgeR - 18 : edgeR - 10, deg);
      const label = pc(edgeR + 26, deg);
      svg += `<line x1="${outer.x}" y1="${outer.y}" x2="${inner.x}" y2="${inner.y}" `
        + `stroke="#eceff1" stroke-width="${cardinal ? 3 : major ? 2 : 1}" stroke-opacity="${major ? 0.9 : 0.55}"/>`;
      svg += `<text x="${label.x}" y="${label.y}" dy="0.35em" fill="${cardinal ? "#fff" : "#cfd8dc"}" `
        + `stroke="#0E1417" stroke-width="${cardinal ? 3 : 2.2}" paint-order="stroke" stroke-linejoin="round" `
        + `font-size="${cardinal ? 18 : major ? 13 : 10.5}" font-weight="${cardinal ? 700 : major ? 600 : 500}" `
        + `text-anchor="middle" font-family="system-ui,sans-serif">${deg}°</text>`;
    }
    return svg;
  }

  container.innerHTML = `
    <div style="position:relative;width:100%;max-width:${canvas}px;aspect-ratio:1/1;">
      ${backgroundUrl
        ? `<img src="${backgroundUrl}" draggable="false" alt="compass background"
             style="position:absolute;inset:${(margin / canvas) * 100}%;width:${(size / canvas) * 100}%;height:${(size / canvas) * 100}%;border-radius:50%;"/>`
        : `<svg viewBox="0 0 ${canvas} ${canvas}" style="position:absolute;inset:0;width:100%;height:100%;">
             <circle cx="${cx + margin}" cy="${cy + margin}" r="${edgeR}" fill="#11161b" stroke="#2a333b"/>
           </svg>`}
      <svg data-role="dial" viewBox="0 0 ${canvas} ${canvas}" style="position:absolute;inset:0;width:100%;height:100%;cursor:crosshair;">
        <g transform="translate(${margin},${margin})" data-role="overlay">
          <rect x="0" y="0" width="${size}" height="${size}" fill="transparent"/>
        </g>
      </svg>
      <div data-role="readout" style="position:absolute;bottom:4%;left:50%;transform:translateX(-50%);
        font:700 1.4rem system-ui,sans-serif;color:#fff;text-shadow:0 0 4px #000;"></div>
    </div>`;

  const overlay = container.querySelector('[data-role="overlay"]');
  const svgEl = container.querySelector('[data-role="dial"]');
  const readout = container.querySelector('[data-role="readout"]');

  function render() {
    const bearing = ((getBearing() % 360) + 360) % 360;
    const target = getTarget();
    const wind = getWind();

    let targetSvg = "";
    if (target != null) {
      const p = beamPoint(target);
      targetSvg = `<polygon points="${beamWedge(target)}" fill="#e53935" fill-opacity="0.35" stroke="#b71c1c" stroke-width="1.5" stroke-opacity="0.8"/>
        <line x1="${cx}" y1="${cy}" x2="${p.x}" y2="${p.y}" stroke="#b71c1c" stroke-width="2" stroke-dasharray="6,4" stroke-opacity="0.9"/>`;
    }

    let windSvg = "";
    if (wind != null) {
      const p = beamPoint(wind);
      windSvg = `<line x1="${cx}" y1="${cy}" x2="${p.x}" y2="${p.y}" stroke="#e4a34b" stroke-width="4" stroke-opacity="0.85"/>`;
    }

    overlay.innerHTML = `
      <rect x="0" y="0" width="${size}" height="${size}" fill="transparent"/>
      <polygon points="${beamWedge(bearing)}" fill="#4caf50" fill-opacity="0.55" stroke="#1b5e20" stroke-width="1.5" stroke-opacity="0.6"/>
      <line x1="${cx}" y1="${cy}" x2="${beamPoint(bearing).x}" y2="${beamPoint(bearing).y}" stroke="#1b5e20" stroke-width="2" stroke-opacity="0.6"/>
      ${targetSvg}
      ${windSvg}
      ${ticks()}`;
    readout.textContent = `${Math.round(bearing)}°`;
  }

  function handleClick(evt) {
    const rect = svgEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const scale = canvas / rect.width; // square viewBox, so one scale factor covers both axes
    const x = (evt.clientX - rect.left) * scale - margin;
    const y = (evt.clientY - rect.top) * scale - margin;
    onPick(pointToBearing(x, y));
  }
  svgEl.addEventListener(trigger, handleClick);

  render();
  return {
    render,
    destroy() { svgEl.removeEventListener(trigger, handleClick); container.innerHTML = ""; },
  };
}
