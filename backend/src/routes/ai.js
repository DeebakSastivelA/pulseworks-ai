import { Router } from "express"
import { analyzeContent } from "../ai/gemini-test.js";
import Task from "../models/Task.js";
import wsUserMap from "../models/wsUserMap.js";


const router= Router()

router.post("/analyse",async(req,res)=>{
    const content=req.body.content;
    console.log("The message body is :",req.body)
    if(!content ||content.trim()===""){
        return res.status(400).json({message:"Content is required"})
    }
    const result=await analyzeContent(content);
    res.json({message: "Analyze content", result});

})

router.post("/analyse/:taskId", async (req, res) => {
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

    const userPrompt =
      typeof req.body.prompt === "string" ? req.body.prompt.trim() : "";
    const taskDetails = `Title: ${task.title}\nDescription: ${
      task.description || "No description provided."
    }\nStatus: ${task.status}\nOwner: ${task.owner}`;
    const analysisPrompt = userPrompt
      ? `Analyze this task according to the user's request. Use the task details as context.\n\nTask details:\n${taskDetails}\n\nUser's request:\n${userPrompt}`
      : `Analyze this task based on its description and provide a useful summary and insights.\n\nTask details:\n${taskDetails}`;

    const result = await analyzeContent(analysisPrompt);
    return res.json({
      message: "Task analyzed.",
      description: task.description,
      result,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid task ID." });
    }

    console.error("Task AI analysis failed:", error);
    return res.status(502).json({
      message: "Unable to generate an AI report. Please try again.",
    });
  }
});

export default router;