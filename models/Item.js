const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["lost", "found"], required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["Electronics", "Documents", "Clothing", "Accessories", "Keys", "Books", "Other"],
      required: true
    },
    location: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    image: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "approved", "claimed", "resolved", "rejected"],
      default: "pending"
    },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    resolvedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

itemSchema.index({
  title: "text",
  description: "text",
  location: "text",
  category: "text"
});

module.exports = mongoose.model("Item", itemSchema);
