const Notification = require("../models/Notification");

// A notification must never break the action that triggered it, so failures are only logged.
const notify = async (user, data) => {
  try {
    await Notification.create({ user, ...data });
  } catch (err) {
    console.warn("Could not create notification:", err.message);
  }
};

module.exports = { notify };
