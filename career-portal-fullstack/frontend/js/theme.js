/* theme.js - loaded in <head> so the dark/light theme is applied
   before the page paints (prevents a white flash). */
(function () {
  let theme = null;
  try { theme = localStorage.getItem("cc_theme"); } catch (e) {}
  if (!theme) {
    theme = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.setAttribute("data-theme", theme);
})();
