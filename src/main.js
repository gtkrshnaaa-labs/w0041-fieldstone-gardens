(function () {
  'use strict';
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.nav-toggle');
  if (header && toggle) {
    toggle.addEventListener('click', function () {
      var open = header.classList.toggle('is-nav-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && header.classList.contains('is-nav-open')) {
        header.classList.remove('is-nav-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
    document.querySelectorAll('.site-nav a').forEach(function (link) {
      link.addEventListener('click', function () {
        header.classList.remove('is-nav-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }
  window.Site = {
    storage: {
      get: function (key, fallback) {
        try {
          var raw = window.localStorage.getItem(key);
          return raw === null ? fallback : JSON.parse(raw);
        } catch (error) {
          return fallback;
        }
      },
      set: function (key, value) {
        try {
          window.localStorage.setItem(key, JSON.stringify(value));
          return true;
        } catch (error) {
          return false;
        }
      }
    },
    toast: function (message) {
      var node = document.getElementById('site-toast');
      if (!node) return;
      node.textContent = message;
      node.classList.add('is-visible');
      window.clearTimeout(window.__siteToastTimer);
      window.__siteToastTimer = window.setTimeout(function () {
        node.classList.remove('is-visible');
      }, 2800);
    }
  };
})();

(function () {
  'use strict';

  // Project type filters
  var projectGrid = document.getElementById('project-grid');
  if (projectGrid) {
    var projectCards = Array.from(projectGrid.querySelectorAll('.project-card'));
    var projChips = Array.from(document.querySelectorAll('[data-proj-filter]'));
    var projCount = document.getElementById('proj-count');
    var projEmpty = document.getElementById('proj-empty');
    function applyProjFilter(value) {
      var shown = 0;
      projectCards.forEach(function (card) {
        var match = value === 'All' || card.dataset.type === value;
        card.hidden = !match;
        if (match) shown += 1;
      });
      projChips.forEach(function (chip) { chip.setAttribute('aria-pressed', String(chip.dataset.projFilter === value)); });
      projCount.textContent = 'Showing ' + shown + ' of ' + projectCards.length + ' projects';
      projEmpty.hidden = shown !== 0;
      projectGrid.hidden = shown === 0;
    }
    projChips.forEach(function (chip) {
      chip.addEventListener('click', function () { applyProjFilter(chip.dataset.projFilter); });
    });
    var resetProj = document.querySelector('[data-reset-proj]');
    if (resetProj) resetProj.addEventListener('click', function () { applyProjFilter('All'); });
    applyProjFilter('All');
  }

  // Garden estimate builder
  var estimateForm = document.getElementById('estimate-form');
  if (estimateForm) {
    var TYPE_RATES = { courtyard: 145, 'family-garden': 120, meadow: 85, terrace: 130 };
    var TYPE_NAMES = { courtyard: 'Courtyard', 'family-garden': 'Family garden', meadow: 'Meadow', terrace: 'Terrace' };
    var typeSelect = document.getElementById('est-type');
    var sizeInput = document.getElementById('est-size');
    var sizeOutput = document.getElementById('est-size-output');
    var finishRadios = Array.from(estimateForm.querySelectorAll('input[name="finish"]'));
    var scopeBoxes = Array.from(estimateForm.querySelectorAll('input[name="scope"]'));
    var nameInput = document.getElementById('est-name');
    var emailInput = document.getElementById('est-email');
    var postcodeInput = document.getElementById('est-postcode');
    var typeNameNode = document.getElementById('est-type-name');
    var rangeNode = document.getElementById('est-range');
    var sumSize = document.getElementById('est-sum-size');
    var sumFinish = document.getElementById('est-sum-finish');
    var sumScope = document.getElementById('est-sum-scope');
    var sumWeeks = document.getElementById('est-sum-weeks');
    var estStatus = document.getElementById('est-status');
    var estResult = document.getElementById('estimate-result');

    function selectedFinish() {
      var checked = finishRadios.find(function (radio) { return radio.checked; });
      return checked || finishRadios[0];
    }
    function selectedScope() {
      return scopeBoxes.filter(function (box) { return box.checked; });
    }
    function round100(value) { return Math.round(value / 100) * 100; }
    function formatMoney(value) { return '£' + value.toLocaleString('en-GB'); }
    function calculate() {
      var type = typeSelect.value;
      var size = Number(sizeInput.value);
      var finish = selectedFinish();
      var mult = Number(finish.dataset.mult);
      var scope = selectedScope();
      var base = (TYPE_RATES[type] || 120) * size;
      var extras = 0;
      var largeWorks = false;
      scope.forEach(function (box) {
        var rate = Number(box.dataset.rate);
        if (box.dataset.unit === 'area') extras += rate * size; else { extras += rate; largeWorks = true; }
      });
      var estimate = (base + extras) * mult;
      var low = round100(estimate * 0.9);
      var high = round100(estimate * 1.12);
      var weeksLow = 4 + Math.ceil(size / 40) + (largeWorks ? 1 : 0) + (finish.value === 'bespoke' ? 1 : 0);
      return {
        type: type, typeName: TYPE_NAMES[type] || 'Garden', size: size, finish: finish, mult: mult,
        scope: scope.map(function (box) { return box.value; }),
        low: low, high: high, weeksLow: weeksLow, weeksHigh: weeksLow + 2
      };
    }
    function updateEstimate() {
      var calc = calculate();
      sizeOutput.textContent = calc.size + ' sq m';
      typeNameNode.textContent = calc.typeName;
      rangeNode.textContent = formatMoney(calc.low) + ' - ' + formatMoney(calc.high);
      sumSize.textContent = calc.size + ' sq m';
      sumFinish.textContent = calc.finish.dataset.name;
      sumScope.textContent = calc.scope.length ? calc.scope.join(', ') : 'Base garden only';
      sumWeeks.textContent = calc.weeksLow + ' to ' + calc.weeksHigh + ' weeks';
    }
    function renderResult(result) {
      estResult.hidden = false;
      estResult.innerHTML = '<div class="estimate-result__inner"><p class="fs-label">Site visit requested / ' + result.reference + '</p>' +
        '<h2>Thanks, ' + result.name + '. We have your garden pencilled in.</h2>' +
        '<p>Your <strong>' + result.typeName + '</strong> of about <strong>' + result.size + ' sq m</strong> with a <strong>' + result.finish + '</strong> finish and <strong>' + (result.scope.length ? result.scope.join(', ') : 'base scope') + '</strong> came to an indicative <strong>' + formatMoney(result.low) + ' - ' + formatMoney(result.high) + '</strong>.</p>' +
        '<p>On-site time is estimated at <strong>' + result.weeksLow + ' to ' + result.weeksHigh + ' weeks</strong>. We will reply to ' + result.email + ' within two working days to arrange a visit' + (result.postcode ? ' in ' + result.postcode : '') + '.</p></div>';
    }
    estimateForm.addEventListener('input', updateEstimate);
    estimateForm.addEventListener('change', updateEstimate);
    estimateForm.addEventListener('submit', function (event) {
      event.preventDefault();
      estStatus.classList.remove('is-error');
      if (!estimateForm.checkValidity()) {
        estStatus.textContent = 'Add your name and a valid email so we can arrange the visit.';
        estStatus.classList.add('is-error');
        estimateForm.reportValidity();
        return;
      }
      if (!selectedScope().length) {
        estStatus.textContent = 'Choose at least one scope item so the estimate means something.';
        estStatus.classList.add('is-error');
        scopeBoxes[0].focus();
        return;
      }
      var calc = calculate();
      var digest = 0;
      var combined = nameInput.value + emailInput.value + calc.type + calc.size + calc.scope.join('');
      for (var i = 0; i < combined.length; i++) digest = (digest + combined.charCodeAt(i) * (i + 7)) % 9000;
      var result = {
        reference: 'FG-2026-' + String(1000 + digest),
        type: calc.type,
        typeName: calc.typeName,
        size: calc.size,
        finish: calc.finish.dataset.name,
        scope: calc.scope,
        low: calc.low,
        high: calc.high,
        weeksLow: calc.weeksLow,
        weeksHigh: calc.weeksHigh,
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        postcode: postcodeInput.value.trim()
      };
      Site.storage.set('fg-estimate', result);
      renderResult(result);
      estStatus.textContent = 'Estimate saved on this device. We reply within two working days.';
      Site.toast('Site visit requested: ' + result.reference);
      estResult.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    var params = new URLSearchParams(window.location.search);
    var preset = params.get('type');
    if (preset && TYPE_RATES[preset]) typeSelect.value = preset;
    updateEstimate();
    var saved = Site.storage.get('fg-estimate', null);
    if (saved && saved.reference) renderResult(saved);
  }
})();
