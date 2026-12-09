import { Router } from "express";
import multer from "multer";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import Attachment from "../models/Attachment.js";
import Task from "../models/Task.js";
import wsUserMap from "../models/wsUserMap.js";

const router = Router({ mergeParams: true });
const maxFileSize = 10 * 1024 * 1024;
const allowedImageTypes = new Set([
  "image/avif",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxFileSize },
  fileFilter: (req, file, callback) => {
    if (!allowedImageTypes.has(file.mimetype)) {
      return callback(new Error("Only JPEG, PNG, GIF, WebP, and AVIF images are allowed."));
    }

    return callback(null, true);
  },
});

const cloudinaryCloudName =
  process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUNDINARY_CLOUD_NAME;
const cloudinaryApiKey =
  process.env.CLOUDINARY_API_KEY || process.env.CLOUNDINARY_KEY;
const cloudinaryApiSecret =
  process.env.CLOUDINARY_API_SECRET || process.env.CLOUNDINARY_API_SRCRET;
const cloudinaryConfigured = Boolean(
  cloudinaryCloudName && cloudinaryApiKey && cloudinaryApiSecret
);

if (cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: cloudinaryCloudName,
    api_key: cloudinaryApiKey,
    api_secret: cloudinaryApiSecret,
    secure: true,
  });
}

const uploadImage = (file) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "pulseworks/attachments", resource_type: "image" },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        return resolve(result);
      }
    );

    stream.end(file.buffer);
  });

router.use(async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.taskId)) {
    return res.status(400).json({ message: "Invalid task ID." });
  }

  try {
    const task = await Task.findById(req.params.taskId);

    if (!task) {
      return res.status(404).json({ message: "Task not found." });
    }
    if (task.userId.toString() !== req.user.userId) {
      if (!task.workspaceId) return res.status(404).json({ message: "Task not found." });
      const membership = await wsUserMap.exists({
        userId: req.user.userId,
        workspaceId: task.workspaceId,
      });
      if (!membership) return res.status(404).json({ message: "Task not found." });
    }

    return next();
  } catch (error) {
    console.error("Unable to verify attachment task:", error);
    return res.status(500).json({ message: "Unable to access task attachments." });
  }
});

router.get("/", async (req, res) => {
  try {
    const attachments = await Attachment.find({
      userId: req.user.userId,
      taskId: req.params.taskId,
    }).sort({ createdAt: -1 });

    return res.json(attachments);
  } catch (error) {
    console.error("Unable to load attachments:", error);
    return res.status(500).json({ message: "Unable to load attachments." });
  }
});

router.post(
  "/",
  (req, res, next) => {
    if (!cloudinaryConfigured) {
      return res.status(503).json({
        message: "Cloudinary is not configured. Check the backend environment variables.",
      });
    }

    return upload.single("image")(req, res, (error) => {
      if (error) {
        const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        const message =
          error.code === "LIMIT_FILE_SIZE"
            ? "Images must be 10 MB or smaller."
            : error.message;
        return res.status(status).json({ message });
      }

      return next();
    });
  },
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "Choose an image to upload." });
    }

    let uploadedAsset;

    try {
      uploadedAsset = await uploadImage(req.file);
      const attachment = await Attachment.create({
        userId: req.user.userId,
        taskId: req.params.taskId,
        originalName: req.file.originalname,
        url: uploadedAsset.secure_url,
        publicId: uploadedAsset.public_id,
        format: uploadedAsset.format,
        bytes: uploadedAsset.bytes,
      });

      return res.status(201).json(attachment);
    } catch (error) {
      if (uploadedAsset?.public_id) {
        try {
          await cloudinary.uploader.destroy(uploadedAsset.public_id, {
            resource_type: "image",
          });
        } catch (cleanupError) {
          console.error("Unable to clean up an unrecorded Cloudinary image:", cleanupError);
        }
      }

      console.error("Unable to upload attachment:", error);
      return res.status(500).json({ message: "Unable to upload the image." });
    }
  }
);

router.delete("/:id", async (req, res) => {
  if (!cloudinaryConfigured) {
    return res.status(503).json({
      message: "Cloudinary is not configured. Check the backend environment variables.",
    });
  }

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid attachment ID." });
  }

  try {
    const attachment = await Attachment.findOne({
      _id: req.params.id,
      userId: req.user.userId,
      taskId: req.params.taskId,
    });

    if (!attachment) {
      return res.status(404).json({ message: "Attachment not found." });
    }

    const deletion = await cloudinary.uploader.destroy(attachment.publicId, {
      resource_type: "image",
    });

    if (!["ok", "not found"].includes(deletion.result)) {
      console.error("Cloudinary did not delete the attachment:", deletion);
      return res.status(502).json({ message: "Unable to delete the image." });
    }

    await attachment.deleteOne();
    return res.json({ message: "Attachment deleted." });
  } catch (error) {
    console.error("Unable to delete attachment:", error);
    return res.status(500).json({ message: "Unable to delete the image." });
  }
});

export default router;
