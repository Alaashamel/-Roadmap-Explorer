var RoadmapRenderer = (function () {
  var container = null;
  var currentTrackId = null;

  function init(containerSelector) {
    container = document.querySelector(containerSelector);
  }

  function render(trackId) {
    if (!container) return;
    var track = RoadmapData.getById(trackId);
    if (!track) return;

    currentTrackId = trackId;
    container.innerHTML = '';

    var wrapper = RoadmapUtils.createElement('div', 'roadmap-wrapper');
    container.appendChild(wrapper);

    var svg = createSVGLayer(track);
    wrapper.appendChild(svg);

    var nodesContainer = RoadmapUtils.createElement('div', 'roadmap-nodes');
    wrapper.appendChild(nodesContainer);

    var nodes = track.nodes;
    nodes.sort(function (a, b) { return a.level - b.level || a.offset - b.offset; });

    var levelCounts = {};
    nodes.forEach(function (n) {
      if (!levelCounts[n.level]) levelCounts[n.level] = 0;
      levelCounts[n.level]++;
    });

    var layout = calculateLayout(nodes, levelCounts);
    if (layout.connections) {
      updateSVGLines(svg, layout.connections);
    }

    nodes.forEach(function (node) {
      var pos = layout.positions[node.id];
      if (!pos) return;
      var el = createNodeElement(track, node, pos);
      nodesContainer.appendChild(el);
    });

    requestAnimationFrame(function () {
      var cards = nodesContainer.querySelectorAll('.roadmap-node');
      cards.forEach(function (card, i) {
        setTimeout(function () {
          card.classList.add('visible');
        }, i * 60);
      });
    });

    var maxY = 0;
    nodes.forEach(function (node) {
      var pos = layout.positions[node.id];
      if (pos && pos.y > maxY) maxY = pos.y;
    });
    wrapper.style.height = (maxY + 100) + 'px';
    if (svg) svg.setAttribute('height', maxY + 100);

    bindNodeEvents(track);
    updateTrackProgress(track);
  }

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (currentTrackId) {
        var lastScrollY = window.scrollY;
        render(currentTrackId);
        window.scrollTo(0, lastScrollY);
      }
    }, 300);
  });

  function calculateLayout(nodes, levelCounts) {
    var positions = {};
    var connections = [];

    var maxLevel = 0;
    nodes.forEach(function (n) {
      if (n.level > maxLevel) maxLevel = n.level;
    });

    var levelNodes = {};
    nodes.forEach(function (n) {
      if (!levelNodes[n.level]) levelNodes[n.level] = [];
      levelNodes[n.level].push(n);
    });

    var ySpacing = 100;
    var xSpacing = 180;
    var paddingX = 80;

    for (var level = 0; level <= maxLevel; level++) {
      var lNodes = levelNodes[level] || [];
      var count = lNodes.length;
      lNodes.sort(function (a, b) { return (a.offset || 0) - (b.offset || 0); });

      lNodes.forEach(function (node, idx) {
        var totalWidth = (count - 1) * xSpacing;
        var xOffset = (node.offset || 0) * xSpacing;

        if (count > 1) {
          var minOffset = lNodes[0].offset || 0;
          var maxOffset = lNodes[lNodes.length - 1].offset || 0;
          var range = maxOffset - minOffset || 1;
          var normalizedOffset = ((node.offset || 0) - minOffset) / range;
          xOffset = (normalizedOffset - 0.5) * count * xSpacing;
        }

        positions[node.id] = {
          x: container.offsetWidth / 2 + xOffset,
          y: 120 + level * ySpacing
        };
      });
    }

    nodes.forEach(function (node) {
      if (node.prerequisites) {
        node.prerequisites.forEach(function (prereqId) {
          var from = positions[prereqId];
          var to = positions[node.id];
          if (from && to) {
            connections.push({
              from: { x: from.x, y: from.y },
              to: { x: to.x, y: to.y },
              fromId: prereqId,
              toId: node.id
            });
          }
        });
      }
    });

    return { positions: positions, connections: connections };
  }

  function createSVGLayer(track) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'roadmap-svg');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.style.position = 'absolute';
    svg.style.top = '0';
    svg.style.left = '0';
    svg.style.width = '100%';
    svg.style.height = '100%';
    svg.style.pointerEvents = 'none';
    svg.style.overflow = 'visible';
    return svg;
  }

  function updateSVGLines(svg, connections) {
    var defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    var gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
    gradient.setAttribute('id', 'line-gradient');
    gradient.setAttribute('x1', '0%');
    gradient.setAttribute('y1', '0%');
    gradient.setAttribute('x2', '0%');
    gradient.setAttribute('y2', '100%');
    var stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop1.setAttribute('offset', '0%');
    stop1.setAttribute('stop-color', '#6c5ce7');
    stop1.setAttribute('stop-opacity', '0.3');
    var stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop2.setAttribute('offset', '100%');
    stop2.setAttribute('stop-color', '#6c5ce7');
    stop2.setAttribute('stop-opacity', '0.6');
    gradient.appendChild(stop1);
    gradient.appendChild(stop2);
    defs.appendChild(gradient);
    svg.appendChild(defs);

    connections.forEach(function (conn) {
      var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      var dx = conn.to.x - conn.from.x;
      var dy = conn.to.y - conn.from.y;
      var cx1 = conn.from.x;
      var cy1 = conn.from.y + dy * 0.3;
      var cx2 = conn.to.x;
      var cy2 = conn.to.y - dy * 0.3;

      var d = 'M ' + conn.from.x + ' ' + conn.from.y +
              ' C ' + cx1 + ' ' + cy1 +
              ', ' + cx2 + ' ' + cy2 +
              ', ' + conn.to.x + ' ' + conn.to.y;

      path.setAttribute('d', d);
      path.setAttribute('stroke', '#6c5ce7');
      path.setAttribute('stroke-width', '2');
      path.setAttribute('fill', 'none');
      path.setAttribute('opacity', '0.25');
      path.setAttribute('class', 'roadmap-connection');
      path.dataset.from = conn.fromId;
      path.dataset.to = conn.toId;
      svg.appendChild(path);
    });
  }

  function createNodeElement(track, node, pos) {
    var nodeEl = RoadmapUtils.createElement('div', 'roadmap-node');
    nodeEl.style.position = 'absolute';
    nodeEl.style.left = pos.x + 'px';
    nodeEl.style.top = pos.y + 'px';
    nodeEl.dataset.track = track.id;
    nodeEl.dataset.node = node.id;

    var progress = ProgressManager.get(track.id, node.id);

    var difficultyColors = {
      beginner: '#00b894',
      intermediate: '#fdcb6e',
      advanced: '#e17055'
    };
    var diffColor = difficultyColors[node.difficulty] || '#6c5ce7';

    var statusClass = 'status-' + progress;
    var statusIcons = {
      'completed': '✓',
      'learning': '◉',
      'not-started': ''
    };

    nodeEl.innerHTML =
      '<div class="node-status-indicator ' + statusClass + '">' +
        '<span class="node-status-icon">' + (statusIcons[progress] || '') + '</span>' +
      '</div>' +
      '<div class="node-content">' +
        '<div class="node-title">' + node.title + '</div>' +
        '<div class="node-meta">' +
          '<span class="node-difficulty" style="color:' + diffColor + '">' +
            '<span class="node-dot" style="background:' + diffColor + '"></span>' +
            node.difficulty +
          '</span>' +
          '<span class="node-time">' + (node.time || '') + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="node-hover-info">' +
        '<span>Click to explore</span>' +
      '</div>';

    return nodeEl;
  }

  function bindNodeEvents(track) {
    container.querySelectorAll('.roadmap-node').forEach(function (el) {
      el.addEventListener('click', function () {
        var nodeId = this.dataset.node;
        NodeModal.open(track.id, nodeId);
      });

      el.addEventListener('mouseenter', function () {
        var nodeId = this.dataset.node;
        highlightConnections(nodeId, true);
      });

      el.addEventListener('mouseleave', function () {
        var nodeId = this.dataset.node;
        highlightConnections(nodeId, false);
      });
    });
  }

  function highlightConnections(nodeId, highlight) {
    var svg = container.querySelector('.roadmap-svg');
    if (!svg) return;
    var paths = svg.querySelectorAll('.roadmap-connection');
    paths.forEach(function (path) {
      if (path.dataset.from === nodeId || path.dataset.to === nodeId) {
        path.setAttribute('opacity', highlight ? '0.8' : '0.25');
        path.setAttribute('stroke-width', highlight ? '3' : '2');
        if (highlight) {
          path.setAttribute('stroke', '#a29bfe');
        } else {
          path.setAttribute('stroke', '#6c5ce7');
        }
      } else if (highlight) {
        path.setAttribute('opacity', '0.08');
      } else {
        path.setAttribute('opacity', '0.25');
      }
    });
  }

  function updateTrackProgress(track) {
    var el = document.querySelector('.track-progress-bar');
    if (!el) return;
    var stats = ProgressManager.getTrackStats(track.id);
    el.style.width = stats.percentage + '%';
    el.setAttribute('aria-valuenow', stats.percentage);

    var label = document.querySelector('.track-progress-label');
    if (label) {
      label.textContent = stats.completed + ' / ' + stats.total + ' completed (' + stats.percentage + '%)';
    }
  }

  function navigateToNode(trackId, nodeId) {
    if (currentTrackId !== trackId) {
      render(trackId);
      setTimeout(function () {
        scrollToNode(nodeId);
        NodeModal.open(trackId, nodeId);
      }, 500);
    } else {
      scrollToNode(nodeId);
      NodeModal.open(trackId, nodeId);
    }
  }

  function scrollToNode(nodeId) {
    var el = container.querySelector('.roadmap-node[data-node="' + nodeId + '"]');
    if (el) {
      el.classList.add('highlighted');
      RoadmapUtils.scrollToElement(el, 120);
      setTimeout(function () {
        el.classList.remove('highlighted');
      }, 2000);
    }
  }

  function highlightNode(nodeId) {
    var cards = container.querySelectorAll('.roadmap-node');
    cards.forEach(function (card) {
      if (card.dataset.node === nodeId) {
        card.classList.add('search-highlight');
        card.style.zIndex = '50';
      } else {
        card.classList.remove('search-highlight');
        card.style.zIndex = '';
      }
    });
  }

  document.addEventListener('navigate-to-node', function (e) {
    if (e.detail) {
      navigateToNode(e.detail.trackId, e.detail.nodeId);
    }
  });

  function getCurrentTrackId() {
    return currentTrackId;
  }

  return {
    init: init,
    render: render,
    navigateToNode: navigateToNode,
    highlightNode: highlightNode,
    getCurrentTrackId: getCurrentTrackId
  };
})();
