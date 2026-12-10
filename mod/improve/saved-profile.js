// Saved profiles list on BIR's main screen (mod/improve/saved-profile.json). Lists profile/<TIN>.xml with the
// taxpayer's name, and picking one fills tin1 to tin4, then runs what BIR runs when the branch box loses focus.
(function () {
  var tin1 = document.getElementById("tin1");
  var row = tin1 && tin1.parentNode;
  while (row && !(row.className && /(^|\s)break(\s|$)/.test(row.className))) row = row.parentNode;
  if (!row || document.getElementById("savedProfile")) return;

  var wrap = document.createElement("div");
  wrap.className = "break";
  var label = document.createElement("span");
  label.className = "mainLabel";
  label.appendChild(document.createTextNode("Saved profiles: "));
  var pick = document.createElement("select");
  pick.id = "savedProfile";
  pick.className = "mainContent";
  pick.style.maxWidth = "420px";
  wrap.appendChild(label);
  wrap.appendChild(pick);
  row.parentNode.insertBefore(wrap, row);

  function nameOf(path) {
    try {
      var fso = new ActiveXObject("Scripting.FileSystemObject");
      var f = fso.OpenTextFile(path, 1);
      var text = f.AtEndOfStream ? "" : f.ReadAll();
      f.Close();
      var part = String(text).split("fn=");
      return part.length > 2 ? unescape(part[1]) : "";
    } catch (e) {
      return "";
    }
  }

  function list() {
    var name = [];
    try {
      var e = new Enumerator(new ActiveXObject("Scripting.FileSystemObject").GetFolder("profile/").Files);
      for (; !e.atEnd(); e.moveNext()) {
        var n = String(e.item().Name);
        if (/^\d{12,14}\.xml$/.test(n)) name.push(n);
      }
    } catch (e) {}
    name.sort();
    var here = tin1.value + document.getElementById("tin2").value + document.getElementById("tin3").value + document.getElementById("tin4").value + ".xml";
    while (pick.options.length) pick.remove(0);
    pick.options.add(new Option(name.length ? "Select a taxpayer..." : "None saved yet", ""));
    for (var i = 0; i < name.length; i++) {
      var n = name[i], fn = nameOf("profile/" + n);
      var tin = n.slice(0, 3) + "-" + n.slice(3, 6) + "-" + n.slice(6, 9) + "-" + n.slice(9, -4);
      pick.options.add(new Option(fn ? tin + "  " + fn : tin, n));
    }
    pick.disabled = name.length === 0;
    pick.value = name.indexOf(here) >= 0 ? here : "";
  }

  // the list re-reads the folder whenever it is opened, so a profile saved a moment ago is there
  pick.onfocus = list;
  pick.onchange = function () {
    var n = pick.value;
    if (!n) return;
    var tin4 = document.getElementById("tin4");
    tin1.value = n.slice(0, 3);
    document.getElementById("tin2").value = n.slice(3, 6);
    document.getElementById("tin3").value = n.slice(6, 9);
    tin4.value = n.slice(9, -4);
    // BIR's own handlers for the branch box (onblur, then onchange). padZeros is left out: the file name already
    // has the branch as saved, and padding an old 3-digit branch would look for a file that is not there
    loadBGXML(tin4);
    checkValidDummy();
    Scan();
  };
  list();
})();
