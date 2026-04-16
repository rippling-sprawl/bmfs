(function () {
  const IMG_BASE = "https://assets-01.nugscdn.net/livedownloads";
  const NUGS_BASE = "https://www.nugs.net";
  const STORAGE_PREFIX = "nugs:setlist:";

  const bodyEl = document.getElementById("shows-body");
  const yearEl = document.getElementById("filter-year");
  const venueEl = document.getElementById("filter-venue");
  const stateEl = document.getElementById("filter-state");
  const countEl = document.getElementById("result-count");

  let shows = [];

  function populateFilter(selectEl, values) {
    const sorted = [...values].filter(Boolean).sort((a, b) =>
      String(a).localeCompare(String(b), undefined, { numeric: true })
    );
    for (const v of sorted) {
      const opt = document.createElement("option");
      opt.value = v;
      opt.textContent = v;
      selectEl.appendChild(opt);
    }
  }

  function buildImgUrl(show) {
    const path = show.img && show.img.url ? show.img.url : "";
    if (!path) return "";
    return IMG_BASE + (path.startsWith("/") ? path : "/" + path) + "?w=300";
  }

  function buildNugsUrl(show) {
    const p = show.pageURL || "";
    if (!p) return "";
    return NUGS_BASE + (p.startsWith("/") ? p : "/" + p);
  }

  function render() {
    const y = yearEl.value;
    const v = venueEl.value;
    const s = stateEl.value;

    const filtered = shows.filter(show =>
      (!y || show.performanceDateYear === y) &&
      (!v || show.venueName === v) &&
      (!s || show.venueState === s)
    );

    countEl.textContent = `${filtered.length} show${filtered.length === 1 ? "" : "s"}`;

    if (!filtered.length) {
      bodyEl.innerHTML = `<tr><td colspan="7" class="empty">No shows match these filters.</td></tr>`;
      return;
    }

    const frag = document.createDocumentFragment();
    for (const show of filtered) {
      const tr = document.createElement("tr");

      const slug = window.slugify(show.containerInfo || "");
      const setlistUrl = `setlist.html?slug=${encodeURIComponent(slug)}`;

      const imgUrl = buildImgUrl(show);
      const nugsUrl = buildNugsUrl(show);
      const hasSongs = Array.isArray(show.songs) && show.songs.length > 0;

      if (!nugsUrl) tr.classList.add("is-unavailable");

      tr.innerHTML = `
        <td>${imgUrl ? `<img src="${imgUrl}" alt="" loading="lazy">` : ""}</td>
        <td>${show.performanceDateAbbr || ""}</td>
        <td>${show.venueName || ""}</td>
        <td>${show.venueCity || ""}</td>
        <td>${show.venueState || ""}</td>
        <td>${hasSongs ? `<a href="${setlistUrl}" class="songs-link" data-slug="${slug}">View setlist</a>` : ""}</td>
        <td>${nugsUrl ? `<a href="${nugsUrl}" target="_blank" rel="noopener">Go to Nugs</a>` : ""}</td>
      `;

      const link = tr.querySelector(".songs-link");
      if (link) {
        link.addEventListener("click", () => {
          sessionStorage.setItem(STORAGE_PREFIX + slug, JSON.stringify(show));
        });
      }

      frag.appendChild(tr);
    }
    bodyEl.innerHTML = "";
    bodyEl.appendChild(frag);
  }

  window.loadNugsData()
    .then(payload => {
      const containers = (payload.Response && payload.Response.containers) || [];
      shows = containers.filter(c =>
        c.containerTypeStr === "Show" &&
        !(c.coverImage && c.coverImage.includes("_FAL"))
      );

      shows.sort((a, b) => {
        const da = a.performanceDateFormatted || "";
        const db = b.performanceDateFormatted || "";
        return db.localeCompare(da);
      });

      populateFilter(yearEl, new Set(shows.map(s => s.performanceDateYear)));
      populateFilter(venueEl, new Set(shows.map(s => s.venueName)));
      populateFilter(stateEl, new Set(shows.map(s => s.venueState)));

      [yearEl, venueEl, stateEl].forEach(el => el.addEventListener("change", render));
      render();
    })
    .catch(err => {
      bodyEl.innerHTML = `<tr><td colspan="7" class="empty">Failed to load data: ${err.message}</td></tr>`;
    });
})();
