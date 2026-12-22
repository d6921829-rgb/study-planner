
import express from "express";
import StudySession from "../models/StudySession.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// All study routes require login
router.use(authMiddleware);

// 1. ADD STUDY SESSION
router.post("/add", async (req, res) => {
  try {
    const session = await StudySession.create({
      ...req.body,
      user: req.userId
    });

    res.status(201).json({
      message: "Study session added successfully",
      session
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to add study session",
      error: error.message
    });
  }
});

// 2. GET ALL STUDY SESSIONS FOR LOGGED-IN USER
router.get("/", async (req, res) => {
  try {
    const sessions = await StudySession.find({
      user: req.userId
    }).sort({ studyDate: 1 });

    res.status(200).json(sessions);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch study sessions",
      error: error.message
    });
  }
});

// 3. UPDATE STUDY SESSION
router.put("/:id", async (req, res) => {
  try {
    const session = await StudySession.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.userId
      },
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    if (!session) {
      return res.status(404).json({
        message: "Study session not found"
      });
    }

    res.status(200).json({
      message: "Study session updated successfully",
      session
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update study session",
      error: error.message
    });
  }
});

// 4. DELETE STUDY SESSION
router.delete("/:id", async (req, res) => {
  try {
    const session = await StudySession.findOneAndDelete({
      _id: req.params.id,
      user: req.userId
    });

    if (!session) {
      return res.status(404).json({
        message: "Study session not found"
      });
    }

    res.status(200).json({
      message: "Study session deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete study session",
      error: error.message
    });
  }
});

export default router;

