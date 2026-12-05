const Notification = require("../models/Notification");
const { asyncHandler, HttpError, toId } = require("../utils/helpers");

exports.list = asyncHandler(async (req, res) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);
  res.json({ success: true, notifications, unreadCount });
});

exports.read = asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: toId(req.params.id), user: req.user._id }, { isRead: true }, { new: true });
  if (!n) throw new HttpError(404, "Notification not found.");
  res.json({ success: true });
});

exports.readAll = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ success: true });
});
