/* Wombat — the way in: text -> model -> layout -> SVG. The page and the command line both call W.run. */
(function (W) {
  'use strict';
  W.version = '0.31.0';

  // run(text, file, { use, time }) -> { model, layout, svg, width, height, offset, errors, warnings, stats, lines, time }
  // With errors there is no picture: the messages say what to change. use: { name: version } (see js/core/talk.js).
  // time: how long reading, the layout and the drawing took, in ms (--check --time); it changes from run to run, so
  // it never goes into a picture
  function run(text, file = 'diagram.wombat', opt = {}) {
    const clock = opt.time ? () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) : () => 0;
    const t0 = clock();
    text = String(text).replace(/\r\n?/g, '\n');
    const model = W.parse(text, file, { use: opt.use });
    const t1 = clock();
    const out = { model, layout: null, svg: null, width: 0, height: 0, errors: model.errors, warnings: model.warnings, stats: null, lines: text.split('\n') };
    if (model.errors.length) return out;
    model.warnings.push(...W.textWarnings(model));
    const R = W.place(model);
    const t2 = clock();
    const r = W.renderSVG(model, R);
    if (opt.time) out.time = { read: t1 - t0, layout: t2 - t1, draw: clock() - t2 };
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
