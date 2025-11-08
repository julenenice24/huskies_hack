const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { createObjectCsvWriter } = require("csv-writer");
const csv = require("csv-parser");

const app = express();
const upload = multer({ dest: "uploads/" });
const PORT = 3000;
const CSV_FILE = "images.csv";

let images = [];

// CSV Writer setup
const csvWriter = createObjectCsvWriter({
  path: CSV_FILE,
  header: [
    { id: "id", title: "ID" },
    { id: "name", title: "NAME" },
    { id: "desc", title: "DESCRIPTION" },
    { id: "image", title: "IMAGE_PATH" },
    { id: "votes", title: "VOTES" },
  ],
});

// Load existing CSV data if it exists
if (fs.existsSync(CSV_FILE)) {
  fs.createReadStream(CSV_FILE)
    .pipe(csv())
    .on("data", (row) => {
      images.push({
        id: row.ID,
        name: row.NAME,
        desc: row.DESCRIPTION,
        image: row.IMAGE_PATH,
        votes: parseInt(row.VOTES),
      });
    })
    .on("end", () => {
      console.log("📄 Loaded existing CSV data.");
    });
}

// Serve static files (HTML, CSS, images)
app.use(express.static(__dirname));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Serve index.html
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Upload route
app.post("/upload", upload.single("photo"), async (req, res) => {
  try {
    const newImage = {
      id: Date.now().toString(),
      name: req.body.name,
      desc: req.body.desc,
      image: `/uploads/${req.file.filename}`, // local path
      votes: 0,
    };

    images.push(newImage);
    await csvWriter.writeRecords(images);
    console.log("✅ Added new entry to CSV");

    res.json(newImage);
  } catch (err) {
    console.error("❌ Upload failed:", err);
    res.status(500).json({ error: "Upload failed" });
  }
});

// Get all images
app.get("/images", (req, res) => res.json(images));

// Vote route
app.post("/vote/:id", async (req, res) => {
  const img = images.find((i) => i.id === req.params.id);
  if (img) img.votes++;
  await csvWriter.writeRecords(images);
  res.json(img);
});

app.listen(PORT, () =>
  console.log(`🎃 Server running at http://localhost:${PORT}`)
);
