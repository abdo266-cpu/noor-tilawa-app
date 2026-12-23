var exec = require('cordova/exec');

/**
 * جسر JS للإشعار الأصلية (Media Style) وأزرار شاشة القفل.
 * onAction يُستدعى برسالة { action: 'play' | 'pause' | 'stop' | 'next' | 'prev' }
 */
module.exports = {
  init: function (onAction) {
    exec(onAction || function () {}, function () {}, 'NoorMedia', 'init', []);
  },
  update: function (options) {
    exec(null, function () {}, 'NoorMedia', 'update', [options || {}]);
  },
  stop: function () {
    exec(null, function () {}, 'NoorMedia', 'stop', []);
  },
  ensurePermission: function (cb) {
    exec(cb || function () {}, function () {}, 'NoorMedia', 'permission', []);
  }
};
