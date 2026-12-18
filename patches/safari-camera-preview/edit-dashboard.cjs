// Dashboard half of the Safari camera preview fix. See README.md.
// Usage: node edit-dashboard.cjs <flows.json> <output.json>
// Stops without writing if a node is not as shipped.
// Node edits taken from fix-safari-camera.sh, based on
// https://github.com/fairscope/PlanktoScope/pull/1021
const fs = require("node:fs")
const [input, output] = process.argv.slice(2)
const flows = JSON.parse(fs.readFileSync(input, "utf8"))

function edit(id, label, replacements) {
  const node = flows.find((n) => n.id === id)
  if (!node) throw new Error(`${label}: dashboard node not found`)
  for (const [pattern, replacement] of replacements) {
    const result = node.format.replace(pattern, replacement)
    if (result === node.format) throw new Error(`${label}: dashboard node is not as shipped`)
    node.format = result
  }
}

const SRC = [/src="\/preview\/node-red"/, 'src="/preview/node-red?rotate=-90"']

// The rotation moves from the iframe into the preview page.
const IFRAME_CSS = [
  /(\.responsive-iframe \{\s*position: absolute;)[^}]*?(border: none;[^}]*?)\s*transform: [^;]*;/,
  "$1\n    top: 0;\n    left: 0;\n    width: 100%;\n    height: 100%;\n    $2",
]
edit("5fedc522b345193c", "Preview", [SRC, IFRAME_CSS])
edit("6a0b3b7b9f767135", "Acquisition", [SRC, IFRAME_CSS])

// Here the iframe leaves the rotated box. The overlays stay in it, so they
// still line up with the picture.
edit("db1ef284071e60a1", "Camera calibration", [
  SRC,
  [/(<div class="rotated-content">)\s*(<iframe[^]*?<\/iframe>)/, "$2\n                  $1"],
  [/\.rotated-content \{ /, ".rotated-content { pointer-events: none; "],
])

fs.writeFileSync(output, JSON.stringify(flows, null, 4) + "\n")
