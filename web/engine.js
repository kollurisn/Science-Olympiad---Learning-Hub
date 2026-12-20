// Loads the Rust/WebAssembly engines. If they are missing or fail, falls back to engine_js.js.
export async function loadEngine() {
  try {
    const q = await import(new URL('pkg/quiz_core/quiz_core.js', import.meta.url).href);
    const p = await import(new URL('pkg/sm_physics/sm_physics.js', import.meta.url).href);
    await q.default();
    await p.default();
    const e = { kind: 'Rust (WebAssembly)' };
    for (const m of [q, p]) for (const k of Object.keys(m)) if (typeof m[k] === 'function' && k !== 'default' && k !== 'initSync') e[k] = m[k];
    return e;
  } catch (err) {
    const js = await import('./engine_js.js');
    return { kind: 'JavaScript backup', ...js };
  }
}
