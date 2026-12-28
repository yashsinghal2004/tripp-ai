import { Router } from "express";
import { isAuth } from "../middleware/isAuth.js";
import { getTransactionHistory } from "../controllers/coin.controller.js";

const coinRouter = Router();

coinRouter.get("/history", isAuth, getTransactionHistory);

export default coinRouter;