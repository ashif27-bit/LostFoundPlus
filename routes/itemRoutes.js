const express = require("express");
const Item = require("../models/Item");
const Claim = require("../models/Claim");
const { protect, roles } = require("../middleware/auth");
const upload = require("../middleware/upload");

const router = express.Router();

router.post("/", protect, upload.single("image"), async (req, res) => {
  try {
    const { type, title, description, category, location, date } = req.body;

    const item = await Item.create({
      type,
      title,
      description,
      category,
      location,
      date,
      image: req.file ? `/uploads/${req.file.filename}` : "",
      reportedBy: req.user._id
    });

    res.status(201).json({ message: "Report submitted for moderation", item });
  } catch (error) {
    res.status(400).json({ message: error.message || "Could not create report" });
  }
});

// Search + filters. Uses MongoDB aggregation as required by the hackathon.
router.get("/", async (req, res) => {
  try {
    const { q, type, category, location, status = "approved" } = req.query;
    const match = { status };

    if (type) match.type = type;
    if (category) match.category = category;
    if (location) match.location = { $regex: location, $options: "i" };

    const pipeline = [
      { $match: match },
      ...(q ? [{ $match: { $text: { $search: q } } }] : []),
      { $sort: { createdAt: -1 } },
      {
        $lookup: {
          from: "users",
          localField: "reportedBy",
          foreignField: "_id",
          as: "reporter"
        }
      },
      { $unwind: "$reporter" },
      {
        $project: {
          title: 1,
          description: 1,
          category: 1,
          location: 1,
          date: 1,
          type: 1,
          status: 1,
          image: 1,
          createdAt: 1,
          "reporter.name": 1
        }
      }
    ];

    const items = await Item.aggregate(pipeline);
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: "Search failed" });
  }
});

router.get("/mine", protect, async (req, res) => {
  const items = await Item.find({ reportedBy: req.user._id }).sort({ createdAt: -1 });
  res.json(items);
});

router.get("/:id", async (req, res) => {
  const item = await Item.findById(req.params.id).populate("reportedBy", "name email");
  if (!item) return res.status(404).json({ message: "Item not found" });
  res.json(item);
});

router.patch("/:id", protect, async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) return res.status(404).json({ message: "Item not found" });

  if (String(item.reportedBy) !== String(req.user._id) && !["admin", "moderator"].includes(req.user.role)) {
    return res.status(403).json({ message: "You cannot edit this report" });
  }

  const allowed = ["title", "description", "category", "location", "date"];
  allowed.forEach((key) => {
    if (req.body[key] !== undefined) item[key] = req.body[key];
  });

  await item.save();
  res.json({ message: "Report updated", item });
});

router.delete("/:id", protect, async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) return res.status(404).json({ message: "Item not found" });

  if (String(item.reportedBy) !== String(req.user._id) && !["admin", "moderator"].includes(req.user.role)) {
    return res.status(403).json({ message: "You cannot delete this report" });
  }

  await Claim.deleteMany({ item: item._id });
  await item.deleteOne();
  res.json({ message: "Report deleted" });
});

module.exports = router;
