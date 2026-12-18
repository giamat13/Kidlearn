// Google Analytics for every Kidlearn page: page views plus a "kl_click" event for each click on a link/button.
// Uses the measurement ID of the Firebase project (same as shared/kidlearn-firebase-config.js). No Firebase SDK needed.
(function () {
  const ID = "G-W6KEJ8VJTZ";
  if (location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  gtag("js", new Date());
  gtag("config", ID);
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
  document.head.appendChild(s);

  // What people like to do: which game/section each page belongs to, and how long they really stay in it.
  const section = decodeURIComponent(location.pathname.split("/").filter(Boolean)[0] || "home").replace(/\.html$/, "");
  gtag("event", "kl_section_view", { section: section, page_path: location.pathname });
  let shownAt = Date.now(), active = 0;
  function flush() {
    if (document.visibilityState === "visible") { shownAt = Date.now(); return; }
    active += Date.now() - shownAt;
    const sec = Math.round(active / 1000);
    if (sec >= 3) { gtag("event", "kl_time_spent", { section: section, seconds: sec }); }
    active = 0; shownAt = Date.now();
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flush(); else shownAt = Date.now();
  });

  document.addEventListener("click", function (e) {
    const el = e.target.closest && e.target.closest("a,button,[role=button],[onclick],.card,.game-card");
    if (!el) return;
    const text = (el.getAttribute("aria-label") || el.title || el.textContent || el.alt || el.id || "").replace(/\s+/g, " ").trim();
    gtag("event", "kl_click", {
      link_text: text.slice(0, 80),
      link_url: (el.href || "").slice(0, 150),
      element: el.tagName.toLowerCase() + (el.id ? "#" + el.id : ""),
      section: section,
      page_path: location.pathname,
    });
  }, true);
})();
