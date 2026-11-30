/* Mini moteur de rendu pour la maquette statique MT Senegal */
(function () {
  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (p) {
    var next = typeof p === "function" ? p(this.state, this.props) : p;
    this.state = Object.assign({}, this.state, next);
    render();
  };
  DCLogic.prototype.forceUpdate = function () { render(); };
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g, SINGLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  function lookup(path, scope) {
    if (path === "true") return true; if (path === "false") return false; if (path === "null") return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    if (/^(['"]).*\1$/.test(path)) return path.slice(1, -1);
    var parts = path.split("."), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function interp(str, scope) { return str.replace(HOLE, function (_, p) { var v = lookup(p, scope); return v == null ? "" : String(v); }); }
  function renderChildren(src, scope, out) { for (var c = src.firstChild; c; c = c.nextSibling) renderNode(c, scope, out); }
  function renderNode(node, scope, out) {
    if (node.nodeType === 3) { out.appendChild(document.createTextNode(node.data.indexOf("{{") < 0 ? node.data : interp(node.data, scope))); return; }
    if (node.nodeType !== 1) return;
    if (node.tagName === "TEMPLATE" && node.hasAttribute("data-scfor")) {
      var list = lookup(node.getAttribute("list").replace(SINGLE, "$1"), scope) || [], as = node.getAttribute("as") || "item";
      list.forEach(function (item, i) { var s = Object.create(scope); s[as] = item; s.$index = i; renderChildren(node.content, s, out); });
      return;
    }
    if (node.tagName === "TEMPLATE" && node.hasAttribute("data-scif")) {
      if (lookup(node.getAttribute("value").replace(SINGLE, "$1"), scope)) renderChildren(node.content, scope, out);
      return;
    }
    var el = node.cloneNode(false);
    Array.prototype.slice.call(node.attributes).forEach(function (a) {
      if (a.name.indexOf("hint-") === 0) { el.removeAttribute(a.name); return; }
      if (a.value.indexOf("{{") < 0) return;
      var m = a.value.match(SINGLE);
      if (a.name.indexOf("on") === 0 && m) {
        el.removeAttribute(a.name);
        var fn = lookup(m[1], scope);
        if (typeof fn === "function") { (el.__dcEv || (el.__dcEv = {}))[a.name.slice(2)] = function (e) { fn(e); }; el.addEventListener(a.name.slice(2), el.__dcEv[a.name.slice(2)]); }
        return;
      }
      if (m) {
        var v = lookup(m[1], scope);
        if (typeof v === "boolean") {
          if (v) el.setAttribute(a.name, ""); else el.removeAttribute(a.name);
          if (a.name === "checked" || a.name === "selected" || a.name === "disabled") el[a.name] = v;
          return;
        }
      }
      el.setAttribute(a.name, interp(a.value, scope));
      if (a.name === "value" && "value" in el) el.value = interp(a.value, scope);
    });
    renderChildren(node.tagName === "TEMPLATE" ? node.content : node, scope, el);
    out.appendChild(el);
  }
  // Mise à jour minimale du DOM : seuls les éléments modifiés changent (pas de rechargement des images)
  function syncEvents(o, n) {
    var oe = o.__dcEv || {}, ne = n.__dcEv || {}, k;
    for (k in oe) o.removeEventListener(k, oe[k]);
    for (k in ne) o.addEventListener(k, ne[k]);
    o.__dcEv = n.__dcEv;
  }
  function morph(o, n) {
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) { o.parentNode.replaceChild(n, o); return; }
    if (o.nodeType === 3) { if (o.data !== n.data) o.data = n.data; return; }
    if (o.nodeType !== 1) return;
    var i, a;
    for (i = o.attributes.length - 1; i >= 0; i--) { a = o.attributes[i]; if (!n.hasAttribute(a.name)) o.removeAttribute(a.name); }
    for (i = 0; i < n.attributes.length; i++) { a = n.attributes[i]; if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value); }
    if (o.tagName === "INPUT" && (o.type === "checkbox" || o.type === "radio")) o.checked = n.checked;
    else if (o.tagName === "INPUT" && o.type !== "file" && o !== document.activeElement && o.value !== n.value) o.value = n.value;
    if (o.tagName === "OPTION") o.selected = n.selected;
    syncEvents(o, n);
    morphChildren(o, n);
  }
  function morphChildren(o, n) {
    var oc = Array.prototype.slice.call(o.childNodes), nc = Array.prototype.slice.call(n.childNodes), i;
    for (i = 0; i < nc.length; i++) { if (i < oc.length) morph(oc[i], nc[i]); else o.appendChild(nc[i]); }
    for (i = nc.length; i < oc.length; i++) o.removeChild(oc[i]);
  }
  var comp, tpl, root;
  function render() {
    var fresh = document.createElement("div");
    renderChildren(tpl.content, comp.renderVals(), fresh);
    if (!root.firstChild) { while (fresh.firstChild) root.appendChild(fresh.firstChild); return; }
    morphChildren(root, fresh);
  }
  document.addEventListener("DOMContentLoaded", function () {
    tpl = document.getElementById("dc-tpl"); root = document.getElementById("dc-root");
    var src = document.getElementById("dc-logic").textContent;
    var props = JSON.parse(document.getElementById("dc-props").textContent || "{}");
    var Component = new Function("DCLogic", src + "\n;return Component;")(DCLogic);
    comp = new Component(props);
    render();
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  });
})();
