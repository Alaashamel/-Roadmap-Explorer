var SearchEngine = (function () {
  var searchIndex = [];
  var searchResults = [];
  var activeInput = null;
  var activeDropdown = null;

  function buildIndex() {
    searchIndex = [];
    var roadmaps = RoadmapData.getAll();
    roadmaps.forEach(function (track) {
      track.nodes.forEach(function (node) {
        searchIndex.push({
          trackId: track.id,
          trackName: track.name,
          trackColor: track.color,
          nodeId: node.id,
          title: node.title,
          difficulty: node.difficulty,
          time: node.time,
          explanation: node.explanation || '',
          whyMatters: node.whyMatters || '',
          keywords: [
            node.title.toLowerCase(),
            track.name.toLowerCase(),
            node.difficulty
          ].concat((node.explanation || '').toLowerCase().split(' ').slice(0, 20))
        });
      });
    });
  }

  function search(query) {
    if (!query || query.trim().length < 1) return [];
    var q = query.toLowerCase().trim();

    var results = [];
    var seen = {};

    searchIndex.forEach(function (item) {
      var score = 0;
      var key = item.trackId + '::' + item.nodeId;

      if (item.title.toLowerCase() === q) score += 100;
      else if (item.title.toLowerCase().indexOf(q) !== -1) score += 50;

      if (item.trackName.toLowerCase().indexOf(q) !== -1) score += 30;

      if (item.keywords.indexOf(q) !== -1) score += 20;

      item.keywords.forEach(function (kw) {
        if (kw.indexOf(q) !== -1) score += 10;
      });

      var words = q.split(' ');
      words.forEach(function (word) {
        if (item.title.toLowerCase().indexOf(word) !== -1) score += 5;
        if (item.trackName.toLowerCase().indexOf(word) !== -1) score += 3;
      });

      if (score > 0 && !seen[key]) {
        seen[key] = true;
        results.push({
          trackId: item.trackId,
          trackName: item.trackName,
          trackColor: item.trackColor,
          nodeId: item.nodeId,
          title: item.title,
          difficulty: item.difficulty,
          time: item.time,
          score: score,
          excerpt: generateExcerpt(item, q)
        });
      }
    });

    results.sort(function (a, b) { return b.score - a.score; });
    searchResults = results.slice(0, 10);
    return searchResults;
  }

  function generateExcerpt(item, query) {
    var text = item.explanation || '';
    var lower = text.toLowerCase();
    var idx = lower.indexOf(query);
    if (idx === -1) return text.substring(0, 80) + '...';
    var start = Math.max(0, idx - 30);
    var end = Math.min(text.length, idx + query.length + 50);
    var excerpt = (start > 0 ? '...' : '') + text.substring(start, end) + (end < text.length ? '...' : '');
    return excerpt;
  }

  function initSearchInput(inputSelector, dropdownSelector) {
    var input = document.querySelector(inputSelector);
    var dropdown = document.querySelector(dropdownSelector);
    if (!input || !dropdown) return;

    activeInput = input;
    activeDropdown = dropdown;

    input.addEventListener('input', RoadmapUtils.debounce(function () {
      var query = input.value.trim();
      if (query.length < 1) {
        dropdown.innerHTML = '';
        dropdown.classList.remove('active');
        return;
      }
      var results = search(query);
      renderDropdown(results, dropdown, input);
    }, 200));

    input.addEventListener('focus', function () {
      if (dropdown.children.length > 0) {
        dropdown.classList.add('active');
      }
    });

    document.addEventListener('click', function (e) {
      if (!input.contains(e.target) && !dropdown.contains(e.target)) {
        dropdown.classList.remove('active');
      }
    });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        dropdown.classList.remove('active');
        input.blur();
      }
      if (e.key === 'Enter' && dropdown.children.length > 0) {
        var first = dropdown.querySelector('.search-result-item');
        if (first) first.click();
      }
    });
  }

  function renderDropdown(results, dropdown, input) {
    if (results.length === 0) {
      dropdown.innerHTML = '<div class="search-empty">No results found</div>';
      dropdown.classList.add('active');
      return;
    }

    var html = '<div class="search-results-header">Results (' + results.length + ')</div>';
    results.forEach(function (r) {
      var color = r.trackColor || '#6c5ce7';
      html +=
        '<div class="search-result-item" data-track="' + r.trackId + '" data-node="' + r.nodeId + '">' +
          '<div class="search-result-icon" style="background:' + color + '20; color:' + color + '">' +
            r.title.charAt(0).toUpperCase() +
          '</div>' +
          '<div class="search-result-info">' +
            '<div class="search-result-title">' + highlightMatch(r.title, input.value) + '</div>' +
            '<div class="search-result-meta">' +
              '<span class="search-result-track" style="color:' + color + '">' + r.trackName + '</span>' +
              '<span class="search-result-difficulty ' + r.difficulty + '">' + r.difficulty + '</span>' +
            '</div>' +
            '<div class="search-result-excerpt">' + r.excerpt + '</div>' +
          '</div>' +
        '</div>';
    });
    dropdown.innerHTML = html;
    dropdown.classList.add('active');

    dropdown.querySelectorAll('.search-result-item').forEach(function (item) {
      item.addEventListener('click', function () {
        var trackId = this.dataset.track;
        var nodeId = this.dataset.node;
        dropdown.classList.remove('active');
        if (input) input.value = '';
        navigateToNode(trackId, nodeId);
      });
    });
  }

  function highlightMatch(text, query) {
    if (!query) return text;
    var idx = text.toLowerCase().indexOf(query.toLowerCase());
    if (idx === -1) return text;
    return text.substring(0, idx) +
      '<strong>' + text.substring(idx, idx + query.length) + '</strong>' +
      text.substring(idx + query.length);
  }

  function navigateToNode(trackId, nodeId) {
    var isOnRoadmapPage = window.location.pathname.indexOf('roadmap.html') !== -1;

    if (isOnRoadmapPage) {
      var event = new CustomEvent('navigate-to-node', {
        detail: { trackId: trackId, nodeId: nodeId }
      });
      document.dispatchEvent(event);
    } else {
      window.location.href = 'roadmap.html?track=' + trackId + '&node=' + nodeId;
    }
  }

  return {
    buildIndex: buildIndex,
    search: search,
    initSearchInput: initSearchInput
  };
})();
