/* Draait op de schoolportal van Magister: skin + directe sessie-overdracht. */
(function () {
  "use strict";
  if (!window.MagisterProExt) return;

  var ext = window.MagisterProExt;
  ext.send(ext.scanStores("magister-school"));

  var panelId = "magisterpro-skin-panel";
  if (document.getElementById(panelId)) return;

  var POSITION_KEY = "magisterpro:fab-position";
  var SIZE = 46;
  var MARGIN = 8;
  var CARD_GAP = 12;

  /* Alles wat wij tekenen staat in een Shadow DOM. Daardoor kan de CSS van
     Magister — of van een andere extensie zoals StudyTools — onze knop en
     ons paneel niet meer vervormen (grote zwarte balk/uitgerekte M). */
  var panel = document.createElement("aside");
  panel.id = panelId;
  panel.setAttribute("aria-label", "MagisterPro-snelkoppelingen");

  var important = function (element, property, value) {
    element.style.setProperty(property, value, "important");
  };
  important(panel, "position", "fixed");
  important(panel, "z-index", "2147483647");
  important(panel, "display", "block");
  important(panel, "width", "46px");
  important(panel, "height", "46px");
  important(panel, "margin", "0");
  important(panel, "padding", "0");
  important(panel, "background", "transparent");
  important(panel, "border", "0");
  important(panel, "box-shadow", "none");
  important(panel, "transform", "none");
  important(panel, "overflow", "visible");
  important(panel, "visibility", "visible");
  important(panel, "opacity", "1");
  important(panel, "pointer-events", "auto");
  important(panel, "contain", "none");

  var root = panel.attachShadow({ mode: "closed" });
  var style = document.createElement("style");
  style.textContent = [
    ":host { all: initial; display: block; color: #fff; font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }",
    ":host, :host * { box-sizing: border-box; letter-spacing: normal; text-transform: none; text-decoration: none !important; text-shadow: none !important; }",
    ":host button { appearance: none; -webkit-appearance: none; margin: 0; font: inherit; color: inherit; cursor: pointer; }",
    ":host button::before, :host button::after, :host div::before, :host div::after, :host p::before, :host p::after { content: none !important; display: none !important; }",
    ".mp-fab { width: 46px; height: 46px; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(129,140,248,.45); border-radius: 14px; background: linear-gradient(135deg,#4f46e5,#7c3aed); color: #fff; font-size: 17px; font-weight: 800; line-height: 1; box-shadow: 0 12px 32px rgba(79,70,229,.35); cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; transition: transform .18s cubic-bezier(.22,1,.36,1), box-shadow .18s ease; }",
    ".mp-fab:hover { transform: translateY(-2px); box-shadow: 0 16px 38px rgba(79,70,229,.5); }",
    ".mp-fab.mp-dragging { cursor: grabbing; transform: scale(1.08); box-shadow: 0 22px 46px rgba(79,70,229,.55); }",
    ".mp-card { position: absolute; right: 0; bottom: 58px; width: 248px; max-width: calc(100vw - 36px); padding: 14px; border: 1px solid rgba(255,255,255,.12); border-radius: 18px; background: rgba(12,12,20,.94); backdrop-filter: blur(18px); box-shadow: 0 24px 60px rgba(0,0,0,.45); display: none; }",
    ".mp-card.is-open { display: block; }",
    ".mp-head { display: flex; align-items: center; justify-content: space-between; }",
    ".mp-head strong { font-size: 13px; letter-spacing: -.01em; }",
    ".mp-close { border: 0; background: none; color: #fff; font-size: 20px; line-height: 1; opacity: .6; }",
    ".mp-status { margin: 10px 0; font-size: 11px; line-height: 1.5; color: #a5b4fc; }",
    ".mp-links, .mp-actions { display: grid; gap: 5px; }",
    ".mp-actions { margin-top: 10px; }",
    ".mp-links button, .mp-actions button { width: 100%; padding: 8px 10px; border: 1px solid rgba(255,255,255,.09); border-radius: 9px; background: rgba(255,255,255,.04); color: #e5e7eb; font-size: 11px; text-align: left; }",
    ".mp-links button:hover, .mp-actions button:hover { background: rgba(99,102,241,.2); }",
    ".mp-note { margin: 10px 0 0; font-size: 9px; line-height: 1.45; color: rgba(255,255,255,.45); }",
  ].join("\n");
  root.appendChild(style);

  var toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "mp-fab";
  toggle.setAttribute("aria-label", "MagisterPro-paneel openen (sleep de M om te verplaatsen)");
  toggle.title = "Klik om te openen · sleep om te verplaatsen";
  toggle.setAttribute("aria-expanded", "false");
  toggle.textContent = "M";

  var card = document.createElement("div");
  card.className = "mp-card";
  card.setAttribute("aria-hidden", "true");

  var head = document.createElement("div");
  head.className = "mp-head";
  var title = document.createElement("strong");
  title.textContent = "MagisterPro";
  var close = document.createElement("button");
  close.type = "button";
  close.className = "mp-close";
  close.setAttribute("aria-label", "Sluiten");
  close.textContent = "×";
  head.appendChild(title);
  head.appendChild(close);

  var status = document.createElement("p");
  status.className = "mp-status";
  status.textContent = "Sessie controleren…";

  var links = document.createElement("div");
  links.className = "mp-links";
  [
    ["Terug naar MagisterPro", "/dashboard"],
    ["Startscherm", "/"],
    ["Cijferstudio", "/grades"],
    ["Rooster", "/schedule"],
    ["Planner", "/planner"],
    ["Instellingen", "/settings"],
  ].forEach(function (entry) {
    var link = document.createElement("button");
    link.type = "button";
    link.textContent = entry[0];
    link.addEventListener("click", function () {
      chrome.runtime.sendMessage({ type: "MAGISTERPRO_OPEN_APP", path: entry[1] }, function () {
        void chrome.runtime.lastError;
      });
    });
    links.appendChild(link);
  });

  var actions = document.createElement("div");
  actions.className = "mp-actions";

  var skinButton = document.createElement("button");
  skinButton.type = "button";
  skinButton.textContent = "Skin aan/uit";
  skinButton.addEventListener("click", function () {
    var on = document.body.classList.toggle("magisterpro-skin");
    skinButton.setAttribute("aria-pressed", on ? "true" : "false");
  });

  var copyButton = document.createElement("button");
  copyButton.type = "button";
  copyButton.textContent = "Sessie opnieuw koppelen";
  copyButton.addEventListener("click", function () {
    var sessions = ext.scanStores("magister-school");
    ext.send(sessions);
    status.textContent = sessions.length ? "Sessie verstuurd." : "Geen sessie gevonden. Log eerst in op Magister.";
  });

  var resetButton = document.createElement("button");
  resetButton.type = "button";
  resetButton.textContent = "Knop terugzetten";
  resetButton.addEventListener("click", function () {
    try { chrome.storage.local.remove(POSITION_KEY); } catch (error) { /* opslag niet beschikbaar */ }
    applyPosition(null);
    setOpen(false);
    status.textContent = "Knop staat weer rechtsonder.";
  });

  actions.appendChild(skinButton);
  actions.appendChild(copyButton);
  actions.appendChild(resetButton);

  var note = document.createElement("p");
  note.className = "mp-note";
  note.textContent = "Sleep de M om de knop te verplaatsen. Je wachtwoord blijft op de Magister-pagina; MagisterPro ontvangt alleen tijdelijke tokens.";

  card.appendChild(head);
  card.appendChild(status);
  card.appendChild(links);
  card.appendChild(actions);
  card.appendChild(note);
  root.appendChild(toggle);
  root.appendChild(card);
  document.body.appendChild(panel);

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /* Het paneel blijft aan de knop hangen, maar draait mee naar de kant waar
     genoeg ruimte is — ook als de knop naar een hoek wordt gesleept. */
  function placeCard() {
    var box = panel.getBoundingClientRect();
    var cardWidth = Math.min(248, window.innerWidth - 2 * MARGIN);
    var cardHeight = card.classList.contains("is-open") ? card.offsetHeight : 360;
    if (box.left >= cardWidth + MARGIN) {
      important(card, "left", "0");
      important(card, "right", "auto");
    } else {
      important(card, "left", "auto");
      important(card, "right", "0");
    }
    if (box.top >= cardHeight + CARD_GAP + MARGIN) {
      important(card, "bottom", CARD_GAP + "px");
      important(card, "top", "auto");
    } else {
      important(card, "bottom", "auto");
      important(card, "top", CARD_GAP + "px");
    }
  }

  var customPosition = false;

  function applyPosition(position) {
    var valid = position && typeof position.x === "number" && typeof position.y === "number";
    customPosition = !!valid;
    if (valid) {
      var maxX = Math.max(MARGIN, window.innerWidth - SIZE - MARGIN);
      var maxY = Math.max(MARGIN, window.innerHeight - SIZE - MARGIN);
      important(panel, "left", Math.round(clamp(position.x, MARGIN, maxX)) + "px");
      important(panel, "top", Math.round(clamp(position.y, MARGIN, maxY)) + "px");
      important(panel, "right", "auto");
      important(panel, "bottom", "auto");
    } else {
      important(panel, "left", "auto");
      important(panel, "top", "auto");
      important(panel, "right", "18px");
      important(panel, "bottom", "18px");
    }
    placeCard();
  }

  function savePosition() {
    var box = panel.getBoundingClientRect();
    var data = {};
    data[POSITION_KEY] = { x: Math.round(box.left), y: Math.round(box.top) };
    try { chrome.storage.local.set(data); } catch (error) { /* opslag niet beschikbaar */ }
  }

  function setOpen(open) {
    card.classList.toggle("is-open", open);
    card.setAttribute("aria-hidden", open ? "false" : "true");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) placeCard();
  }

  /* Slepen met muis, pen of vinger. De klik na een sleep wordt onderdrukt,
     zodat het paneel niet per ongeluk opent. */
  var drag = null;
  var suppressClickUntil = 0;

  toggle.addEventListener("pointerdown", function (event) {
    if (event.button !== 0) return;
    suppressClickUntil = 0;
    var box = panel.getBoundingClientRect();
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: box.left,
      originY: box.top,
      moved: false,
    };
    try { toggle.setPointerCapture(event.pointerId); } catch (error) { /* oudere browser */ }
  });

  toggle.addEventListener("pointermove", function (event) {
    if (!drag || event.pointerId !== drag.id) return;
    var dx = event.clientX - drag.startX;
    var dy = event.clientY - drag.startY;
    if (!drag.moved && Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
    if (!drag.moved) {
      drag.moved = true;
      toggle.classList.add("mp-dragging");
      setOpen(false);
    }
    applyPosition({ x: drag.originX + dx, y: drag.originY + dy });
    event.preventDefault();
  });

  function endDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    var moved = drag.moved;
    drag = null;
    toggle.classList.remove("mp-dragging");
    try { toggle.releasePointerCapture(event.pointerId); } catch (error) { /* oudere browser */ }
    if (moved) {
      suppressClickUntil = Date.now() + 300;
      savePosition();
    }
  }
  toggle.addEventListener("pointerup", endDrag);
  toggle.addEventListener("pointercancel", endDrag);

  toggle.addEventListener("click", function (event) {
    if (Date.now() < suppressClickUntil) {
      event.preventDefault();
      return;
    }
    setOpen(!card.classList.contains("is-open"));
  });
  close.addEventListener("click", function () { setOpen(false); });

  window.addEventListener("resize", function () {
    var box = panel.getBoundingClientRect();
    applyPosition(customPosition ? { x: box.left, y: box.top } : null);
  });

  try {
    chrome.storage.local.get(POSITION_KEY, function (result) {
      applyPosition(result && result[POSITION_KEY] ? result[POSITION_KEY] : null);
    });
  } catch (error) {
    applyPosition(null);
  }

  // Toon of er een bruikbare sessie in deze tab staat.
  var sessions = ext.scanStores("magister-school");
  if (sessions.length) {
    var session = sessions[sessions.length - 1];
    status.textContent = "Gekoppeld via " + (session.school || "Magister") + ".";
  } else {
    status.textContent = "Log in op Magister; de sessie wordt dan automatisch overgenomen.";
  }
})();
