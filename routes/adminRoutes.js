const express = require("express");
const Item = require("../models/Item");
const Claim = require("../models/Claim");
const User = require("../models/User");
const { protect, roles } = require("../middleware/auth");

const router = express.Router();

router.get("/dashboard", protect, roles("admin", "moderator"), async (req, res) => {
  const [users, totalItems, pendingItems, approvedItems, totalClaims, pendingClaims] = await Promise.all([
    User.countDocuments(),
    Item.countDocuments(),
    Item.countDocuments({ status: "pending" }),
    Item.countDocuments({ status: "approved" }),
    Claim.countDocuments(),
    Claim.countDocuments({ status: "pending" })
  ]);

  res.json({ users, totalItems, pendingItems, approvedItems, totalClaims, pendingClaims });
});

router.get("/items", protect, roles("admin", "moderator"), async (req, res) => {
  const items = await Item.find()
    .populate("reportedBy", "name email")
    .sort({ createdAt: -1 });
  res.json(items);
});

router.patch("/items/:id/status", protect, roles("admin", "moderator"), async (req, res) => {
  const { status } = req.body;
  if (!["approved", "rejected", "resolved"].includes(status)) {
    return res.status(400).json({ message: "Invalid status" });
  }

  const item = await Item.findById(req.params.id);
  if (!item) return res.status(404).json({ message: "Item not found" });

  item.status = status;
  if (status === "resolved") item.resolvedAt = new Date();
  await item.save();

  res.json({ message: `Item marked ${status}`, item });
});

router.get("/claims", protect, roles("admin", "moderator"), async (req, res) => {
  const claims = await Claim.find()
    .populate("item", "title type status")
    .populate("claimant", "name email")
    .sort({ createdAt: -1 });

  res.json(claims);
});

router.patch("/claims/:id/status", protect, roles("admin", "moderator"), async (req, res) => {
  const { status } = req.body;
  if (!["approved", "rejected"].includes(status)) {
    return res.status(400).json({ message: "Invalid claim status" });
  }

  const claim = await Claim.findById(req.params.id).populate("item");
  if (!claim) return res.status(404).json({ message: "Claim not found" });

  claim.status = status;
  claim.reviewedBy = req.user._id;
  claim.reviewedAt = new Date();
  await claim.save();

  if (status === "approved") {
    await Item.findByIdAndUpdate(claim.item._id, {
      status: "claimed",
      resolvedAt: new Date()
    });
  }

  res.json({ message: `Claim ${status}`, claim });
});

router.delete("/items/:id", protect, roles("admin"), async (req, res) => {
  await Claim.deleteMany({ item: req.params.id });
  const result = await Item.findByIdAndDelete(req.params.id);
  if (!result) return res.status(404).json({ message: "Item not found" });
  res.json({ message: "Fraudulent/duplicate item removed" });
});

module.exports = router;
