/**
 * The app's screens are drawn to the 1440 px frames of the Figma prototype. They are shown a
 * little smaller than the frames (compact, more content on screen) and their layouts stretch
 * to the window's width, so nothing grows on a wide monitor:
 *
 * - `--fit-app` (app and workspace screens): window width / 1440, at most FIT_APP_MAX (0.88),
 *   so narrow windows still see the whole frame and wide ones get more room, not bigger type.
 * - `--fit-web` (website and sign-in on their desktop layout, from 1280 px): shrinks the
 *   1440 px frame on 1280–1439 px windows; wider windows keep 1:1 (the website is fluid there).
 *
 * - `--fit-app-inv` (1 / --fit-app): `.fit-reset` undoes the frame's zoom for screens laid out
 *   fluidly at their real size (the post flow), so they fill the width without growing.
 *
 * Runs inline in <head> before the first paint and again on every resize.
 */
export const FIT_FRAME = 1440;
export const FIT_APP_MAX = 0.88;

export const fitInitScript = `(function(){var d=document.documentElement;function f(){var w=d.clientWidth||window.innerWidth;var a=Math.min(w/${FIT_FRAME},${FIT_APP_MAX});d.style.setProperty("--fit-app",String(a));d.style.setProperty("--fit-app-inv",String(1/a));d.style.setProperty("--fit-web",String(Math.min(1,w/${FIT_FRAME})))}f();window.addEventListener("resize",f)})();`;
