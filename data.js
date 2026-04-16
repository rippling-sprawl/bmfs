// Loads everything.json (which is JSONP wrapped in jsonp_nn17(...)).
// Works from file:// and from an HTTP server: we inject a <script> tag so
// browsers don't complain about fetch/CORS.

window.jsonp_nn17 = function (payload) {
  window.__NUGS_DATA__ = payload;
};

window.loadNugsData = function () {
  if (window.__NUGS_LOAD_PROMISE__) return window.__NUGS_LOAD_PROMISE__;

  window.__NUGS_LOAD_PROMISE__ = new Promise((resolve, reject) => {
    if (window.__NUGS_DATA__) return resolve(window.__NUGS_DATA__);
    const s = document.createElement("script");
    s.src = "everything.json";
    s.onload = () => {
      if (window.__NUGS_DATA__) resolve(window.__NUGS_DATA__);
      else reject(new Error("jsonp_nn17 was not invoked"));
    };
    s.onerror = () => reject(new Error("failed to load everything.json"));
    document.head.appendChild(s);
  });

  return window.__NUGS_LOAD_PROMISE__;
};

window.slugify = function (str) {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};
