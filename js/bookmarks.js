var BookmarkManager = (function () {
  var STORAGE_KEY = 'bookmarks';
  var bookmarks = {};

  function init() {
    bookmarks = RoadmapUtils.loadFromStorage(STORAGE_KEY, {});
  }

  function toggleBookmark(trackId, nodeId) {
    var key = trackId + '::' + nodeId;
    if (bookmarks[key]) {
      delete bookmarks[key];
      RoadmapUtils.saveToStorage(STORAGE_KEY, bookmarks);
      notifyChange();
      return false;
    } else {
      var track = RoadmapData.getById(trackId);
      var node = null;
      if (track) {
        for (var i = 0; i < track.nodes.length; i++) {
          if (track.nodes[i].id === nodeId) {
            node = track.nodes[i];
            break;
          }
        }
      }
      bookmarks[key] = {
        trackId: trackId,
        nodeId: nodeId,
        trackName: track ? track.name : trackId,
        nodeTitle: node ? node.title : nodeId,
        addedAt: new Date().toISOString()
      };
      RoadmapUtils.saveToStorage(STORAGE_KEY, bookmarks);
      notifyChange();
      return true;
    }
  }

  function isBookmarked(trackId, nodeId) {
    var key = trackId + '::' + nodeId;
    return !!bookmarks[key];
  }

  function getAll() {
    var result = [];
    for (var key in bookmarks) {
      if (bookmarks.hasOwnProperty(key)) {
        result.push(bookmarks[key]);
      }
    }
    result.sort(function (a, b) {
      return new Date(b.addedAt) - new Date(a.addedAt);
    });
    return result;
  }

  function getByTrack(trackId) {
    var result = [];
    for (var key in bookmarks) {
      if (bookmarks.hasOwnProperty(key) && bookmarks[key].trackId === trackId) {
        result.push(bookmarks[key]);
      }
    }
    return result;
  }

  function removeBookmark(trackId, nodeId) {
    var key = trackId + '::' + nodeId;
    if (bookmarks[key]) {
      delete bookmarks[key];
      RoadmapUtils.saveToStorage(STORAGE_KEY, bookmarks);
      notifyChange();
      return true;
    }
    return false;
  }

  function clearAll() {
    bookmarks = {};
    RoadmapUtils.saveToStorage(STORAGE_KEY, bookmarks);
    notifyChange();
  }

  var listeners = [];

  function onChange(callback) {
    listeners.push(callback);
  }

  function notifyChange() {
    var all = getAll();
    listeners.forEach(function (cb) {
      try { cb(all); } catch (e) {}
    });
  }

  function getCount() {
    return Object.keys(bookmarks).length;
  }

  return {
    init: init,
    toggle: toggleBookmark,
    isBookmarked: isBookmarked,
    getAll: getAll,
    getByTrack: getByTrack,
    remove: removeBookmark,
    clearAll: clearAll,
    onChange: onChange,
    getCount: getCount
  };
})();
