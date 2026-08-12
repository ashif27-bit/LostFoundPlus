const express = require("express");
const Claim = require("../models/Claim");
const Item = require("../models/Item");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.post("/:itemId", protect, async (req, res) => {
  try {
    const { proof } = req.body;
    if (!proof) return res.status(400).json({ message: "Ownership proof is required" });

    const item = await Item.findById(req.params.itemId);
    if (!item || item.status !== "approved") {
      return res.status(404).json({ message: "Item is not available for claiming" });
    }

    if (String(item.reportedBy) === String(req.user._id)) {
      return res.status(400).json({ message: "You cannot claim your own report" });
    }

    const claim = await Claim.create({
      item: item._id,
      claimant: req.user._id,
      proof
    });

    res.status(201).json({ message: "Claim submitted for verification", claim });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "You already submitted a claim" });
    res.status(400).json({ message: error.message });
  }
});

router.get("/mine", protect, async (req, res) => {
  const claims = await Claim.find({ claimant: req.user._id })
    .populate("item", "title type status image location")
    .sort({ createdAt: -1 });

  res.json(claims);
});

module.exports = router;
