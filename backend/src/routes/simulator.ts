import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { simulateNextBall } from "../services/simulator/simulatorService.js";
import { matchIdSchema } from "../validators/common.js";

const router = Router();

router.post(
  "/:id/simulate",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const matchIdParsed = matchIdSchema.safeParse(req.params.id);
    if (!matchIdParsed.success) {
      res.status(400).json({ error: "Invalid match id" });
      return;
    }
    const ball = await simulateNextBall(matchIdParsed.data);
    res.status(201).json({ ball });
  })
);

export default router;
