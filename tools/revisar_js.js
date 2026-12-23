// Revisa que index.html no tenga errores de escritura en su código, para no publicar una app que no abre.
// Uso:   node tools/revisar_js.js
const fs = require("fs"), vm = require("vm"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const re = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g;
let m, n = 0;
while ((m = re.exec(html))) {
  if (/type="(?!text\/javascript|module)/.test(m[1])) continue;
  new vm.Script(m[2], { filename: "index.html", lineOffset: html.slice(0, m.index).split("\n").length - 1 });
  n++;
}
if (!n) throw new Error("index.html no tiene código");
console.log("código revisado:", n, "partes");
