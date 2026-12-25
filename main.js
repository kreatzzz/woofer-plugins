// render registry text as text, including publisher names and descriptions.
function element(tag, className, text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function link(label, href, className = "button quiet") {
  const node = element("a", className, label);
  node.href = href;
  return node;
}

const features = {
  "provider:lyrics": "Lyrics",
  "provider:translate": "Translation",
  "provider:romanize": "Romanization",
};

// the app picks a colour and a set of sine frequencies from a name the same
// way, for anything without artwork. these are its eight hues in oklch.
const hues = [258, 311, 40, 160, 220, 65, 8, 274];

function hash(seed) {
  let bits = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(seed)) bits = Math.imul(bits ^ byte, 0x01000193) >>> 0;
  return bits;
}

// waves are drawn once per size, as svg. a canvas would be a layer of its own,
// copied and blended again on every frame of a scroll.
function draw(svg, lines) {
  new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = svg;
    if (width && height) svg.innerHTML = lines(width, height);
  }).observe(svg);
}

function curve(width, at) {
  const points = Array.from({ length: 91 }, (_, i) => (i / 90 * width).toFixed(1) + " " + at(i / 90).toFixed(1));
  return "M" + points.join("L");
}

function print(seed, svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), ink = "rgb(255 255 255 / 0.3)", spacing = 9) {
  const bits = hash(seed);
  const pick = (shift, from, to) => from + (to - from) * ((bits >>> shift) & 255) / 255;
  const [long, sweep] = [pick(0, 3.6, 6.8), pick(8, 2.4, 4.2)];
  const [short, turn] = [pick(16, 1.8, 4.4), pick(24, 2.6, 4.6)];
  svg.setAttribute("aria-hidden", "true");
  draw(svg, (width, height) => {
    const rows = Math.ceil(height * 1.7 / spacing);
    let paths = "";
    for (let row = 0; row < rows; row++) {
      const t = row / rows;
      paths += `<path d="${curve(width, x => (t * 1.7 - 0.35 + Math.sin(x * long + t * sweep) * 0.2
        + Math.cos(x * short - t * turn) * 0.12) * height)}"/>`;
    }
    return `<g fill="none" stroke="${ink}" stroke-width="1.5">${paths}</g>`;
  });
  return svg;
}

function card(plugin, featured) {
  const article = element("article", "sleeve");
  article.style.setProperty("--hue", hues[hash(plugin.id) % hues.length]);
  const about = plugin.capabilities.map(kind => features[kind]).join(", ")
    + " by " + plugin.publisher + ", version " + plugin.version;
  const access = plugin.domains.length ? "Connects to " + plugin.domains.join(", ") : "No network access";
  const actions = element("div", "actions");
  actions.append(link("Open in Woofer", "woofer://install?plugin=" + encodeURIComponent(plugin.id), "button"));
  if (!featured) {
    const download = link("Download .wasm", "/plugins/" + plugin.id + "/plugin.wasm");
    download.download = plugin.id + ".wasm";
    actions.append(download);
  }
  if (plugin.homepage?.startsWith("https://")) actions.append(link("Source", plugin.homepage));
  article.append(
    print(plugin.id),
    element("h3", "", plugin.name),
    element("p", "", about),
    element("p", "", plugin.description),
    element("p", "access", access),
    actions,
  );
  if (!featured) {
    const details = element("details", "digest");
    details.append(
      element("summary", "", Math.round(plugin.size / 1024) + " KB · SHA-256"),
      element("code", "", plugin.sha256),
    );
    article.append(details);
  }
  return article;
}

async function loadCatalog(host, featured) {
  const response = await fetch("/registry.json");
  if (!response.ok) throw Error("Registry unavailable");
  const { api, plugins, updated } = await response.json();
  if (api !== 1 || !plugins.every(p => /^[a-z0-9]+([_-][a-z0-9]+)*$/.test(p.id)
      && p.capabilities.every(kind => Object.hasOwn(features, kind)))) {
    throw Error("Unsupported registry");
  }
  const date = document.getElementById("updated");
  if (date) date.textContent = "Updated " + updated + ".";

  function display(kind) {
    const visible = kind ? plugins.filter(p => p.capabilities.includes(kind)) : plugins;
    const items = featured ? visible.slice(0, 2) : visible;
    host.replaceChildren(...items.map(p => card(p, featured)));
    if (!items.length) host.textContent = "No plugins available yet.";
  }
  display("");
  const filters = document.getElementById("filters");
  if (!filters || !plugins.length) return;
  for (const [kind, name] of Object.entries({ "": "All", ...features })) {
    if (kind && !plugins.some(p => p.capabilities.includes(kind))) continue;
    const button = element("button", "", name);
    button.setAttribute("aria-pressed", String(!kind));
    button.addEventListener("click", () => {
      for (const item of filters.children) item.setAttribute("aria-pressed", String(item === button));
      display(kind);
    });
    filters.append(button);
  }
}

const host = document.querySelector(".sleeves");
if (host) {
  loadCatalog(host, host.id === "featured").catch(() => {
    host.textContent = "The catalog could not be loaded. ";
    host.append(link("Try again", location.href, ""));
  });
}

for (const svg of document.querySelectorAll("[data-print]")) {
  print(svg.dataset.print, svg, "rgb(84 229 150 / 0.5)", 13);
}

// the sign-in poster: ninety-six sine lines that thicken from green ink into
// the dark of the section they touch.
function poster(width, top, reach, end, rows = 96) {
  const mix = (from, to, t) => from + (to - from) * t;
  let paths = "", line;
  for (let row = 0; row < rows; row++) {
    const t = row / (rows - 1), thick = t ** 3;
    const ink = `rgb(${mix(7, 21, thick)} ${mix(29, 18, thick)} ${mix(20, 16, thick)})`;
    line = curve(width, x => top + reach * (0.95 * t
      + Math.sin(x * 6.4 + t * 3.5) * 0.17 + Math.cos(x * 3.8 - t * 4) * 0.09));
    paths += `<path d="${line}" stroke="${ink}" stroke-width="${mix(Math.max(reach * 0.3 / rows, 1.2), reach * 2.2 / rows, thick)}"/>`;
  }
  return `<g fill="none">${paths}</g><path d="${line}V${end}H0" fill="#151210"/>`;
}

const [opening, closing] = document.querySelectorAll(".waves");
if (opening) {
  const shelf = document.querySelector(".poster .window");
  draw(opening, (width, height) => {
    const reach = Math.min(Math.max(width * 0.52, 340), 760);
    return poster(width, shelf.offsetTop - reach * 0.1, reach, height);
  });
  // the last poster is the first one upside down: the dark thins into green.
  draw(closing, width => {
    const reach = Math.min(Math.max(width * 0.3, 260), 440);
    return `<g transform="matrix(1 0 0 -1 0 ${reach * 1.35})">${poster(width, reach * 0.12, reach, reach * 2)}</g>`;
  });
}

const lyrics = document.querySelector(".lyrics");
lyrics?.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  const { toggle } = button.dataset;
  if (toggle) {
    button.setAttribute("aria-pressed", String(lyrics.toggleAttribute("data-" + toggle)));
  } else {
    lyrics.querySelector("[aria-current]").removeAttribute("aria-current");
    button.setAttribute("aria-current", "true");
  }
});
