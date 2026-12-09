import { Router } from "express";
import User from "../models/User.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const users = await User.find({}, "name email role").sort({ name: 1 });
    return res.json(users);
  } catch (error) {
    return res.status(500).json({ message: "Unable to load users." });
  }
});

export default router;
