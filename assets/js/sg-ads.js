/* Meta pixel and Google Ads. Off until the IDs are filled in: nothing loads while they are blank.
   meta:        pixel ID, numbers only, from SportsGift's own Meta business portfolio
   google:      Google Ads tag ID, AW-XXXXXXXXXX
   googleLead:  conversion label for a quote request
   googleCall:  conversion label for a tap on the phone number (optional)
   Before switching on, add Meta and Google Ads to "Who we share it with" on the privacy page. */
(function () {
  var ID = { meta: '', google: '', googleLead: '', googleCall: '' };
  if (!/(^|\.)sportsgift\.com\.au$/.test(location.hostname) || (!ID.meta && !ID.google)) return;
  if (ID.meta) {
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', ID.meta); window.fbq('track', 'PageView');
  }
  if (ID.google && window.gtag) window.gtag('config', ID.google);
  function conv(label) { if (ID.google && label && window.gtag) window.gtag('event', 'conversion', { send_to: ID.google + '/' + label }); }
  function lead() { if (ID.meta) window.fbq('track', 'Lead'); conv(ID.googleLead); }
  var KEY = 'sg_ads_lead';
  /* the quote form leaves for the thank-you page straight after sending, so count that one there */
  try { if (/thank-you/.test(location.pathname) && sessionStorage.getItem(KEY)) { sessionStorage.removeItem(KEY); lead(); } } catch (e) {}
  var track = window.sgTrack;
  window.sgTrack = function (name, props) {
    if (track) track(name, props);
    if (name === 'quote_submitted') { if (props && props.form === 'website_chat') lead(); else try { sessionStorage.setItem(KEY, '1'); } catch (e) {} }
    if (name === 'call_click') { if (ID.meta) window.fbq('track', 'Contact'); conv(ID.googleCall); }
  };
})();
