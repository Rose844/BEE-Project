const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const multer = require("multer");
const AppError = require("../utils/AppError");
const { MAX_AVATAR_BYTES } = require("../config/constants");

const AVATAR_DIR = path.join(__dirname, "../uploads/avatars");
fs.mkdirSync(AVATAR_DIR, { recursive: true });

const EXT_BY_MIME = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

// storage: WHERE and under WHAT NAME the file is written.
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, AVATAR_DIR),
  filename: (req, file, cb) => {
    // Never trust file.originalname. Build a unique name ourselves.
    const unique = `${req.user.id}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
    cb(null, unique + EXT_BY_MIME[file.mimetype]);
  },
});

// fileFilter: accept or reject BEFORE the file is saved.
const fileFilter = (req, file, cb) => {
  if (!EXT_BY_MIME[file.mimetype]) {
    return cb(new AppError("Only JPEG, JPG, PNG or WebP images are allowed.", 400));
  }
  cb(null, true);
};

const uploadAvatar = multer({ storage, fileFilter, limits: { fileSize: MAX_AVATAR_BYTES, files: 1 } }).single("profilePicture");

// Second line of defence: check the real file signature ("magic bytes"),
// because the browser-provided mimetype can be faked.
function hasImageSignature(filePath) {
  const fd = fs.openSync(filePath, "r");
  const buf = Buffer.alloc(12);
  fs.readSync(fd, buf, 0, 12, 0);
  fs.closeSync(fd);
  const jpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const png = buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp = buf.slice(0, 4).toString() === "RIFF" && buf.slice(8, 12).toString() === "WEBP";
  return jpeg || png || webp;
}

function deleteUploadedFile(publicPath) {
  if (!publicPath || !publicPath.startsWith("/uploads/avatars/")) return;
  fs.unlink(path.join(AVATAR_DIR, path.basename(publicPath)), () => {});
}

module.exports = { uploadAvatar, hasImageSignature, deleteUploadedFile };
