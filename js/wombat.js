/* Wombat — the way in: text -> model -> layout -> SVG. The page and the command line both call W.run. */
(function (W) {
  'use strict';
  W.version = '0.4.0';

  // run(text, file) -> { model, layout, svg, width, height, offset, errors, warnings, stats }
  // With errors there is no picture: the messages say what to change.
  function run(text, file = 'diagram.wombat', opt = {}) {
    const model = W.parse(String(text).replace(/\r\n?/g, '\n'), file);
    const out = { model, layout: null, svg: null, width: 0, height: 0, errors: model.errors, warnings: model.warnings, stats: null };
    if (model.errors.length) return out;
    model.warnings.push(...W.textWarnings(model));
    const R = W.place(model);
    const r = W.renderSVG(model, R);
    Object.assign(out, { layout: R, svg: r.svg, width: r.width, height: r.height, offset: r.offset });
    // the numbers of the layout, and its problems as warnings (also without --check: the page shows them)
    out.stats = W.measure(model, R);
    model.warnings.push(...W.layoutWarnings(model, out.stats));
    const byPos = (a, b) => a.line - b.line || a.col - b.col;
    out.warnings.sort(byPos);
    return out;
  }

  W.run = run;
})(globalThis.Wombat = globalThis.Wombat || {});
