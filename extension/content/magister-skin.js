/* Draait op de schoolportal van Magister: skin + directe sessie-overdracht. */
(function () {
  "use strict";
  if (!window.MagisterProExt) return;

  var ext = window.MagisterProExt;
  ext.send(ext.scanStores("magister-school"));

  var panelId = "magisterpro-skin-panel";
  if (document.getElementById(panelId)) return;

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
  important(panel, "right", "18px");
  important(panel, "bottom", "18px");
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
    ".mp-fab { width: 46px; height: 46px; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(129,140,248,.45); border-radius: 14px; background: linear-gradient(135deg,#4f46e5,#7c3aed); color: #fff; font-size: 17px; font-weight: 800; line-height: 1; box-shadow: 0 12px 32px rgba(79,70,229,.35); }",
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
  toggle.setAttribute("aria-label", "MagisterPro-paneel openen");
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
    ["Command Center", "/"],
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

  actions.appendChild(skinButton);
  actions.appendChild(copyButton);

  var note = document.createElement("p");
  note.className = "mp-note";
  note.textContent = "Je wachtwoord blijft op de Magister-pagina. MagisterPro ontvangt alleen tijdelijke tokens.";

  card.appendChild(head);
  card.appendChild(status);
  card.appendChild(links);
  card.appendChild(actions);
  card.appendChild(note);
  root.appendChild(toggle);
  root.appendChild(card);
  document.body.appendChild(panel);

  function setOpen(open) {
    card.classList.toggle("is-open", open);
    card.setAttribute("aria-hidden", open ? "false" : "true");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  }
  toggle.addEventListener("click", function () { setOpen(!card.classList.contains("is-open")); });
  close.addEventListener("click", function () { setOpen(false); });

  // Toon of er een bruikbare sessie in deze tab staat.
  var sessions = ext.scanStores("magister-school");
  if (sessions.length) {
    var session = sessions[sessions.length - 1];
    status.textContent = "Gekoppeld via " + (session.school || "Magister") + ".";
  } else {
    status.textContent = "Log in op Magister; de sessie wordt dan automatisch overgenomen.";
  }
})();
