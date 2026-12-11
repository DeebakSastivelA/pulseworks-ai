
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import "dotenv/config";
import express from "express";
import http from "http";
import { Server } from "socket.io";
import taskRouter from './routes/tasks.js';
import mongoose from "mongoose";
import userRouter from "./routes/users.js";
import authRouter from "./routes/auth.js";
import cors from "cors";
import aiRouter from "./routes/ai.js";
import attachmentRouter from "./routes/attachments.js";
import requireAuth from "./middleware/auth.js";
import jwt from "jsonwebtoken";
import Workspace from "./models/Workspace.js";
import wsUserMap from "./models/wsUserMap.js";
import User from "./models/User.js";
import morgan from "morgan";
import logger from "./config/logger.js";

// Allowed frontend origins
const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://pulseworks-ai-vercel.app",
  ...(process.env.CLIENT_URL
    ? [process.env.CLIENT_URL.replace(/\/$/, "")]
    : []),
];
const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error(`CORS blocked origin: ${origin}`));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
};

const app = express();

app.use(cors(corsOptions));
app.options("/{*splat}", cors(corsOptions));
app.use(express.json());

// Middleware
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    console.log("Internal API");
  }

  console.log("Received Request:", req.method, req.path);
  next();
});

app.get("/api/health", (req, res) => {
  res.json({
    application: "PulseWorks AI",
    status: "running"
  });
});

app.use('/api/tasks/:taskId/attachments', requireAuth, attachmentRouter);
app.use('/api/tasks', requireAuth, taskRouter);
app.use('/api/ai', requireAuth, aiRouter);
app.use('/api/auth', authRouter);
app.use('/api/user', userRouter);
app.use('/api/users', requireAuth, userRouter);

app.use(morgan("combined", {
  stream: {
    write: (message) => {
      logger.http(message.trim());
    }
  }
}));

const workSpaceRouter = express.Router();

workSpaceRouter.get("/", async (req, res) => {
  try {
    const memberships = await wsUserMap.find({ userId: req.user.userId });
    const workspaceIds = memberships.map(({ workspaceId }) => workspaceId);

    const workspaces = await Workspace.find({
      _id: { $in: workspaceIds }
    }).sort({ createdAt: -1 });

    const result = await Promise.all(workspaces.map(async (workspace) => {
      const members = await wsUserMap.find({
        workspaceId: workspace._id
      }).populate("userId", "name email role");

      const membership = memberships.find(
        (item) => item.workspaceId.toString() === workspace._id.toString()
      );

      return {
        ...workspace.toObject(),
        role: membership?.role ?? (
          workspace.userId.toString() === req.user.userId
            ? "Admin"
            : "Member"
        ),
        members: members.map((item) => ({
          _id: item.userId?._id,
          name: item.userId?.name,
          email: item.userId?.email,
          role: item.userId?._id?.toString() === workspace.userId.toString()
            ? "admin"
            : "member",
        })),
      };
    }));

    return res.json(result);

  } catch (error) {
    console.error("Unable to load workspaces:", error);

    return res.status(500).json({
      message: "Unable to load workspaces."
    });
  }
});

workSpaceRouter.post("/", async (req, res) => {
  const workspaceName = req.body?.workspaceName?.trim();

  if (!workspaceName) {
    return res.status(400).json({
      message: "Workspace name is required."
    });
  }

  try {
    const workspace = await Workspace.create({
      workspaceName,
      userId: req.user.userId,
      role: "Admin",
    });

    await wsUserMap.create({
      userId: req.user.userId,
      workspaceId: workspace._id,
      role: "Admin",
    });

    return res.status(201).json(workspace);

  } catch (error) {
    return res.status(400).json({
      message: error.message || "Unable to create workspace."
    });
  }
});

workSpaceRouter.post("/:id/members", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid workspace."
      });
    }

    const workspace = await Workspace.findById(req.params.id);

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found."
      });
    }

    if (workspace.userId.toString() !== req.user.userId) {
      return res.status(403).json({
        message: "Only the workspace admin can add members."
      });
    }

    const emailInput = req.body?.email;

    if (emailInput !== undefined && typeof emailInput !== "string") {
      return res.status(400).json({
        message: "Enter a valid email address."
      });
    }

    const email = typeof emailInput === "string"
      ? emailInput.trim().toLowerCase()
      : "";

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: "Enter a valid email address."
      });
    }

    if (!email && !req.body?.userId) {
      return res.status(400).json({
        message: "An email address is required."
      });
    }

    const user = email
      ? await User.findOne({ email })
      : await User.findById(req.body.userId);

    if (!user) {
      return res.status(404).json({
        message: email
          ? "No account found with this email address. Ask them to create an account first."
          : "User not found.",
      });
    }

    const existingMembership = await wsUserMap.exists({
      userId: user._id,
      workspaceId: workspace._id,
    });

    if (existingMembership) {
      return res.status(409).json({
        message: "This user is already a workspace member."
      });
    }

    await wsUserMap.create({
      userId: user._id,
      workspaceId: workspace._id,
      role: "Member",
    });

    const memberCount = await wsUserMap.countDocuments({
      workspaceId: workspace._id
    });

    const io = app.get("io");

    io?.to(`workspace:${workspace._id}`).emit("workspace:updated", {
      workspaceId: workspace._id
    });

    io?.to(`user:${user._id}`).emit("workspace:invited", {
      workspaceId: workspace._id
    });

    return res.status(201).json({
      message: "Member added.",
      memberCount
    });

  } catch (error) {
    console.error("Unable to add workspace member:", error);

    return res.status(400).json({
      message: "Unable to add workspace member."
    });
  }
});

app.use("/api/workspaces", requireAuth, workSpaceRouter);
app.use("/api/workSpace", requireAuth, workSpaceRouter);

app.get("/", (req, res) => {
  res.json({
    Name: "Arun",
  });
});

// MongoDB connection
mongoose.connect(process.env.MONGO_URL)
  .then(() => {
    console.log("MongoDB connected");

    const httpServer = http.createServer(app);

    // Socket.IO CORS configuration
    const io = new Server(httpServer, {
      cors: corsOptions,
    });

    app.set("io", io);

    // Socket.IO authentication
    io.use((socket, next) => {
      const token = socket.handshake.auth?.token;

      if (!token || !process.env.JWT_SECRET) {
        return next(new Error("Authentication required"));
      }

      try {
        socket.user = jwt.verify(token, process.env.JWT_SECRET);
        return next();
      } catch {
        return next(new Error("Invalid or expired token"));
      }
    });

    io.on("connection", async (socket) => {
      const memberships = await wsUserMap.find({
        userId: socket.user.userId
      });

      for (const membership of memberships) {
        socket.join(`workspace:${membership.workspaceId}`);
      }

      socket.join(`user:${socket.user.userId}`);

      socket.on("workspace:join", (workspaceId) => {
        wsUserMap.exists({
          userId: socket.user.userId,
          workspaceId
        }).then((allowed) => {
          if (allowed) {
            socket.join(`workspace:${workspaceId}`);
          }
        });
      });

      socket.on("disconnect", () => {});
    });

    // Render dynamic port
    const PORT = process.env.PORT || 3000;

    httpServer.listen(PORT, () => {
      console.log(`API and Socket.IO running on port ${PORT}`);
    });

  })
  .catch((error) => {
    console.error("Could not start the application:", error.message);
    process.exit(1);
  });
