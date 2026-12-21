/**
 * The app's screens are drawn 1:1 to the 1440 px frames of the Figma prototype. To fill any
 * screen from a tablet to a wide monitor without a horizontal scrollbar, the frame is scaled
 * with CSS `zoom` to the width of the window:
 *
 * - `--fit-app` (app and workspace screens): window width / 1440, at most FIT_APP_MAX, so a
 *   1280 px laptop sees the whole frame and a 1920 px monitor is filled edge to edge.
 * - `--fit-web` (website and sign-in on their desktop layout, from 1280 px): shrinks the
 *   1440 px frame on 1280–1439 px windows; wider windows keep 1:1 (the website is fluid there).
 *
 * - `--fit-app-inv` (1 / --fit-app): `.fit-reset` undoes the frame's zoom for screens laid out
 *   fluidly at their real size (the post flow), so they fill the width without growing.
 *
 * Runs inline in <head> before the first paint and again on every resize.
 */
export const FIT_FRAME = 1440;
export const FIT_APP_MAX = 1.5;

export const fitInitScript = `(function(){var d=document.documentElement;function f(){var w=d.clientWidth||window.innerWidth;var a=Math.min(w/${FIT_FRAME},${FIT_APP_MAX});d.style.setProperty("--fit-app",String(a));d.style.setProperty("--fit-app-inv",String(1/a));d.style.setProperty("--fit-web",String(Math.min(1,w/${FIT_FRAME})))}f();window.addEventListener("resize",f)})();`;
