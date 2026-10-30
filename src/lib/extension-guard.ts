/**
 * Browser extensions edit the page before React gets to it.
 *
 * Bitdefender's browser protection walks the document as it parses and stamps
 * `bis_skin_checked="1"` onto every `div`; Grammarly does much the same to
 * `body`. React then hydrates, finds attributes the server never sent, and
 * reports a mismatch it cannot patch up. Nothing is actually broken — but the
 * warning buries the mismatches that do matter, and it fires on the markup
 * Next renders internally, where there is no element of ours to hang
 * `suppressHydrationWarning` on.
 *
 * So refuse the writes instead. Running this in `<head>` patches
 * `setAttribute` before the body is parsed, which is before any extension has
 * had a chance to touch the tree. The names below belong to extensions alone,
 * so nothing the app or React sets is affected.
 */
export const extensionGuardScript = `
(function(){try{
  var exact = [
    'bis_skin_checked','bis_register','bis_size','cz-shortcut-listen',
    'data-new-gr-c-s-check-loaded','data-gr-ext-installed','data-gr-c-s-loaded'
  ];
  var prefixes = ['bis_','__processed_','data-gramm','data-lt-'];
  function blocked(n){
    if (typeof n !== 'string') return false;
    n = n.toLowerCase();
    if (exact.indexOf(n) !== -1) return true;
    for (var i = 0; i < prefixes.length; i++) {
      if (n.lastIndexOf(prefixes[i], 0) === 0) return true;
    }
    return false;
  }
  var set = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function(name, value){
    if (blocked(name)) return;
    return set.call(this, name, value);
  };
}catch(e){}})();
`;
