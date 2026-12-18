/* ============================================================
   Page — site attendant chat widget
   yorkdevelops.com
   Vanilla JS. No cookies, no localStorage, no analytics.
   Conversation lives in memory only and is lost on close.
   ============================================================ */

(function () {
  'use strict';

  var ENDPOINT = 'https://page-chat.coyofroyo.workers.dev';
  var MAX_VISITOR_MESSAGES = 10;
  var MAX_SEND_MESSAGES = 20;

  var GREETING = "Good day \u2014 I'm Page, the site attendant. Ask me about Cody's work, projects, or skills.";

  var CHIPS = [
    "What's Cody's experience with GCP?",
    'Tell me about the Prompt Kitchen',
    'What has Cody built with AI?',
    'How do I get in touch?'
  ];

  var ERROR_TEXT = 'Page is briefly away \u2014 the Projects and About pages have the full picture.';

  var INFO_LINES = [
    'Page answers only from text already published on this site.',
    'A small Cloudflare Worker sends your question to an AI model. Your words are not stored anywhere.',
    'Cody picked the model and approved every word Page is allowed to say.'
  ];

  var CLOSING_TEXT = 'That was my tenth answer \u2014 I have a small memory, so let\u2019s continue over on the contact page.';

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function svgIcon() {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '22');
    svg.setAttribute('height', '22');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    var p1 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p1.setAttribute('d', 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z');
    svg.appendChild(p1);
    return svg;
  }

  function init() {
    try {
      build();
    } catch (err) {
      if (window.console && console.error) console.error('Page widget failed to start:', err);
    }
  }

  function build() {
    var history = [];
    var visitorCount = 0;
    var awaiting = false;
    var lastFocused = null;

    var bubble = el('button', 'pw-bubble');
    bubble.type = 'button';
    bubble.setAttribute('aria-label', 'Chat with Page, the site attendant');
    bubble.setAttribute('aria-expanded', 'false');
    bubble.setAttribute('aria-controls', 'pw-panel');
    bubble.appendChild(svgIcon());

    var panel = el('div', 'pw-panel');
    panel.id = 'pw-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Chat with Page');
    panel.hidden = true;

    var header = el('div', 'pw-header');
    var title = el('p', 'pw-title', 'Page');
    var subtitle = el('p', 'pw-subtitle', 'site attendant');
    var titleWrap = el('div', 'pw-titlewrap');
    titleWrap.appendChild(title);
    titleWrap.appendChild(subtitle);
    var infoBtn = el('button', 'pw-iconbtn', 'i');
    infoBtn.type = 'button';
    infoBtn.setAttribute('aria-label', 'How Page works');
    var closeBtn = el('button', 'pw-iconbtn', '\u00d7');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close chat');
    header.appendChild(titleWrap);
    header.appendChild(infoBtn);
    header.appendChild(closeBtn);

    var chatView = el('div', 'pw-chatview');
    var messages = el('div', 'pw-messages');
    messages.setAttribute('role', 'log');
    messages.setAttribute('aria-live', 'polite');
    messages.setAttribute('aria-label', 'Conversation with Page');
    var chips = el('div', 'pw-chips');
    var form = el('form', 'pw-form');
    form.setAttribute('aria-label', 'Send a message to Page');
    var input = el('input', 'pw-input');
    input.type = 'text';
    input.setAttribute('aria-label', 'Your message');
    input.setAttribute('placeholder', 'Ask about Cody\u2019s work\u2026');
    input.setAttribute('maxlength', '1000');
    input.setAttribute('autocomplete', 'off');
    var send = el('button', 'pw-send', 'Send');
    send.type = 'submit';
    form.appendChild(input);
    form.appendChild(send);
    chatView.appendChild(messages);
    chatView.appendChild(chips);
    chatView.appendChild(form);

    var infoView = el('div', 'pw-infoview');
    infoView.hidden = true;
    var infoTitle = el('p', 'pw-infotitle', 'How Page works');
    infoView.appendChild(infoTitle);
    INFO_LINES.forEach(function (line) {
      infoView.appendChild(el('p', 'pw-infotext', line));
    });
    var infoLink = el('a', 'pw-infolink', 'How Page was built \u2192');
    infoLink.href = '/page/';
    infoView.appendChild(infoLink);
    var infoBack = el('button', 'pw-back', '\u2190 Back to chat');
    infoBack.type = 'button';
    infoView.appendChild(infoBack);

    panel.appendChild(header);
    panel.appendChild(chatView);
    panel.appendChild(infoView);

    document.body.appendChild(bubble);
    document.body.appendChild(panel);

    function addMessage(role, text) {
      var row = el('div', 'pw-msg pw-msg--' + role, text);
      messages.appendChild(row);
      messages.scrollTop = messages.scrollHeight;
      return row;
    }

    function addClosing() {
      var row = el('div', 'pw-msg pw-msg--page');
      row.appendChild(document.createTextNode(CLOSING_TEXT + ' '));
      var link = el('a', null, 'Contact Cody');
      link.href = '/contact/';
      row.appendChild(link);
      messages.appendChild(row);
      messages.scrollTop = messages.scrollHeight;
    }

    function setChips() {
      chips.innerHTML = '';
      CHIPS.forEach(function (label) {
        var chip = el('button', 'pw-chip', label);
        chip.type = 'button';
        chip.addEventListener('click', function () {
          input.value = label;
          form.requestSubmit();
        });
        chips.appendChild(chip);
      });
    }

    function showTyping() {
      var row = el('div', 'pw-msg pw-msg--page pw-typing');
      row.setAttribute('aria-label', 'Page is typing');
      for (var i = 0; i < 3; i++) row.appendChild(el('span', 'pw-dot'));
      messages.appendChild(row);
      messages.scrollTop = messages.scrollHeight;
      return row;
    }

    function cleanReply(text) {
      return text
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/__([^_]+)__/g, '$1')
        .replace(/^[*-] /gm, '• ')
        .replace(/(^|\s)\*([^*\n]+?)\*(?=\s|$|[.,;:!?])/g, '$1$2')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    }

    function payload() {
      var tail = history.slice(-MAX_SEND_MESSAGES);
      return {
        messages: tail.map(function (m) {
          return { role: m.role, content: m.content };
        })
      };
    }

    async function sendToPage() {
      var typing = showTyping();
      var replyText = null;
      try {
        var res = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload())
        });
        if (res.ok) {
          var data = await res.json();
          if (data && typeof data.reply === 'string' && data.reply) replyText = data.reply;
        }
      } catch (err) {
        replyText = null;
      }
      typing.remove();
      if (replyText === null) {
        addMessage('page', ERROR_TEXT);
      } else {
        var cleaned = cleanReply(replyText);
        addMessage('page', cleaned === '' ? replyText : cleaned);
      }
    }

    function submit() {
      var text = input.value.trim();
      if (!text || awaiting || visitorCount >= MAX_VISITOR_MESSAGES) return;
      input.value = '';
      visitorCount += 1;
      history.push({ role: 'user', content: text });
      addMessage('visitor', text);
      if (chips.parentNode) chips.remove();
      if (visitorCount >= MAX_VISITOR_MESSAGES) {
        input.disabled = true;
        send.disabled = true;
        input.setAttribute('placeholder', 'Chat complete \u2014 see /contact/');
      }
      awaiting = true;
      sendToPage().then(function () {
        awaiting = false;
        if (visitorCount >= MAX_VISITOR_MESSAGES) addClosing();
        else input.focus();
      });
    }

    function openPanel() {
      lastFocused = document.activeElement;
      panel.hidden = false;
      bubble.setAttribute('aria-expanded', 'true');
      if (!messages.hasChildNodes()) {
        addMessage('page', GREETING);
        setChips();
      }
      input.focus();
    }

    function closePanel() {
      panel.hidden = true;
      bubble.setAttribute('aria-expanded', 'false');
      if (lastFocused && lastFocused.focus) lastFocused.focus();
      else bubble.focus();
    }

    bubble.addEventListener('click', function () {
      if (panel.hidden) openPanel();
      else closePanel();
    });

    closeBtn.addEventListener('click', closePanel);

    infoBtn.addEventListener('click', function () {
      chatView.hidden = true;
      infoView.hidden = false;
      infoBack.focus();
    });

    infoBack.addEventListener('click', function () {
      infoView.hidden = true;
      chatView.hidden = false;
      input.focus();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      submit();
    });

    panel.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePanel();
        return;
      }
      if (e.key !== 'Tab') return;
      var focusables = panel.querySelectorAll('button, a[href], input');
      focusables = Array.prototype.filter.call(focusables, function (node) {
        return !node.disabled && node.offsetParent !== null;
      });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
