/*
 * Embeddable chat widget.
 * Usage: <script src="https://YOUR-APP/widget.js" data-bot="BOT_PUBLIC_KEY" async></script>
 */
(function () {
  var script = document.currentScript;
  if (!script) return;
  var key = script.getAttribute("data-bot");
  if (!key) return console.error("[chat-widget] missing data-bot attribute");
  window.__chatWidgetLoaded = window.__chatWidgetLoaded || {};
  if (window.__chatWidgetLoaded[key]) return; // already on this page: never show two bubbles
  window.__chatWidgetLoaded[key] = true;
  var api = new URL(script.src).origin + "/api/widget/chat";
  var color = script.getAttribute("data-color") || "#2b50ff";
  var title = script.getAttribute("data-title") || "Chat with us";
  var storeKey = "chatwidget:" + key;

  var conversationId = null;
  try {
    conversationId = localStorage.getItem(storeKey);
  } catch (e) {}

  var host = document.createElement("div");
  host.style.cssText = "position:fixed;right:20px;bottom:20px;z-index:2147483647;";
  var root = host.attachShadow({ mode: "open" });

  root.innerHTML =
    "<style>" +
    "*{box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}" +
    ".btn{width:56px;height:56px;border-radius:50%;border:0;background:" + color + ";color:#fff;font-size:26px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25)}" +
    ".panel{display:none;position:absolute;right:0;bottom:70px;width:340px;max-width:calc(100vw - 40px);height:480px;max-height:calc(100vh - 110px);background:#fff;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.25);flex-direction:column;overflow:hidden}" +
    ".panel.open{display:flex}" +
    ".head{background:" + color + ";color:#fff;padding:14px 16px;font-weight:600;font-size:15px}" +
    ".msgs{flex:1;overflow-y:auto;padding:12px;background:#f9fafb;display:flex;flex-direction:column;gap:8px}" +
    ".m{max-width:82%;padding:8px 12px;border-radius:12px;font-size:14px;line-height:1.4;white-space:pre-wrap;word-wrap:break-word}" +
    ".m.bot{background:#fff;color:#111;border:1px solid #e5e7eb;align-self:flex-start}" +
    ".m.me{background:" + color + ";color:#fff;align-self:flex-end}" +
    ".m.agent{background:#e2eee8;color:#111;border:1px solid #c9e0d5;align-self:flex-start}" +
    ".form{display:flex;gap:6px;padding:10px;border-top:1px solid #e5e7eb;background:#fff}" +
    "input{flex:1;border:1px solid #d1d5db;border-radius:8px;padding:9px 10px;font-size:14px;outline:none;color:#111;background:#fff}" +
    ".send{border:0;background:" + color + ";color:#fff;border-radius:8px;padding:0 14px;font-size:14px;cursor:pointer}" +
    ".send:disabled{opacity:.5;cursor:default}" +
    ".foot{font-size:11px;color:#9ca3af;text-align:center;padding:0 0 6px;background:#fff}" +
    ".lead{align-self:stretch;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:10px}" +
    ".lead p{margin:0;font-size:14px;line-height:1.4;color:#111}" +
    ".lead h4{margin:0;font-size:14px;color:#111}" +
    ".lead .row{display:flex;gap:8px;flex-wrap:wrap}" +
    ".lead .pri{border:0;background:" + color + ";color:#fff;border-radius:8px;padding:9px 14px;font-size:14px;cursor:pointer}" +
    ".lead .pri:disabled{opacity:.55;cursor:default}" +
    ".lead .sec{border:1px solid #d1d5db;background:#fff;color:#111;border-radius:8px;padding:9px 14px;font-size:14px;cursor:pointer}" +
    ".lead label{display:block;font-size:12px;font-weight:600;color:#374151;margin-bottom:3px}" +
    ".lead input,.lead textarea{flex:none;width:100%;border:1px solid #d1d5db;border-radius:8px;padding:9px 10px;font-size:14px;color:#111;background:#fff;outline:none;font-family:inherit}" +
    ".lead input:focus,.lead textarea:focus{border-color:" + color + "}" +
    ".lead input.bad,.lead textarea.bad{border-color:#b42318}" +
    ".lead textarea{resize:none;height:64px}" +
    ".lead .err{color:#b42318;font-size:12px;margin-top:3px}" +
    ".lead .note{font-size:11px;color:#6b7280;line-height:1.35}" +
    "</style>" +
    '<div class="panel" id="panel">' +
    '<div class="head"></div>' +
    '<div class="msgs" id="msgs"></div>' +
    '<form class="form" id="form"><input id="input" placeholder="Type a message..." maxlength="1000" autocomplete="off" />' +
    '<button class="send" id="send" type="submit">Send</button></form>' +
    '<div class="foot">AI assistant. Answers may be imperfect.</div>' +
    "</div>" +
    '<button class="btn" id="toggle" aria-label="Open chat">💬</button>';

  root.querySelector(".head").textContent = title;
  var panel = root.getElementById("panel");
  var msgs = root.getElementById("msgs");
  var form = root.getElementById("form");
  var input = root.getElementById("input");
  var send = root.getElementById("send");
  var toggle = root.getElementById("toggle");

  function add(text, who) {
    var d = document.createElement("div");
    d.className = "m " + who;
    d.textContent = text; // textContent: never render HTML from the bot or user
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }

  var greeting = "Hi! How can I help you today?";
  add(greeting, "bot");

  // --- lead capture: offer, short form, thank-you. It never blocks the chat. ---
  var leadUrl = api.replace(/\/chat$/, "/lead");
  var leadCard = null;
  var LABELS = { name: "Name", phone: "Phone", requirement: "What do you need help with?", email: "Email (optional)" };

  function postLead(extra) {
    var payload = { key: key, conversationId: conversationId };
    for (var k in extra) payload[k] = extra[k];
    return fetch(leadUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }).then(function (r) {
      return r.json().then(
        function (data) {
          return { ok: r.ok, data: data || {} };
        },
        function () {
          return { ok: false, data: {} };
        }
      );
    });
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function removeLeadCard() {
    if (leadCard && leadCard.parentNode) leadCard.parentNode.removeChild(leadCard);
    leadCard = null;
  }
  function showLeadOffer(offer) {
    if (!offer || leadCard || !conversationId) return;
    var card = el("div", "lead");
    var text = el("p", "", offer.message);
    var row = el("div", "row");
    var yes = el("button", "pri", "Yes, contact me");
    var no = el("button", "sec", "Continue chatting");
    yes.type = "button";
    no.type = "button";
    yes.addEventListener("click", function () {
      showLeadForm(card, offer);
    });
    no.addEventListener("click", function () {
      no.disabled = true;
      postLead({ action: "decline" }).then(removeLeadCard, removeLeadCard);
    });
    row.appendChild(yes);
    row.appendChild(no);
    card.appendChild(text);
    card.appendChild(row);
    leadCard = card;
    msgs.appendChild(card);
    msgs.scrollTop = msgs.scrollHeight;
  }
  function showLeadForm(card, offer) {
    card.innerHTML = "";
    card.appendChild(el("h4", "", "Get in touch"));
    var inputs = {};
    var errs = {};
    offer.fields.forEach(function (f) {
      var wrap = el("div");
      var label = el("label", "", LABELS[f.key] || f.key);
      var box = f.key === "requirement" ? el("textarea") : el("input");
      if (f.key === "name") {
        box.type = "text";
        box.autocomplete = "name";
        box.maxLength = 80;
      } else if (f.key === "phone") {
        box.type = "tel";
        box.autocomplete = "tel";
        box.setAttribute("inputmode", "tel");
        box.maxLength = 20;
        box.placeholder = "98765 43210";
      } else if (f.key === "email") {
        box.type = "email";
        box.autocomplete = "email";
        box.maxLength = 120;
      } else {
        box.maxLength = 1000;
      }
      var err = el("div", "err");
      err.hidden = true;
      inputs[f.key] = box;
      errs[f.key] = err;
      wrap.appendChild(label);
      wrap.appendChild(box);
      wrap.appendChild(err);
      card.appendChild(wrap);
    });
    var general = el("div", "err");
    general.hidden = true;
    var row = el("div", "row");
    var submit = el("button", "pri", "Submit");
    var cancel = el("button", "sec", "Cancel");
    submit.type = "button";
    cancel.type = "button";
    row.appendChild(submit);
    row.appendChild(cancel);
    card.appendChild(general);
    card.appendChild(row);
    card.appendChild(el("div", "note", "The business may contact you about this request."));
    var first = card.querySelector("input,textarea");
    if (first) first.focus();

    function showErrors(map) {
      var firstBad = null;
      Object.keys(errs).forEach(function (k) {
        var msg = map && map[k];
        errs[k].hidden = !msg;
        errs[k].textContent = msg || "";
        inputs[k].className = msg ? "bad" : "";
        if (msg && !firstBad) firstBad = inputs[k];
      });
      // bring the first problem into view (the panel is small, so the form can be taller than it)
      if (firstBad && firstBad.scrollIntoView) firstBad.scrollIntoView({ block: "center" });
    }
    cancel.addEventListener("click", function () {
      cancel.disabled = true;
      postLead({ action: "decline" }).then(removeLeadCard, removeLeadCard);
    });
    submit.addEventListener("click", function () {
      if (submit.disabled) return;
      var values = { action: "submit" };
      Object.keys(inputs).forEach(function (k) {
        values[k] = inputs[k].value;
      });
      showErrors(null);
      general.hidden = true;
      submit.disabled = true; // no double clicks; the server also ignores a repeated submit
      submit.textContent = "Sending...";
      postLead(values)
        .then(function (res) {
          if (res.ok) {
            removeLeadCard();
            add("Thanks! Our team will get in touch with you soon.\n\nYou can continue chatting here.", "bot");
            return;
          }
          // Not saved: say so, keep what they typed, let them try again
          if (res.data.errors) showErrors(res.data.errors);
          general.textContent = res.data.error || "We couldn't save your details. Please try again.";
          general.hidden = false;
          submit.disabled = false;
          submit.textContent = "Submit";
          if (!res.data.errors) msgs.scrollTop = msgs.scrollHeight;
        })
        .catch(function () {
          general.textContent = "We couldn't save your details. Please check your connection and try again.";
          general.hidden = false;
          submit.disabled = false;
          submit.textContent = "Submit";
        });
    });
    msgs.scrollTop = msgs.scrollHeight;
  }

  // --- sync with the server: restore history + show replies from a human agent ---
  var seen = {};
  var pollUrl = api.replace(/\/chat$/, "/poll");
  function sync(initial) {
    if (!conversationId) return;
    fetch(pollUrl + "?key=" + encodeURIComponent(key) + "&conversationId=" + encodeURIComponent(conversationId))
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (d) {
        if (!d || !d.messages) return;
        if (initial) {
          msgs.innerHTML = "";
          add(greeting, "bot");
          d.messages.forEach(function (m) {
            seen[m.id] = 1;
            add(m.content, m.role === "customer" ? "me" : m.role === "agent" ? "agent" : "bot");
          });
          if (d.leadOffer) showLeadOffer(d.leadOffer);
          return;
        }
        d.messages.forEach(function (m) {
          if (seen[m.id]) return;
          seen[m.id] = 1;
          if (m.role === "agent") add(m.content, "agent");
        });
        if (d.leadOffer) showLeadOffer(d.leadOffer);
      })
      .catch(function () {});
  }
  if (conversationId) sync(true);
  setInterval(function () {
    if (!document.hidden) sync(false);
  }, 5000);

  toggle.addEventListener("click", function () {
    panel.classList.toggle("open");
    if (panel.classList.contains("open")) input.focus();
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text || send.disabled) return;
    input.value = "";
    add(text, "me");
    var typing = add("...", "bot");
    send.disabled = true;

    fetch(api, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: key, message: text, conversationId: conversationId }),
    })
      .then(function (r) {
        return r.json().then(function (data) {
          return { ok: r.ok, data: data };
        });
      })
      .then(function (res) {
        if (!res.ok) throw new Error(res.data.error || "Error");
        typing.textContent = res.data.reply;
        if (res.data.conversationId) {
          conversationId = res.data.conversationId;
          try {
            localStorage.setItem(storeKey, conversationId);
          } catch (e) {}
        }
        if (res.data.leadOffer) showLeadOffer(res.data.leadOffer);
      })
      .catch(function (err) {
        typing.textContent = err.message || "Something went wrong. Please try again.";
      })
      .finally(function () {
        send.disabled = false;
        msgs.scrollTop = msgs.scrollHeight;
      });
  });

  function mount() {
    document.body.appendChild(host);
  }
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
})();
