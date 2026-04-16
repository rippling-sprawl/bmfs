(function () {
  const STORAGE_PREFIX = "nugs:setlist:";

  const params = new URLSearchParams(window.location.search);
  const slug = params.get("slug") || "";

  const stored = slug ? sessionStorage.getItem(STORAGE_PREFIX + slug) : null;
  if (!stored) {
    window.location.replace("index.html");
    return;
  }

  let show;
  try {
    show = JSON.parse(stored);
  } catch (e) {
    window.location.replace("index.html");
    return;
  }

  const titleEl = document.getElementById("show-title");
  const metaEl = document.getElementById("show-meta");
  const setsEl = document.getElementById("sets");

  titleEl.textContent = show.venueName || "Setlist";
  const metaParts = [
    show.performanceDateAbbr,
    [show.venueCity, show.venueState].filter(Boolean).join(", "),
  ].filter(Boolean);
  metaEl.textContent = metaParts.join(" · ");
  document.title = `${show.performanceDateAbbr || "Setlist"} — ${show.venueName || ""}`;

  const songs = Array.isArray(show.songs) ? show.songs : [];
  if (!songs.length) {
    setsEl.innerHTML = `<p class="empty">No songs listed for this show.</p>`;
    return;
  }

  const bySet = new Map();
  for (const song of songs) {
    const key = song.setNum ?? 0;
    if (!bySet.has(key)) bySet.set(key, []);
    bySet.get(key).push(song);
  }

  const sortedKeys = [...bySet.keys()].sort((a, b) => a - b);

  const frag = document.createDocumentFragment();
  for (const setNum of sortedKeys) {
    const header = document.createElement("div");
    header.className = "set-header";
    header.textContent = setNum === 0 ? "Set" : `Set ${setNum}`;
    frag.appendChild(header);

    const wrap = document.createElement("div");
    wrap.className = "table-wrap";
    wrap.style.borderRadius = "0 0 6px 6px";
    wrap.style.borderTop = "none";

    const table = document.createElement("table");
    table.innerHTML = `
      <thead>
        <tr><th style="width:60px">#</th><th>Song</th></tr>
      </thead>
      <tbody></tbody>
    `;
    const tbody = table.querySelector("tbody");

    const tracks = bySet.get(setNum).slice().sort((a, b) => (a.trackNum || 0) - (b.trackNum || 0));
    for (const s of tracks) {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${s.trackNum ?? ""}</td><td>${s.songTitle ?? ""}</td>`;
      tbody.appendChild(tr);
    }

    wrap.appendChild(table);
    frag.appendChild(wrap);
  }
  setsEl.appendChild(frag);
})();
