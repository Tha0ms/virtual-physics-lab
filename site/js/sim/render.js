// Shared "something on screen changed" flag, so the lab only redraws when needed.
export const render = { dirty: true };
export const markDirty = () => { render.dirty = true; };
