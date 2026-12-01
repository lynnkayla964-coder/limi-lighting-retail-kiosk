/* This script runs inside the storefront. It gets text from the paired phone, never mic or TV credentials. */
window.LimiLuxTV = (function () {
  'use strict';
  var port, onVoice, onBack, lastActivity = 0;

  function receive(event) {
    var turn = event.data || {};
    if (turn.type !== 'voice' || typeof turn.text !== 'string' || !onVoice) return;
    var accepted = false;
    try { accepted = onVoice(turn.text, turn.rid) !== false; } catch (e) { /* Decline a synchronous failure. */ }
    event.target.postMessage({type: 'voiceAck', rid: turn.rid, accepted: accepted});
  }

  function announce() {
    if (port && onVoice) port.postMessage({type: 'ready'});
  }

  window.addEventListener('message', function (event) {
    if (window.parent === window || event.source !== window.parent ||
        !event.data || event.data.type !== 'limi-lux-connect' || !event.ports[0]) return;
    if (port) port.close();
    port = event.ports[0];
    port.onmessage = receive;
    announce();
  });

  function activity() {
    var now = Date.now();
    if (!port || now - lastActivity < 500) return;
    lastActivity = now;
    port.postMessage({type: 'activity'});
  }

  document.addEventListener('keydown', function (event) {
    activity();
    if (!port || (event.keyCode !== 461 && event.key !== 'GoBack' &&
        event.key !== 'BrowserBack' && event.key !== 'Escape')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat && (!onBack || onBack() !== true)) port.postMessage({type: 'exit'});
  }, true);
  document.addEventListener('click', activity, true);
  document.addEventListener('mousemove', activity, true);
  document.addEventListener('wheel', activity, true);

  return {
    connect: function (handlers) {
      onVoice = handlers.onVoice;
      onBack = handlers.onBack;
      announce();
    },
    reply: function (rid, text) {
      if (port && rid && text) port.postMessage({type: 'voiceReply', rid: rid, text: text.slice(0, 4000)});
    },
    exit: function () { if (port) port.postMessage({type: 'exit'}); }
  };
}());
