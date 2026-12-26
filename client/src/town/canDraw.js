let draws;
/** Can this browser draw the town? Asked once; the context is given back at once. */
export default function canDraw() {
  if (draws === undefined) {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    draws = !!gl;
  }
  return draws;
}
