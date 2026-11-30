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
        if (typeof fn === "function") el.addEventListener(a.name.slice(2), function (e) { fn(e); });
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
  var comp, tpl, root;
  function render() {
    var frag = document.createDocumentFragment();
    var ae = document.activeElement, fid = ae && ae.id ? ae.id : null;
    renderChildren(tpl.content, comp.renderVals(), frag);
    root.replaceChildren(frag);
    if (fid) { var f = document.getElementById(fid); if (f) f.focus(); }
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
