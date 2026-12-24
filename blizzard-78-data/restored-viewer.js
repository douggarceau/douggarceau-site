(async function () {
  const root = document.querySelector("#upscale-finished");
  const menu = document.querySelector("#archive-items");
  const item = document.querySelector("#archive-item");
  const position = document.querySelector("#archive-position");
  const previous = document.querySelector("#archive-prev");
  const next = document.querySelector("#archive-next");
  const filters = Array.from(root.querySelectorAll("[data-kind]"));
  const comparison = {k:"film", t:"GBH film restoration, before and after", e:"Silent comparison with the reference transfer on the left and the restored copy on the right.", f:["film/gbh-upscale-comparison.mp4"], u:"https://bostonlocaltv.org/catalog/V_KA8YAS2XGD2G57B"};
  const upgraded = JSON.parse(document.querySelector("#archive-upgraded").textContent);
  const labels = {photo:"Photo", document:"Document", film:"Video"};
  let all = [comparison, ...upgraded];
  let visible = [];
  let index = 0;
  let kind = "all";

  function element(tag, value) {
    const node = document.createElement(tag);
    if (value) node.textContent = value;
    return node;
  }
  function control(value, action) {
    const button = element("button", value);
    button.type = "button";
    button.addEventListener("click", action);
    return button;
  }
  function show() {
    menu.selectedIndex = index;
    previous.disabled = index === 0;
    next.disabled = index >= visible.length - 1;
    const current = visible[index];
    position.textContent = current ? `${index + 1} of ${visible.length}` : "No items";
    item.replaceChildren();
    if (!current) return;

    item.append(element("h3", current.t));
    if (current.e) item.append(element("p", current.e));
    const panel = element("div");
    panel.className = "archive-media";
    if (current.k === "film") {
      const player = element("video");
      player.controls = true;
      player.playsInline = true;
      player.preload = "metadata";
      player.setAttribute("aria-label", current.t);
      if (current.th) player.poster = current.th;
      player.src = current.f[0];
      player.addEventListener("error", () => position.textContent = `Video unavailable · ${index + 1} of ${visible.length}`);
      panel.append(player);
      item.append(panel);
    } else {
      const tools = element("div");
      tools.className = "archive-controls";
      const image = element("img");
      image.decoding = "async";
      let page = 0;
      const pages = element("span");
      pages.setAttribute("role", "status");
      const back = control("← Previous page", () => showPage(page - 1));
      const forward = control("Next page →", () => showPage(page + 1));
      function showPage(number) {
        page = number;
        panel.scrollLeft = 0;
        image.src = current.f[page];
        image.alt = `${current.t}${current.f.length > 1 ? `, page ${page + 1}` : ""}`;
        pages.textContent = `Page ${page + 1} of ${current.f.length}`;
        back.disabled = page === 0;
        forward.disabled = page === current.f.length - 1;
      }
      const enlarge = control("Enlarge", () => {
        const zoom = panel.classList.toggle("archive-zoom");
        enlarge.textContent = zoom ? "Fit to screen" : "Enlarge";
        enlarge.setAttribute("aria-pressed", String(zoom));
      });
      enlarge.setAttribute("aria-pressed", "false");
      if (current.f.length > 1) tools.append(back, pages, forward);
      tools.append(enlarge);
      panel.append(image);
      item.append(tools, panel);
      showPage(0);
      if (current.w) {
        const transcription = element("details");
        const words = element("div", current.w);
        words.className = "archive-words";
        transcription.append(element("summary", "Read the text"), words);
        item.append(transcription);
      }
    }
    if (current.u) {
      const source = element("a", "Source record");
      source.href = current.u;
      const credit = element("p");
      credit.append(source);
      item.append(credit);
    }
  }
  function browse(selection) {
    kind = selection;
    visible = all.filter(entry => kind === "all" || entry.k === kind);
    filters.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.kind === kind)));
    menu.replaceChildren(...visible.map(entry => element("option", `${labels[entry.k]} · ${entry.t}`)));
    menu.disabled = visible.length === 0;
    index = 0;
    show();
  }
  function move(amount) {
    const target = index + amount;
    if (target >= 0 && target < visible.length) {
      index = target;
      show();
      if (amount > 0 && next.disabled) previous.focus();
      if (amount < 0 && previous.disabled) next.focus();
    }
  }
  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  menu.addEventListener("change", () => { index = menu.selectedIndex; show(); });
  filters.forEach(button => button.addEventListener("click", () => browse(button.dataset.kind)));
  root.addEventListener("keydown", event => {
    if (event.target.closest("select, video") || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      if (event.target.closest(".archive-media.archive-zoom")) return;
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  document.addEventListener("click", event => {
    const link = event.target.closest("[data-archive-title]");
    if (!link || !all.some(entry => entry.t === link.dataset.archiveTitle)) return;
    browse("document");
    index = visible.findIndex(entry => entry.t === link.dataset.archiveTitle);
    show();
    requestAnimationFrame(() => menu.focus({preventScroll:true}));
  });
  try {
    const response = await fetch("view.json");
    if (!response.ok) throw new Error("Archive unavailable");
    const listing = await response.json();
    const reading = JSON.parse(document.querySelector("#archive-reading").textContent);
    const ready = listing.items.filter(entry => labels[entry.k] && entry.f?.length).map(entry => reading[entry.i] ? {...entry, f:reading[entry.i]} : entry);
    const extra = JSON.parse(document.querySelector("#archive-extra").textContent);
    const entries = [...ready.filter(entry => entry.k !== "film"), ...extra, ...all, ...ready.filter(entry => entry.k === "film")];
    all = ["photo", "document", "film"].flatMap(type => entries.filter(entry => entry.k === type));
    filters.forEach(button => {
      const count = button.dataset.kind === "all" ? all.length : all.filter(entry => entry.k === button.dataset.kind).length;
      button.textContent += ` (${count})`;
    });
    browse(kind);
  } catch {
    browse(kind);
    const notice = element("p", "Some archive items could not load. Try reloading the page.");
    notice.setAttribute("role","status");
    root.append(notice);
  }
})();
