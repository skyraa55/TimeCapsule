const ActivityLog = require('../models/ActivityLog');

// Activity logging must never break the main request.
exports.log = async (owner, action, item, meta) => {
  try {
    await ActivityLog.create({
      owner,
      action,
      item: item ? item._id : null,
      itemTitle: item ? item.title : undefined,
      category: item ? item.category : null,
      meta,
    });
  } catch (err) {
    console.error('Activity log failed:', err.message);
  }
};
