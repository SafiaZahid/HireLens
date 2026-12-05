const User = require("../models/User");
const Application = require("../models/Application");
const { removeFile } = require("./storage");

/** A resume file may be shared by a profile and by past applications, so only delete it when nothing uses it. */
const deleteIfUnreferenced = async (fileId, { ignoreUser } = {}) => {
  if (!fileId) return;
  const [apps, users] = await Promise.all([
    Application.countDocuments({ resumeFileId: fileId }),
    User.countDocuments({
      ...(ignoreUser ? { _id: { $ne: ignoreUser } } : {}),
      $or: [{ resumeFileId: fileId }, { profileImageFileId: fileId }, { companyLogoFileId: fileId }],
    }),
  ]);
  if (!apps && !users) await removeFile(fileId);
};

module.exports = { deleteIfUnreferenced };
