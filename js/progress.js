var ProgressManager = (function () {
  var STORAGE_KEY = 'progress';
  var STREAK_KEY = 'streak';
  var progressData = {};

  function init() {
    progressData = RoadmapUtils.loadFromStorage(STORAGE_KEY, {});
  }

  function getProgress(trackId, nodeId) {
    if (progressData[trackId] && progressData[trackId][nodeId]) {
      return progressData[trackId][nodeId].status;
    }
    return 'not-started';
  }

  function setProgress(trackId, nodeId, status) {
    if (!progressData[trackId]) progressData[trackId] = {};
    progressData[trackId][nodeId] = {
      status: status,
      updatedAt: new Date().toISOString()
    };
    RoadmapUtils.saveToStorage(STORAGE_KEY, progressData);
    updateStreak();
    notifyProgressChange();
  }

  function getTrackStats(trackId) {
    var track = RoadmapData.getById(trackId);
    if (!track) return { total: 0, completed: 0, learning: 0, notStarted: 0, percentage: 0 };

    var total = track.nodes.length;
    var completed = 0;
    var learning = 0;

    track.nodes.forEach(function (node) {
      var status = getProgress(trackId, node.id);
      if (status === 'completed') completed++;
      else if (status === 'learning') learning++;
    });

    return {
      total: total,
      completed: completed,
      learning: learning,
      notStarted: total - completed - learning,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0
    };
  }

  function getOverallStats() {
    var roadmaps = RoadmapData.getAll();
    var totalCompleted = 0;
    var totalNodes = 0;

    roadmaps.forEach(function (track) {
      totalNodes += track.nodes.length;
      var stats = getTrackStats(track.id);
      totalCompleted += stats.completed;
    });

    return {
      totalNodes: totalNodes,
      totalCompleted: totalCompleted,
      overallPercentage: totalNodes > 0 ? Math.round((totalCompleted / totalNodes) * 100) : 0,
      totalRoadmaps: roadmaps.length
    };
  }

  function getNextSuggested(trackId) {
    var track = RoadmapData.getById(trackId);
    if (!track) return null;

    for (var i = 0; i < track.nodes.length; i++) {
      var node = track.nodes[i];
      var status = getProgress(trackId, node.id);
      if (status === 'not-started' || status === 'learning') {
        var prereqsMet = true;
        if (node.prerequisites && node.prerequisites.length > 0) {
          for (var j = 0; j < node.prerequisites.length; j++) {
            var prereqStatus = getProgress(trackId, node.prerequisites[j]);
            if (prereqStatus !== 'completed') {
              prereqsMet = false;
              break;
            }
          }
        }
        if (prereqsMet) return node;
      }
    }
    return null;
  }

  function getCompletedInTrack(trackId) {
    var track = RoadmapData.getById(trackId);
    if (!track) return [];
    var completed = [];
    track.nodes.forEach(function (node) {
      if (getProgress(trackId, node.id) === 'completed') {
        completed.push(node);
      }
    });
    return completed;
  }

  function getLearningStreak() {
    var streak = RoadmapUtils.loadFromStorage(STREAK_KEY, {
      current: 0,
      longest: 0,
      lastDate: null
    });
    return streak;
  }

  function updateStreak() {
    var streak = getLearningStreak();
    var today = new Date().toDateString();

    if (streak.lastDate === today) return;

    var yesterday = new Date(Date.now() - 86400000).toDateString();

    if (streak.lastDate === yesterday) {
      streak.current += 1;
    } else if (streak.lastDate !== today) {
      streak.current = 1;
    }

    if (streak.current > streak.longest) {
      streak.longest = streak.current;
    }

    streak.lastDate = today;
    RoadmapUtils.saveToStorage(STREAK_KEY, streak);
  }

  function getEstimatedHoursRemaining(trackId) {
    var track = RoadmapData.getById(trackId);
    if (!track) return 0;
    var total = 0;
    track.nodes.forEach(function (node) {
      var status = getProgress(trackId, node.id);
      if (status !== 'completed') {
        total += RoadmapUtils.parseTimeString(node.time);
      }
    });
    return total;
  }

  var progressListeners = [];

  function onProgressChange(callback) {
    progressListeners.push(callback);
  }

  function notifyProgressChange() {
    var stats = getOverallStats();
    progressListeners.forEach(function (cb) {
      try { cb(stats); } catch (e) {}
    });
  }

  function resetTrack(trackId) {
    if (progressData[trackId]) {
      delete progressData[trackId];
      RoadmapUtils.saveToStorage(STORAGE_KEY, progressData);
      notifyProgressChange();
    }
  }

  function markAllComplete(trackId) {
    var track = RoadmapData.getById(trackId);
    if (!track) return;
    track.nodes.forEach(function (node) {
      setProgress(trackId, node.id, 'completed');
    });
  }

  return {
    init: init,
    get: getProgress,
    set: setProgress,
    getTrackStats: getTrackStats,
    getOverallStats: getOverallStats,
    getNextSuggested: getNextSuggested,
    getCompletedInTrack: getCompletedInTrack,
    getLearningStreak: getLearningStreak,
    getEstimatedHoursRemaining: getEstimatedHoursRemaining,
    onProgressChange: onProgressChange,
    resetTrack: resetTrack,
    markAllComplete: markAllComplete
  };
})();
