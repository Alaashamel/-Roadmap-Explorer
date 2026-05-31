var NodeModal = (function () {
  var overlay = null;
  var modal = null;
  var currentTrackId = null;
  var currentNodeId = null;

  function init() {
    createModalStructure();
    bindEvents();
  }

  function createModalStructure() {
    overlay = RoadmapUtils.createElement('div', 'modal-overlay');
    modal = RoadmapUtils.createElement('div', 'modal-container');
    modal.innerHTML =
      '<button class="modal-close" aria-label="Close modal">&times;</button>' +
      '<div class="modal-content"></div>';
    overlay.appendChild(modal);
    overlay.style.display = 'none';
    document.body.appendChild(overlay);
  }

  function bindEvents() {
    modal.querySelector('.modal-close').addEventListener('click', close);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay.style.display !== 'none') close();
    });
  }

  function open(trackId, nodeId) {
    var track = RoadmapData.getById(trackId);
    if (!track) return;
    var node = RoadmapData.findNode(trackId, nodeId);
    if (!node) return;

    currentTrackId = trackId;
    currentNodeId = nodeId;

    var content = modal.querySelector('.modal-content');
    content.innerHTML = renderContent(track, node);
    overlay.style.display = 'flex';
    document.body.style.overflow = 'hidden';

    requestAnimationFrame(function () {
      overlay.classList.add('active');
      modal.classList.add('active');
    });

    bindContentEvents(trackId, nodeId);
  }

  function close() {
    overlay.classList.remove('active');
    modal.classList.remove('active');
    setTimeout(function () {
      overlay.style.display = 'none';
      document.body.style.overflow = '';
    }, 300);
  }

  function renderContent(track, node) {
    var difficultyColor = RoadmapUtils.getDifficultyColor(node.difficulty);
    var difficultyLabel = RoadmapUtils.getDifficultyLabel(node.difficulty);
    var isBookmarked = BookmarkManager.isBookmarked(track.id, node.id);
    var progress = ProgressManager.get(track.id, node.id);

    var prereqs = node.prerequisites && node.prerequisites.length > 0
      ? node.prerequisites.map(function (p) {
          var n = RoadmapData.findNode(track.id, p);
          return '<span class="modal-prereq-tag" data-node="' + p + '">' + (n ? n.title : p) + '</span>';
        }).join('')
      : '<span class="modal-none">None</span>';

    var nextSteps = node.nextSteps && node.nextSteps.length > 0
      ? node.nextSteps.map(function (n) {
          var nd = RoadmapData.findNode(track.id, n);
          return '<span class="modal-next-tag" data-node="' + n + '">' + (nd ? nd.title : n) + '</span>';
        }).join('')
      : '<span class="modal-none">None (final topic)</span>';

    var tips = node.beginnerTips && node.beginnerTips.length > 0
      ? node.beginnerTips.map(function (t) { return '<li>' + t + '</li>'; }).join('')
      : '<li class="modal-none">No tips available</li>';

    var mistakes = node.commonMistakes && node.commonMistakes.length > 0
      ? node.commonMistakes.map(function (m) { return '<li>' + m + '</li>'; }).join('')
      : '<li class="modal-none">No common mistakes listed</li>';

    var projects = node.projectIdeas && node.projectIdeas.length > 0
      ? node.projectIdeas.map(function (p) { return '<span class="modal-project-tag">' + p + '</span>'; }).join('')
      : '<span class="modal-none">No project ideas available</span>';

    var questions = node.interviewQuestions && node.interviewQuestions.length > 0
      ? node.interviewQuestions.map(function (q) { return '<li>' + q + '</li>'; }).join('')
      : '<li class="modal-none">No interview questions listed</li>';

    var resources = node.resources && node.resources.length > 0
      ? node.resources.map(function (r) {
          return '<a href="' + (r.url || '#') + '" class="modal-resource-link" target="_blank">' +
            '<span class="resource-icon">📄</span>' +
            '<span class="resource-title">' + r.title + '</span>' +
            '<span class="resource-arrow">→</span>' +
          '</a>';
        }).join('')
      : '<p class="modal-none">No resources listed</p>';

    var bookmarkIcon = isBookmarked ? '🔖' : '🔖';
    var bookmarkText = isBookmarked ? 'Bookmarked' : 'Bookmark';
    var bookmarkClass = isBookmarked ? 'bookmarked' : '';

    var statusClass = 'status-' + progress;
    var statusLabels = {
      'not-started': 'Not Started',
      'learning': 'Learning',
      'completed': 'Completed'
    };

    return (
      '<div class="modal-header">' +
        '<div class="modal-title-row">' +
          '<h2 class="modal-title">' + node.title + '</h2>' +
          '<button class="modal-bookmark ' + bookmarkClass + '" data-action="bookmark" aria-label="' + bookmarkText + '">' +
            bookmarkIcon +
          '</button>' +
        '</div>' +
        '<div class="modal-meta">' +
          '<span class="modal-difficulty" style="background:' + difficultyColor + '20; color:' + difficultyColor + '">' +
            '<span class="difficulty-dot" style="background:' + difficultyColor + '"></span>' +
            difficultyLabel +
          '</span>' +
          '<span class="modal-time">⏱ ' + node.time + '</span>' +
        '</div>' +
      '</div>' +

      '<div class="modal-body">' +
        '<div class="modal-progress-bar">' +
          '<div class="progress-track">' +
            '<div class="progress-segment ' + (progress === 'completed' ? 'active' : '') + (progress === 'learning' ? 'partial' : '') + '" data-status="completed">' +
              '<span class="progress-check">✓</span>' +
              '<span class="progress-label">Completed</span>' +
            '</div>' +
            '<div class="progress-segment ' + (progress === 'learning' ? 'active' : '') + '" data-status="learning">' +
              '<span class="progress-check">◉</span>' +
              '<span class="progress-label">Learning</span>' +
            '</div>' +
            '<div class="progress-segment ' + (progress === 'not-started' ? 'active' : '') + '" data-status="not-started">' +
              '<span class="progress-check">○</span>' +
              '<span class="progress-label">Not Started</span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<section class="modal-section">' +
          '<h3 class="modal-section-title">📖 Explanation</h3>' +
          '<p class="modal-text">' + node.explanation + '</p>' +
        '</section>' +

        '<section class="modal-section">' +
          '<h3 class="modal-section-title">🎯 Why It Matters</h3>' +
          '<p class="modal-text">' + node.whyMatters + '</p>' +
        '</section>' +

        '<section class="modal-section">' +
          '<h3 class="modal-section-title">🔗 Prerequisites</h3>' +
          '<div class="modal-tags">' + prereqs + '</div>' +
        '</section>' +

        '<section class="modal-section">' +
          '<h3 class="modal-section-title">➡️ Next Steps</h3>' +
          '<div class="modal-tags">' + nextSteps + '</div>' +
        '</section>' +

        '<section class="modal-section">' +
          '<h3 class="modal-section-title">💡 Beginner Tips</h3>' +
          '<ul class="modal-list">' + tips + '</ul>' +
        '</section>' +

        '<section class="modal-section">' +
          '<h3 class="modal-section-title">⚠️ Common Mistakes</h3>' +
          '<ul class="modal-list">' + mistakes + '</ul>' +
        '</section>' +

        '<section class="modal-section">' +
          '<h3 class="modal-section-title">🚀 Project Ideas</h3>' +
          '<div class="modal-tags">' + projects + '</div>' +
        '</section>' +

        '<section class="modal-section">' +
          '<h3 class="modal-section-title">💼 Interview Questions</h3>' +
          '<ul class="modal-list">' + questions + '</ul>' +
        '</section>' +

        '<section class="modal-section">' +
          '<h3 class="modal-section-title">📚 Learning Resources</h3>' +
          '<div class="modal-resources">' + resources + '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function bindContentEvents(trackId, nodeId) {
    var bookmarkBtn = modal.querySelector('.modal-bookmark');
    if (bookmarkBtn) {
      bookmarkBtn.addEventListener('click', function () {
        BookmarkManager.toggle(trackId, nodeId);
        var isB = BookmarkManager.isBookmarked(trackId, nodeId);
        this.classList.toggle('bookmarked', isB);
        this.title = isB ? 'Bookmarked' : 'Bookmark';
        this.innerHTML = isB ? '🔖' : '🔖';
      });
    }

    var segments = modal.querySelectorAll('.progress-segment');
    segments.forEach(function (seg) {
      seg.addEventListener('click', function () {
        var status = this.dataset.status;
        ProgressManager.set(trackId, nodeId, status);
        segments.forEach(function (s) {
          s.classList.remove('active', 'partial');
        });
        if (status === 'completed') this.classList.add('active');
        else if (status === 'learning') {
          this.classList.add('active');
          var comp = modal.querySelector('.progress-segment[data-status="completed"]');
          if (comp) comp.classList.add('partial');
        } else {
          this.classList.add('active');
        }
      });
    });

    var prereqTags = modal.querySelectorAll('.modal-prereq-tag');
    prereqTags.forEach(function (tag) {
      tag.addEventListener('click', function () {
        var nodeId = this.dataset.node;
        if (nodeId) {
          close();
          var event = new CustomEvent('navigate-to-node', {
            detail: { trackId: trackId, nodeId: nodeId }
          });
          document.dispatchEvent(event);
        }
      });
    });

    var nextTags = modal.querySelectorAll('.modal-next-tag');
    nextTags.forEach(function (tag) {
      tag.addEventListener('click', function () {
        var nodeId = this.dataset.node;
        if (nodeId) {
          close();
          var event = new CustomEvent('navigate-to-node', {
            detail: { trackId: trackId, nodeId: nodeId }
          });
          document.dispatchEvent(event);
        }
      });
    });
  }

  function isOpen() {
    return overlay && overlay.style.display !== 'none';
  }

  return {
    init: init,
    open: open,
    close: close,
    isOpen: isOpen
  };
})();
