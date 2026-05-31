var RoadmapUtils = (function () {
  function debounce(fn, delay) {
    var timer = null;
    return function () {
      var context = this;
      var args = arguments;
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(context, args);
      }, delay);
    };
  }

  function getElement(selector) {
    return document.querySelector(selector);
  }

  function getElements(selector) {
    return document.querySelectorAll(selector);
  }

  function createElement(tag, className, content) {
    var el = document.createElement(tag);
    if (className) {
      className.split(' ').forEach(function (c) {
        if (c.trim()) el.classList.add(c.trim());
      });
    }
    if (content !== undefined && content !== null) {
      el.innerHTML = content;
    }
    return el;
  }

  function saveToStorage(key, data) {
    try {
      localStorage.setItem('roadmap_' + key, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadFromStorage(key, fallback) {
    try {
      var data = localStorage.getItem('roadmap_' + key);
      return data ? JSON.parse(data) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function removeFromStorage(key) {
    try {
      localStorage.removeItem('roadmap_' + key);
      return true;
    } catch (e) {
      return false;
    }
  }

  function formatTime(hours) {
    if (hours < 1) return 'Less than 1 hour';
    if (hours === 1) return '1 hour';
    if (hours < 24) return hours + ' hours';
    var days = Math.round(hours / 8);
    if (days === 1) return '1 day';
    if (days < 30) return days + ' days';
    var months = Math.round(days / 30);
    if (months === 1) return '1 month';
    return months + ' months';
  }

  function parseTimeString(str) {
    if (!str) return 0;
    var match = str.match(/(\d+)/);
    return match ? parseInt(match[1]) : 0;
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  }

  function getReadingTime(text) {
    var words = text.split(/\s+/).length;
    return Math.max(1, Math.ceil(words / 200));
  }

  function animateElement(el, animation, duration) {
    el.classList.add(animation);
    setTimeout(function () {
      el.classList.remove(animation);
    }, duration || 400);
  }

  function scrollToElement(el, offset) {
    if (!el) return;
    var top = el.getBoundingClientRect().top + window.pageYOffset - (offset || 80);
    window.scrollTo({ top: top, behavior: 'smooth' });
  }

  function getDifficultyColor(difficulty) {
    var colors = {
      beginner: '#00b894',
      intermediate: '#fdcb6e',
      advanced: '#e17055'
    };
    return colors[difficulty] || '#6c5ce7';
  }

  function getDifficultyLabel(difficulty) {
    var labels = {
      beginner: 'Beginner',
      intermediate: 'Intermediate',
      advanced: 'Advanced'
    };
    return labels[difficulty] || 'Unknown';
  }

  function truncate(str, length) {
    if (!str) return '';
    if (str.length <= length) return str;
    return str.substring(0, length) + '...';
  }

  function slugify(str) {
    return str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function isElementInViewport(el) {
    var rect = el.getBoundingClientRect();
    return (
      rect.top <= (window.innerHeight || document.documentElement.clientHeight) &&
      rect.bottom >= 0
    );
  }

  function onVisible(el, callback) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          callback(el);
          observer.unobserve(el);
        }
      });
    }, { threshold: 0.1 });
    observer.observe(el);
    return observer;
  }

  return {
    debounce: debounce,
    getElement: getElement,
    getElements: getElements,
    createElement: createElement,
    saveToStorage: saveToStorage,
    loadFromStorage: loadFromStorage,
    removeFromStorage: removeFromStorage,
    formatTime: formatTime,
    parseTimeString: parseTimeString,
    generateId: generateId,
    getReadingTime: getReadingTime,
    animateElement: animateElement,
    scrollToElement: scrollToElement,
    getDifficultyColor: getDifficultyColor,
    getDifficultyLabel: getDifficultyLabel,
    truncate: truncate,
    slugify: slugify,
    isElementInViewport: isElementInViewport,
    onVisible: onVisible
  };
})();
