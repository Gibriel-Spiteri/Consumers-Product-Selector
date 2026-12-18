import { Router, type IRouter } from "express";
import healthRouter from "./health";
import categoriesRouter from "./categories";
import netsuiteRouter from "./netsuite";
import estimatesRouter from "./estimates";
import estimateHandoffRouter from "./estimateHandoff"; // 2026-11-11: new estimate through NetSuite's Customer Search pop-up
import sorsRouter from "./sors";
import pushTargetsRouter from "./pushTargets";
import specialOrdersRouter from "./specialOrders";
import authRouter from "./auth";
import adminRouter from "./admin";
import imageProxyRouter from "./imageProxy";
import analyticsRouter from "./analytics";
import storageRouter from "./storage";
import productImagesRouter from "./productImages";
import quoteHelperRouter from "./quoteHelper";
import issuesRouter from "./issues";
import vendorPriceRouter from "./vendorPrice"; // 11/6: Richelieu prices for QuickAdd
import smartAddSitesRouter from "./smartAddSites"; // 12/18: Admin > SmartAdd Sites

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(categoriesRouter);
router.use(netsuiteRouter);
router.use(issuesRouter);
// Before estimatesRouter, so /estimates/handoff is answered here (it checks the sign-in itself).
router.use(estimateHandoffRouter);
router.use(estimatesRouter);
router.use(sorsRouter); // 2026-11-09: push Quote List items onto a Sales Order Revision
router.use(pushTargetsRouter); // 2026-11-13: the Quote List's one search box (Push to redesign, variant B)
router.use(specialOrdersRouter);
router.use(adminRouter);
router.use(imageProxyRouter);
router.use(analyticsRouter);
router.use(storageRouter);
router.use(productImagesRouter);
router.use(quoteHelperRouter);
router.use(vendorPriceRouter);
router.use(smartAddSitesRouter);

export default router;
