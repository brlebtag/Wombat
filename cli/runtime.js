/* Wombat — loads the page's engine in Node. The files of js/ are browser scripts that put what they do in
   globalThis.Wombat; here they are only loaded, in order. Used by the command line and the tests. */
'use strict';
const path = require('path');

const MODULES = [
  'text/inter', 'text/text', 'core/read', 'core/colors', 'core/common', 'core/talk', 'free/free', 'uml/structure', 'uml/behavior',
  'layout/nsimplex', 'layout/layered', 'render/shapes', 'uml/draw', 'uml/draw-behavior', 'db/draw-db', 'db/draw-chen', 'flow/draw-flow', 'bpmn/draw-bpmn', 'machinations/draw-machinations', 'uml/sequence', 'uml/communication', 'uml/timing', 'uml/plantuml', 'db/db', 'db/chen', 'db/sql', 'flow/flowchart', 'bpmn/bpmn', 'machinations/machinations', 'layout/place', 'render/svg', 'text/inter-outlines', 'render/raster', 'render/sheet', 'render/png', 'check', 'report', 'wombat', 'studio/link',
];

if (!globalThis.Wombat || !globalThis.Wombat.run) {
  for (const f of MODULES) require(path.join(__dirname, '..', 'js', f + '.js'));
}

module.exports = { W: globalThis.Wombat, MODULES };
