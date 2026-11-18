/* Smlouvy SAMS — splits the contract sheet into A4 pages with a running
   header, a footer and page numbers. Shared by the internal app, the public
   page (/smlouva/<token>) and the print view. Without JavaScript the sheet
   stays one continuous document. */
(function () {
  'use strict';

  function blocksOf(paper) {
    var blocks = [];
    var listSeq = 0;
    var sectionSeq = 0;
    function pushList(list, section) {
      var id = ++listSeq;
      Array.prototype.forEach.call(list.children, function (li, index) {
        blocks.push({ kind: 'li', el: li, list: id, tag: list.tagName, type: list.getAttribute('type'), index: index, section: section });
      });
    }
    Array.prototype.forEach.call(paper.children, function (child) {
      if (child.matches('.ct-top, .ct-foot, .ct-void')) return;
      if (!child.classList.contains('ct-body')) { blocks.push({ kind: 'block', el: child }); return; }
      Array.prototype.forEach.call(child.children, function (part) {
        if (part.matches('section.ct-art')) {
          var section = ++sectionSeq;
          Array.prototype.forEach.call(part.children, function (item) {
            if (item.tagName === 'H2') blocks.push({ kind: 'heading', el: item, section: section });
            else if (item.tagName === 'OL' || item.tagName === 'UL') pushList(item, section);
            else blocks.push({ kind: 'block', el: item, section: section });
          });
        } else if (part.tagName === 'OL' || part.tagName === 'UL') pushList(part, 0);
        else blocks.push({ kind: 'block', el: part, section: 0 });
      });
    });
    return blocks;
  }

  function paginate(wrap) {
    var paper = wrap && wrap.querySelector(':scope > .ct-paper');
    if (!paper) return;
    var top = paper.querySelector('.ct-top');
    var stamp = paper.querySelector('.ct-void');
    var numberEl = paper.querySelector('.ct-num b');
    var number = numberEl ? numberEl.textContent : '';
    var title = (paper.querySelector('.ct-title') || {}).textContent || '';
    var blocks = blocksOf(paper);

    var book = document.createElement('div');
    book.className = 'ct-pages';
    paper.replaceWith(book);

    var pages = [];
    var page = null;
    var body = null;

    function newPage() {
      page = document.createElement('article');
      // every class of the sheet (mr-paper, drec-paper, vy-paper, lt-paper, void…) stays on each page
      page.className = paper.className.replace(/\bct-paper\b/, '').trim() + ' ct-paper ct-page';
      if (stamp) page.appendChild(stamp.cloneNode(true));
      if (!pages.length && top) page.appendChild(top.cloneNode(true));
      else {
        var run = document.createElement('header');
        run.className = 'ct-run';
        run.innerHTML = '<span></span><span></span>';
        run.firstChild.textContent = paper.dataset.org || 'SAN ANDREAS MEDICAL SERVICES';
        run.lastChild.textContent = (title ? title + ' · ' : '') + 'č. ' + number;
        page.appendChild(run);
      }
      body = document.createElement('div');
      body.className = 'ct-body ct-page-body';
      page.appendChild(body);
      var foot = document.createElement('footer');
      foot.className = 'ct-page-foot';
      foot.innerHTML = '<span></span><span class="ct-page-no"></span>';
      // the sheet's own footer (number + "Pravost ověříte na …"), else the generic line
      var ownFoot = paper.querySelector('.ct-foot');
      var ownText = ownFoot ? Array.prototype.map.call(ownFoot.children, function (span) { return span.textContent.trim(); }).filter(Boolean).join(' · ') : '';
      foot.firstChild.textContent = ownText || ((paper.dataset.doc || 'Smlouva') + ' č. ' + number + (paper.dataset.code ? ' · ID ' + paper.dataset.code : '') + ' · vedeno elektronicky v systému San Andreas Medical Services');
      page.appendChild(foot);
      book.appendChild(page);
      pages.push(page);
    }

    function overflowing() { return body.scrollHeight > body.clientHeight + 1; }

    // where a block goes on the current page: its article (continued on a
    // new page without the heading) and, for list items, the same list
    function containerFor(block) {
      var host = body;
      if (block.section) {
        var last = body.lastElementChild;
        if (!last || last.dataset.section !== String(block.section)) {
          last = document.createElement('section');
          last.className = 'ct-art' + (block.kind === 'heading' ? '' : ' ct-cont');
          last.dataset.section = String(block.section);
          body.appendChild(last);
        }
        host = last;
      }
      if (block.kind !== 'li') return host;
      var list = host.lastElementChild;
      if (!list || list.dataset.list !== String(block.list)) {
        list = document.createElement(block.tag);
        list.dataset.list = String(block.list);
        if (block.type) list.setAttribute('type', block.type);
        if (block.tag === 'OL' && block.index) list.setAttribute('start', String(block.index + 1));
        host.appendChild(list);
      }
      return list;
    }

    function removeBlock(block) {
      var parent = block.el.parentNode;
      block.el.remove();
      // drop wrappers the block created and left empty
      while (parent && parent !== body && !parent.children.length) {
        var up = parent.parentNode;
        parent.remove();
        parent = up;
      }
    }

    newPage();
    var placed = [];
    blocks.forEach(function (block) {
      containerFor(block).appendChild(block.el);
      block.page = page;
      if (!overflowing()) { placed.push(block); return; }
      var onPage = placed.filter(function (item) { return item.page === page; });
      if (!onPage.length) { placed.push(block); return; } // taller than a page: leave it
      removeBlock(block);
      // keep an article heading together with what follows it
      // (and anything marked .ct-keep, e.g. a table's group and column header)
      var carry = [];
      // (at most a few blocks: a long run of kept blocks would otherwise move again and again, leaving empty pages)
      for (var i = onPage.length - 1; i > 0 && carry.length < 4 && (onPage[i].kind === 'heading' || onPage[i].el.classList.contains('ct-keep')); i--) carry.unshift(onPage[i]);
      carry.forEach(removeBlock);
      newPage();
      carry.concat([block]).forEach(function (item) { containerFor(item).appendChild(item.el); item.page = page; });
      placed.push(block);
    });

    pages.forEach(function (sheet, index) {
      sheet.querySelector('.ct-page-no').textContent = 'Strana ' + (index + 1) + ' z ' + pages.length;
    });
  }

  function fit(wrap) {
    var book = wrap && wrap.querySelector('.ct-pages, .ct-paper');
    if (!book) return;
    book.style.zoom = 1;
    var width = book.classList.contains('ct-pages') ? (book.firstElementChild || book).offsetWidth : book.offsetWidth;
    book.style.zoom = Math.min(1, (wrap.clientWidth - 24) / width);
    var receipts = wrap.querySelector('.ct-receipts');
    if (receipts) receipts.style.zoom = book.style.zoom;
  }

  function render(wrap) {
    if (!wrap) return;
    try { paginate(wrap); } catch (error) { console.error('contract pagination failed', error); }
    fit(wrap);
  }

  // certificates: one landscape sheet, scaled to the box
  function fitCert(wrap) {
    var cert = wrap && wrap.querySelector('.ct-cert');
    if (!cert) return;
    cert.style.zoom = 1;
    if (wrap.clientWidth < 80) return; // not laid out yet (hidden tab)
    cert.style.zoom = Math.min(1, (wrap.clientWidth - 32) / cert.offsetWidth);
  }

  window.SamsContract = { render: render, fit: fit, fitCert: fitCert };

  // the other party's page on the public website: paginate, keep it fitted,
  // and no saving or printing of the sheet
  function initPublic() {
    var wrap = document.querySelector('.ph-contract-doc .ct-sheet-wrap');
    if (!wrap) return;
    render(wrap);
    window.addEventListener('resize', function () { fit(wrap); });
    document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('.ct-sheet-wrap')) e.preventDefault(); });
    document.addEventListener('keydown', function (e) { var k = (e.key || '').toLowerCase(); if ((e.ctrlKey || e.metaKey) && (k === 's' || k === 'p')) e.preventDefault(); });
  }
  function initCert() {
    var wrap = document.querySelector('.ph-cert-doc .ct-cert-wrap');
    if (!wrap) return;
    fitCert(wrap);
    window.addEventListener('resize', function () { fitCert(wrap); });
  }
  // a medical record on the public website: A4 pages fitted to the screen (the patient may keep or print it)
  function initMedicalRecord() {
    var wrap = document.querySelector('.ph-medrec-doc .ct-sheet-wrap');
    if (!wrap) return;
    render(wrap);
    window.addEventListener('resize', function () { fit(wrap); });
  }
  function init() { initPublic(); initCert(); initMedicalRecord(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
