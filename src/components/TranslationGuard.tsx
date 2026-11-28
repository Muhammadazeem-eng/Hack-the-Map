/**
 * Keeps the page working when the browser translates it.
 *
 * Chrome's "Translate this page" (and some extensions) replace pieces of text
 * with their own <font> elements. React does not know, and when it later tries
 * to remove or move a piece of text that is no longer where it left it, the
 * browser throws "Failed to execute 'removeChild' on 'Node'" and the page breaks.
 *
 * Many people who use this guide do not read Spanish or Catalan and will rely
 * on that translation, so turning translation off is not an option. This small
 * script, which runs before React starts, makes those two operations tolerant
 * instead of fatal. Parts of the page that change are also given a `key`, so
 * React replaces whole elements rather than editing text in place.
 *
 * The script is fixed text written here, never user input.
 */
const script = `(function () {
  if (typeof Node !== "function" || !Node.prototype) return;
  var removeChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function (child) {
    if (child && child.parentNode !== this) return child;
    return removeChild.apply(this, arguments);
  };
  var insertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function (node, reference) {
    if (reference && reference.parentNode !== this) return insertBefore.call(this, node, null);
    return insertBefore.apply(this, arguments);
  };
})();`;

export function TranslationGuard() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
