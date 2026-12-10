/* Wombat — loads the page's engine in Node. The files of js/ are browser scripts that put what they do in
   globalThis.Wombat; here they are only loaded, in order. Used by the command line and the tests. */
'use strict';
const path = require('path');

const MODULES = [
  'text/inter', 'text/text', 'core/read', 'core/colors', 'core/common', 'free/free', 'uml/structure',
  'layout/nsimplex', 'layout/layered', 'render/shapes', 'uml/draw', 'layout/place', 'render/svg', 'text/inter-outlines', 'render/raster', 'render/png', 'check', 'report', 'wombat',
];

if (!globalThis.Wombat || !globalThis.Wombat.run) {
  for (const f of MODULES) require(path.join(__dirname, '..', 'js', f + '.js'));
}

module.exports = { W: globalThis.Wombat, MODULES };
