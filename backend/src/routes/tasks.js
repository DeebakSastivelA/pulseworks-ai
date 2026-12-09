import { Router } from "express";
import Task from "../models/Task.js";
import mongoose from "mongoose";
import wsUserMap from "../models/wsUserMap.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const memberships = await wsUserMap.find({ userId: req.user.userId });
    const workspaceIds = memberships.map(({ workspaceId }) => workspaceId);
    const query = req.query.workspaceId
      ? { workspaceId: req.query.workspaceId }
      : { $or: [{ userId: req.user.userId }, { workspaceId: { $in: workspaceIds } }] };
    if (req.query.workspaceId) {
      const allowed = workspaceIds.some((id) => id.toString() === req.query.workspaceId);
      if (!allowed) return res.status(403).json({ message: "You are not a member of this workspace." });
    }
    return Task.find(query).sort({ createdAt: -1 })
    .then((result) => res.json(result))
    .catch((error) => {
      console.error("Unable to load tasks:", error);
      return res.status(500).json({ message: "Unable to load tasks." });
    });
  } catch (error) {
    console.error("Unable to load tasks:", error);
    return res.status(500).json({ message: "Unable to load tasks." });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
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
    return res.json(task);
  } catch (error) {
    return res.status(400).json({ message: "Unable to load task." });
  }
});

router.post("/", async (req, res) => {
  const { title, description = "", status = "todo", owner, workspaceId, taskVisibility = "Private" } = req.body ?? {};
  try {
    if (workspaceId) {
      if (!mongoose.isValidObjectId(workspaceId)) {
        return res.status(400).json({ message: "Invalid workspace." });
      }
      const membership = await wsUserMap.exists({
        userId: req.user.userId,
        workspaceId,
      });
      if (!membership) return res.status(403).json({ message: "You are not a member of this workspace." });
    }
    const task = await Task.create({
      title,
      description,
      status,
      owner,
      taskVisibility,
      workspaceId: workspaceId || undefined,
      userId: req.user.userId,
    });
    const io = req.app.get("io");
    if (workspaceId) io?.to(`workspace:${workspaceId}`).emit("task:created", task);
    io?.to(`user:${req.user.userId}`).emit("task:created", task);
    return res.status(201).json(task);
  } catch (error) {
    return res.status(400).json({
      message: error.message || "Unable to create task.",
    });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found." });
    if (task.userId.toString() !== req.user.userId) {
      if (!task.workspaceId) return res.status(404).json({ message: "Task not found." });
      const membership = await wsUserMap.exists({ userId: req.user.userId, workspaceId: task.workspaceId });
      if (!membership) return res.status(403).json({ message: "You cannot delete this task." });
    }
    await task.deleteOne();
    const io = req.app.get("io");
    if (task.workspaceId) io?.to(`workspace:${task.workspaceId}`).emit("task:deleted", { id: task._id.toString() });
    io?.to(`user:${req.user.userId}`).emit("task:deleted", { id: task._id.toString() });
    return res.json({ message: "Task deleted successfully.", id: task._id.toString() });
  } catch (error) {
    console.error("Unable to delete task:", error);
    return res.status(400).json({ message: "Unable to delete task." });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found." });
    if (task.userId.toString() !== req.user.userId) {
      if (!task.workspaceId) return res.status(404).json({ message: "Task not found." });
      const membership = await wsUserMap.exists({ userId: req.user.userId, workspaceId: task.workspaceId });
      if (!membership) return res.status(403).json({ message: "You cannot update this task." });
    }
    Object.assign(task, req.body ?? {});
    await task.save();
    const io = req.app.get("io");
    if (task.workspaceId) io?.to(`workspace:${task.workspaceId}`).emit("task:updated", task);
    io?.to(`user:${req.user.userId}`).emit("task:updated", task);
    return res.json({ message: "Task updated successfully.", task });
  } catch (error) {
    console.error("Unable to update task:", error);
    return res.status(400).json({
      message: error.message || "Unable to update task.",
    });
  }
});

export default router;