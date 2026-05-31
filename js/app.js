var App = (function () {
  var currentPage = null;

  function init() {
    ThemeManager.init();
    ProgressManager.init();
    BookmarkManager.init();
    NodeModal.init();
    SearchEngine.buildIndex();

    var page = detectPage();
    currentPage = page;

    if (page === 'home') {
      initHomePage();
    } else if (page === 'roadmap') {
      initRoadmapPage();
    } else if (page === 'dashboard') {
      initDashboardPage();
    }

    initNavigation();
    initProgressListeners();
  }

  function detectPage() {
    var path = window.location.pathname;
    if (path.indexOf('roadmap.html') !== -1) return 'roadmap';
    if (path.indexOf('dashboard.html') !== -1) return 'dashboard';
    return 'home';
  }

  function initNavigation() {
    var burger = document.querySelector('.burger-menu');
    var nav = document.querySelector('.nav-links');
    if (burger && nav) {
      burger.addEventListener('click', function () {
        nav.classList.toggle('active');
        burger.classList.toggle('active');
      });
    }

    var navLinks = document.querySelectorAll('.nav-links a');
    navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        if (nav) nav.classList.remove('active');
        if (burger) burger.classList.remove('active');
      });
    });
  }

  function initProgressListeners() {
    ProgressManager.onProgressChange(function (stats) {
      updateProgressUI(stats);
    });

    BookmarkManager.onChange(function (bookmarks) {
      updateBookmarkUI(bookmarks);
    });
  }

  function updateProgressUI(stats) {
    var el = document.querySelector('.overall-progress-bar');
    if (el) el.style.width = stats.overallPercentage + '%';
    var text = document.querySelector('.overall-progress-text');
    if (text) text.textContent = stats.overallPercentage + '% Complete';
    var count = document.querySelector('.completed-count');
    if (count) count.textContent = stats.totalCompleted;
    var total = document.querySelector('.total-count');
    if (total) total.textContent = stats.totalNodes;
  }

  function updateBookmarkUI(bookmarks) {
    var count = document.querySelector('.bookmark-count');
    if (count) count.textContent = bookmarks.length;
  }

  function initHomePage() {
    renderHero();
    renderFeaturedTracks();
    renderTrendingTracks();
    renderCategories();
    initHomeSearch();
    initFloatingNodes();
    initScrollAnimations();
    updateProgressUI(ProgressManager.getOverallStats());
    updateBookmarkUI(BookmarkManager.getAll());
  }

  function renderHero() {
    var hero = document.querySelector('.hero');
    if (!hero) return;

    var canvas = document.createElement('canvas');
    canvas.className = 'hero-canvas';
    hero.insertBefore(canvas, hero.firstChild);

    initHeroCanvas(canvas);
  }

  function initHeroCanvas(canvas) {
    var ctx = canvas.getContext('2d');
    var particles = [];
    var mouseX = 0;
    var mouseY = 0;
    var animationId = null;

    function resize() {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    }

    function createParticles(count) {
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5,
          radius: Math.random() * 3 + 1,
          opacity: Math.random() * 0.5 + 0.2,
          connections: []
        });
      }
    }

    function drawParticles() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach(function (p) {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        var gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 2);
        gradient.addColorStop(0, 'rgba(108, 92, 231, ' + p.opacity + ')');
        gradient.addColorStop(1, 'rgba(108, 92, 231, 0)');
        ctx.fillStyle = gradient;
        ctx.fill();

        particles.forEach(function (p2) {
          var dx = p.x - p2.x;
          var dy = p.y - p2.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 150) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = 'rgba(108, 92, 231, ' + (0.1 * (1 - dist / 150)) + ')';
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        });

        var dmx = mouseX - p.x;
        var dmy = mouseY - p.y;
        var dmDist = Math.sqrt(dmx * dmx + dmy * dmy);
        if (dmDist < 200) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mouseX, mouseY);
          ctx.strokeStyle = 'rgba(162, 155, 254, ' + (0.08 * (1 - dmDist / 200)) + ')';
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      });

      animationId = requestAnimationFrame(drawParticles);
    }

    canvas.addEventListener('mousemove', function (e) {
      var rect = canvas.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    });

    window.addEventListener('resize', function () {
      resize();
      createParticles(Math.floor(canvas.width * canvas.height / 10000));
    });

    resize();
    createParticles(Math.floor(canvas.width * canvas.height / 10000));
    drawParticles();
  }

  function renderFeaturedTracks() {
    var container = document.querySelector('.featured-grid');
    if (!container) return;
    var roadmaps = RoadmapData.getAll();

    roadmaps.forEach(function (track) {
      var card = createTrackCard(track);
      container.appendChild(card);
    });
  }

  function renderTrendingTracks() {
    var container = document.querySelector('.trending-grid');
    if (!container) return;
    var trending = RoadmapData.getTrending();

    trending.forEach(function (track) {
      var card = createTrackCard(track, true);
      container.appendChild(card);
    });
  }

  function createTrackCard(track, compact) {
    var card = RoadmapUtils.createElement('div', 'track-card fade-in');
    card.style.setProperty('--track-color', track.color);
    var stats = ProgressManager.getTrackStats(track.id);

    var diffLabel = RoadmapUtils.getDifficultyLabel(track.difficulty);
    var diffColor = RoadmapUtils.getDifficultyColor(track.difficulty);
    var nodeCount = track.nodes.length;

    card.innerHTML =
      '<div class="track-card-bg" style="background:' + track.gradient + '"></div>' +
      '<div class="track-card-content">' +
        '<div class="track-card-icon">' + (track.icon || '📚') + '</div>' +
        '<h3 class="track-card-title">' + track.name + '</h3>' +
        '<p class="track-card-desc">' + (compact ? RoadmapUtils.truncate(track.description, 80) : track.description) + '</p>' +
        '<div class="track-card-meta">' +
          '<span class="track-card-difficulty" style="color:' + diffColor + '">' +
            '<span class="difficulty-dot" style="background:' + diffColor + '"></span>' +
            diffLabel +
          '</span>' +
          '<span class="track-card-nodes">' + nodeCount + ' topics</span>' +
          '<span class="track-card-time">' + track.duration + '</span>' +
        '</div>' +
        '<div class="track-card-progress">' +
          '<div class="track-card-progress-bar">' +
            '<div class="track-card-progress-fill" style="width:' + stats.percentage + '%"></div>' +
          '</div>' +
          '<span class="track-card-progress-text">' + stats.completed + '/' + nodeCount + '</span>' +
        '</div>' +
        '<a href="roadmap.html?track=' + track.id + '" class="track-card-btn">' +
          'Explore Track →' +
        '</a>' +
      '</div>';

    card.addEventListener('mouseenter', function () {
      var bg = this.querySelector('.track-card-bg');
      if (bg) bg.style.transform = 'scale(1.05)';
    });
    card.addEventListener('mouseleave', function () {
      var bg = this.querySelector('.track-card-bg');
      if (bg) bg.style.transform = 'scale(1)';
    });

    return card;
  }

  function renderCategories() {
    var container = document.querySelector('.categories-grid');
    if (!container) return;

    var categories = [
      { name: 'Web Development', icon: '🌐', count: 2, color: '#6c5ce7' },
      { name: 'Full Stack', icon: '📦', count: 1, color: '#fd79a8' },
      { name: 'Computer Science', icon: '🧮', count: 1, color: '#e17055' },
      { name: 'AI & Machine Learning', icon: '🤖', count: 1, color: '#00b894' },
      { name: 'Mobile Development', icon: '📱', count: 1, color: '#0984e3' },
      { name: 'DevOps', icon: '🛠', count: 1, color: '#fdcb6e' },
      { name: 'Python', icon: '🐍', count: 1, color: '#00b894' }
    ];

    categories.forEach(function (cat) {
      var card = RoadmapUtils.createElement('div', 'category-card fade-in');
      card.innerHTML =
        '<div class="category-card-icon" style="background:' + cat.color + '20; color:' + cat.color + '">' +
          cat.icon +
        '</div>' +
        '<h3 class="category-card-title">' + cat.name + '</h3>' +
        '<p class="category-card-count">' +
          (cat.comingSoon ? 'Coming Soon' : cat.count + ' roadmap' + (cat.count !== 1 ? 's' : '')) +
        '</p>';
      container.appendChild(card);
    });
  }

  function initHomeSearch() {
    SearchEngine.initSearchInput('.hero-search input', '.search-dropdown');
  }

  function initFloatingNodes() {
    var container = document.querySelector('.floating-nodes');
    if (!container) return;

    var topics = ['React', 'Python', 'Node.js', 'MongoDB', 'TypeScript', 'GraphQL', 'Docker', 'AWS'];
    var colors = ['#6c5ce7', '#00cec9', '#fd79a8', '#e17055', '#00b894', '#0984e3', '#fdcb6e', '#a29bfe'];

    topics.forEach(function (topic, i) {
      var el = RoadmapUtils.createElement('div', 'floating-node');
      el.textContent = topic;
      el.style.setProperty('--float-color', colors[i % colors.length]);
      el.style.left = (10 + Math.random() * 80) + '%';
      el.style.top = (10 + Math.random() * 80) + '%';
      el.style.animationDelay = (Math.random() * 5) + 's';
      el.style.animationDuration = (8 + Math.random() * 6) + 's';
      container.appendChild(el);
    });
  }

  function initScrollAnimations() {
    var els = document.querySelectorAll('.fade-in');
    els.forEach(function (el) {
      RoadmapUtils.onVisible(el, function (e) {
        e.classList.add('visible');
      });
    });
  }

  function initRoadmapPage() {
    var params = new URLSearchParams(window.location.search);
    var trackId = params.get('track') || 'frontend';
    var nodeId = params.get('node');

    renderTrackSelector();
    renderTrackView(trackId);

    if (nodeId) {
      setTimeout(function () {
        RoadmapRenderer.navigateToNode(trackId, nodeId);
      }, 800);
    }

    var searchInput = document.querySelector('.roadmap-search input');
    var searchDropdown = document.querySelector('.roadmap-search .search-dropdown');
    if (searchInput && searchDropdown) {
      SearchEngine.initSearchInput('.roadmap-search input', '.roadmap-search .search-dropdown');
    }
  }

  function renderTrackSelector() {
    var selector = document.querySelector('.track-selector');
    if (!selector) return;
    var roadmaps = RoadmapData.getAll();
    var activeTrack = new URLSearchParams(window.location.search).get('track') || 'frontend';

    selector.innerHTML = '';
    roadmaps.forEach(function (track) {
      var btn = RoadmapUtils.createElement('button', 'track-select-btn');
      btn.innerHTML = '<span class="track-select-icon">' + (track.icon || '📚') + '</span>' +
        '<span class="track-select-name">' + track.name + '</span>';
      btn.style.setProperty('--track-color', track.color);
      if (track.id === activeTrack) btn.classList.add('active');

      btn.addEventListener('click', function () {
        var url = new URL(window.location);
        url.searchParams.set('track', track.id);
        url.searchParams.delete('node');
        window.history.pushState({}, '', url);
        renderTrackView(track.id);
        selector.querySelectorAll('.track-select-btn').forEach(function (b) { b.classList.remove('active'); });
        this.classList.add('active');
      });

      selector.appendChild(btn);
    });

    var prevBtn = document.querySelector('.track-nav-prev');
    var nextBtn = document.querySelector('.track-nav-next');
    if (prevBtn && nextBtn && selector) {
      prevBtn.addEventListener('click', function () {
        selector.scrollBy({ left: -200, behavior: 'smooth' });
      });
      nextBtn.addEventListener('click', function () {
        selector.scrollBy({ left: 200, behavior: 'smooth' });
      });
    }
  }

  function renderTrackView(trackId) {
    var track = RoadmapData.getById(trackId);
    if (!track) return;

    var header = document.querySelector('.roadmap-header-content');
    if (header) {
      header.innerHTML =
        '<div class="roadmap-title-row">' +
          '<h1 class="roadmap-title">' + (track.icon || '') + ' ' + track.name + '</h1>' +
          '<div class="roadmap-actions">' +
            '<button class="roadmap-action-btn bookmark-track-btn">🔖 Bookmark Track</button>' +
          '</div>' +
        '</div>' +
        '<p class="roadmap-desc">' + track.description + '</p>' +
        '<div class="roadmap-stats">' +
          '<span class="roadmap-stat">📚 ' + track.nodes.length + ' topics</span>' +
          '<span class="roadmap-stat">⏱ ' + track.duration + '</span>' +
          '<span class="roadmap-stat difficulty-' + track.difficulty + '">' +
            RoadmapUtils.getDifficultyLabel(track.difficulty) +
          '</span>' +
        '</div>';
    }

    var progressContainer = document.querySelector('.track-progress');
    if (progressContainer) {
      var stats = ProgressManager.getTrackStats(trackId);
      progressContainer.innerHTML =
        '<div class="track-progress-header">' +
          '<span class="track-progress-title">Track Progress</span>' +
          '<span class="track-progress-label">' + stats.completed + ' / ' + stats.total + ' (' + stats.percentage + '%)</span>' +
        '</div>' +
        '<div class="track-progress-track">' +
          '<div class="track-progress-bar" style="width:' + stats.percentage + '%" role="progressbar" aria-valuenow="' + stats.percentage + '"></div>' +
        '</div>';
    }

    RoadmapRenderer.init('.roadmap-visualization');
    RoadmapRenderer.render(trackId);

    var projectsSection = document.querySelector('.roadmap-projects');
    if (projectsSection && track.projects) {
      projectsSection.innerHTML = '<h2 class="section-title">🚀 Suggested Projects</h2>' +
        '<div class="projects-grid">' +
        track.projects.map(function (p) {
          return '<div class="project-card fade-in">' +
            '<div class="project-difficulty" style="background:' + RoadmapUtils.getDifficultyColor(p.difficulty.toLowerCase()) + '20; color:' + RoadmapUtils.getDifficultyColor(p.difficulty.toLowerCase()) + '">' +
              p.difficulty +
            '</div>' +
            '<h3 class="project-title">' + p.title + '</h3>' +
            '<p class="project-desc">' + p.description + '</p>' +
          '</div>';
        }).join('') +
        '</div>';
    }
  }

  function initDashboardPage() {
    renderDashboardOverview();
    renderActiveRoadmaps();
    renderCompletedTopics();
    renderNextSuggestions();
    renderStats();
    renderBookmarks();
    initDashboardSearch();
  }

  function renderDashboardOverview() {
    var stats = ProgressManager.getOverallStats();
    var streak = ProgressManager.getLearningStreak();

    var el = document.querySelector('.dashboard-overview');
    if (!el) return;

    el.innerHTML =
      '<div class="overview-card overview-main">' +
        '<div class="overview-icon">📊</div>' +
        '<div class="overview-info">' +
          '<h3>Overall Progress</h3>' +
          '<div class="overview-progress">' +
            '<div class="overview-progress-track">' +
              '<div class="overall-progress-bar" style="width:' + stats.overallPercentage + '%"></div>' +
            '</div>' +
            '<span class="overall-progress-text">' + stats.overallPercentage + '% Complete</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="overview-card">' +
        '<div class="overview-icon">✅</div>' +
        '<div class="overview-info">' +
          '<h3>Completed</h3>' +
          '<p class="overview-number completed-count">' + stats.totalCompleted + '</p>' +
          '<p>out of <span class="total-count">' + stats.totalNodes + '</span> topics</p>' +
        '</div>' +
      '</div>' +
      '<div class="overview-card">' +
        '<div class="overview-icon">🔥</div>' +
        '<div class="overview-info">' +
          '<h3>Learning Streak</h3>' +
          '<p class="overview-number">' + streak.current + '</p>' +
          '<p>days (best: ' + streak.longest + ')</p>' +
        '</div>' +
      '</div>' +
      '<div class="overview-card">' +
        '<div class="overview-icon">📚</div>' +
        '<div class="overview-info">' +
          '<h3>Roadmaps</h3>' +
          '<p class="overview-number">' + stats.totalRoadmaps + '</p>' +
          '<p>available tracks</p>' +
        '</div>' +
      '</div>';
  }

  function renderActiveRoadmaps() {
    var container = document.querySelector('.active-roadmaps');
    if (!container) return;
    var roadmaps = RoadmapData.getAll();

    var html = '<h2 class="section-title">📖 Your Roadmaps</h2><div class="active-roadmaps-grid">';

    roadmaps.forEach(function (track) {
      var stats = ProgressManager.getTrackStats(track.id);
      html +=
        '<a href="roadmap.html?track=' + track.id + '" class="active-roadmap-card">' +
          '<div class="active-roadmap-header" style="background:' + track.gradient + '">' +
            '<span class="active-roadmap-icon">' + (track.icon || '📚') + '</span>' +
            '<h3>' + track.name + '</h3>' +
          '</div>' +
          '<div class="active-roadmap-body">' +
            '<div class="active-roadmap-progress">' +
              '<div class="active-roadmap-bar">' +
                '<div class="active-roadmap-fill" style="width:' + stats.percentage + '%"></div>' +
              '</div>' +
              '<span>' + stats.percentage + '%</span>' +
            '</div>' +
            '<p>' + stats.completed + '/' + stats.total + ' topics completed</p>' +
          '</div>' +
        '</a>';
    });

    html += '</div>';
    container.innerHTML = html;
  }

  function renderCompletedTopics() {
    var container = document.querySelector('.completed-topics');
    if (!container) return;

    var roadmaps = RoadmapData.getAll();
    var allCompleted = [];

    roadmaps.forEach(function (track) {
      var completed = ProgressManager.getCompletedInTrack(track.id);
      completed.forEach(function (node) {
        allCompleted.push({
          trackId: track.id,
          trackName: track.name,
          trackColor: track.color,
          node: node
        });
      });
    });

    if (allCompleted.length === 0) {
      container.innerHTML =
        '<h2 class="section-title">✅ Completed Topics</h2>' +
        '<div class="empty-state">' +
          '<div class="empty-icon">🎯</div>' +
          '<h3>No topics completed yet</h3>' +
          '<p>Start learning and mark topics as completed to track your progress!</p>' +
          '<a href="roadmap.html" class="empty-btn">Start Learning →</a>' +
        '</div>';
      return;
    }

    var html = '<h2 class="section-title">✅ Completed Topics (' + allCompleted.length + ')</h2><div class="completed-list">';
    allCompleted.forEach(function (item) {
      html +=
        '<div class="completed-item">' +
          '<div class="completed-check">✓</div>' +
          '<div class="completed-info">' +
            '<span class="completed-title">' + item.node.title + '</span>' +
            '<span class="completed-track" style="color:' + item.trackColor + '">' + item.trackName + '</span>' +
          '</div>' +
        '</div>';
    });
    html += '</div>';
    container.innerHTML = html;
  }

  function renderNextSuggestions() {
    var container = document.querySelector('.next-suggestions');
    if (!container) return;

    var roadmaps = RoadmapData.getAll();
    var html = '<h2 class="section-title">🎯 Next Suggested Topics</h2><div class="suggestions-list">';

    roadmaps.forEach(function (track) {
      var next = ProgressManager.getNextSuggested(track.id);
      if (next) {
        var diffColor = RoadmapUtils.getDifficultyColor(next.difficulty);
        html +=
          '<a href="roadmap.html?track=' + track.id + '&node=' + next.id + '" class="suggestion-item">' +
            '<div class="suggestion-icon" style="background:' + track.color + '20; color:' + track.color + '">' +
              (track.icon || '📚') +
            '</div>' +
            '<div class="suggestion-info">' +
              '<span class="suggestion-title">' + next.title + '</span>' +
              '<span class="suggestion-track">' + track.name + '</span>' +
              '<span class="suggestion-difficulty" style="color:' + diffColor + '">' +
                RoadmapUtils.getDifficultyLabel(next.difficulty) +
                ' · ' + next.time +
              '</span>' +
            '</div>' +
            '<span class="suggestion-arrow">→</span>' +
          '</a>';
      }
    });

    html += '</div>';
    container.innerHTML = html;
  }

  function renderStats() {
    var container = document.querySelector('.learning-stats');
    if (!container) return;

    var overall = ProgressManager.getOverallStats();
    var streak = ProgressManager.getLearningStreak();
    var now = new Date();

    container.innerHTML =
      '<h2 class="section-title">📈 Learning Statistics</h2>' +
      '<div class="stats-grid">' +
        '<div class="stat-card">' +
          '<div class="stat-value">' + overall.overallPercentage + '%</div>' +
          '<div class="stat-label">Overall Progress</div>' +
          '<div class="stat-bar"><div class="stat-fill" style="width:' + overall.overallPercentage + '%"></div></div>' +
        '</div>' +
        '<div class="stat-card">' +
          '<div class="stat-value">' + overall.totalCompleted + '</div>' +
          '<div class="stat-label">Topics Completed</div>' +
        '</div>' +
        '<div class="stat-card">' +
          '<div class="stat-value">' + streak.current + '</div>' +
          '<div class="stat-label">Day Streak</div>' +
        '</div>' +
        '<div class="stat-card">' +
          '<div class="stat-value">' + overall.totalNodes + '</div>' +
          '<div class="stat-label">Total Topics</div>' +
        '</div>' +
      '</div>';
  }

  function renderBookmarks() {
    var container = document.querySelector('.dashboard-bookmarks');
    if (!container) return;

    var bookmarks = BookmarkManager.getAll();
    if (bookmarks.length === 0) {
      container.innerHTML =
        '<h2 class="section-title">🔖 Bookmarks</h2>' +
        '<div class="empty-state">' +
          '<div class="empty-icon">🔖</div>' +
          '<h3>No bookmarks yet</h3>' +
          '<p>Bookmark topics while exploring roadmaps for quick access!</p>' +
        '</div>';
      return;
    }

    var html = '<h2 class="section-title">🔖 Bookmarks (' + bookmarks.length + ')</h2><div class="bookmarks-list">';
    bookmarks.forEach(function (bm) {
      html +=
        '<div class="bookmark-item" data-track="' + bm.trackId + '" data-node="' + bm.nodeId + '">' +
          '<div class="bookmark-icon">🔖</div>' +
          '<div class="bookmark-info">' +
            '<span class="bookmark-title">' + bm.nodeTitle + '</span>' +
            '<span class="bookmark-track">' + bm.trackName + '</span>' +
          '</div>' +
          '<button class="bookmark-remove" data-track="' + bm.trackId + '" data-node="' + bm.nodeId + '">✕</button>' +
        '</div>';
    });
    html += '</div>';
    container.innerHTML = html;

    container.querySelectorAll('.bookmark-item').forEach(function (item) {
      item.addEventListener('click', function (e) {
        if (e.target.classList.contains('bookmark-remove')) return;
        var trackId = this.dataset.track;
        var nodeId = this.dataset.node;
        window.location.href = 'roadmap.html?track=' + trackId + '&node=' + nodeId;
      });
    });

    container.querySelectorAll('.bookmark-remove').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var trackId = this.dataset.track;
        var nodeId = this.dataset.node;
        BookmarkManager.remove(trackId, nodeId);
        var item = this.closest('.bookmark-item');
        if (item) {
          item.style.transform = 'translateX(100px)';
          item.style.opacity = '0';
          setTimeout(function () { item.remove(); }, 300);
        }
      });
    });
  }

  function initDashboardSearch() {
    var input = document.querySelector('.dashboard-search input');
    var dropdown = document.querySelector('.dashboard-search .search-dropdown');
    if (input && dropdown) {
      SearchEngine.initSearchInput('.dashboard-search input', '.dashboard-search .search-dropdown');
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    init: init,
    renderTrackView: renderTrackView
  };
})();
