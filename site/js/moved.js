// The site used to live on GitHub Pages. Send people on to the new address, and to the same page there.
// Saved work can't follow them, so anyone who has some stays and sees a notice instead.
if (location.hostname === 'tha0ms.github.io') {
  let work = false;
  try { work = Object.keys(localStorage).some((k) => /^vpl-(prac-|classes|notes|bench|stats|rivals)/.test(k)); } catch { /* blocked, so nothing is saved */ }
  if (work) document.documentElement.dataset.moved = '1'; else location.replace(`https://ohmworklab.pages.dev/${location.search}${location.hash}`);
}
// Anyone going straight to the lab or another screen shouldn't see the home page flash past first.
if (location.hash.length > 2) document.documentElement.dataset.deep = '1';
