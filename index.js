
const express = require("express");
const app = express();

const path = require("path");
const cors = require("cors");
const bodyParser = require("body-parser");
const http = require("http");

const { AppError, errorHandler } = require("./utils/errorHandling");
const connectDB = require("./db");
const Fields = require("./models/FieldsSchema");

// HTTP server
const server = http.createServer(app);

// Allowed frontend origins
const allowedOrigins = [
  "https://crm-frontend-rpx2.netlify.app/",
  "https://zolaratechnology.com",
  "http://localhost:3000",
  "http://localhost:3005",
  "https://zolara-crm-frontend-git-master-zolara.vercel.app",
  process.env.BASE_URL,
]
  .filter(Boolean)
  .map((origin) => origin.replace(/\/+$/, ""));

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ""))) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
  optionsSuccessStatus: 200,
};

// Socket.IO
const { Server } = require("socket.io");

const io = new Server(server, {
  cors: corsOptions,
});

// Middlewares
app.use(express.json({ limit: "10kb" }));
app.use(bodyParser.urlencoded({ extended: true }));

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

// Static files (useful for local development)
app.use(express.static(path.join(__dirname, "public")));

// EJS configuration
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

// Default CallType fields
async function ensureDefaultCallTypeFields() {
  const defaults = [
    { type: "CallType", name: "Inbound" },
    { type: "CallType", name: "Outbound" },
  ];

  await Promise.all(
    defaults.map((field) =>
      Fields.updateOne(
        {
          type: field.type,
          name: field.name,
        },
        {
          $setOnInsert: field,
        },
        {
          upsert: true,
        }
      )
    )
  );
}

// Initialize database only once per running instance
let dbPromise;

async function initializeDatabase() {
  if (!dbPromise) {
    dbPromise = connectDB()
      .then(async () => {
        await ensureDefaultCallTypeFields();
        console.log("MongoDB connected and default fields initialized");
      })
      .catch((error) => {
        dbPromise = null;
        console.error("Database initialization failed:", error);
        throw error;
      });
  }

  return dbPromise;
}

// Ensure database is ready before handling API requests
app.use(async (req, res, next) => {
  try {
    await initializeDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

// API routes
const routes = require("./routes/routes");

app.use("/", routes);

// Handle undefined routes
app.use((req, res, next) => {
  next(
    new AppError(
      `Can't find ${req.originalUrl} on this server.`,
      404
    )
  );
});

// Error handling middleware
app.use(errorHandler);

// Ensure database is ready before Socket.IO connections
io.use(async (socket, next) => {
  try {
    await initializeDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

// Socket.IO connection handling
io.on("connection", (socket) => {
  console.log("Connected to Socket.IO:", socket.id);

  // Setup user
  socket.on("setup", (userData) => {
    if (!userData || !userData._id) return;

    socket.userId = String(userData._id);

    socket.join(socket.userId);
    socket.emit("connected");
  });

  // Join chat room
  socket.on("join chat", (room) => {
    if (!room) return;

    socket.join(String(room));
  });

  // Typing events
  socket.on("typing", (room) => {
    if (room) {
      socket.in(String(room)).emit("typing");
    }
  });

  socket.on("stop typing", (room) => {
    if (room) {
      socket.in(String(room)).emit("stop typing");
    }
  });

  // New message
  socket.on("new message", (newMessageReceived) => {
    if (!newMessageReceived?.chat?.users) return;

    const chat = newMessageReceived.chat;

    chat.users.forEach((user) => {
      if (!user?._id) return;

      if (
        String(user._id) ===
        String(newMessageReceived.sender?._id)
      ) {
        return;
      }

      socket
        .in(String(user._id))
        .emit("message received", newMessageReceived);
    });
  });

  // Message reaction
  socket.on("message reaction", (data) => {
    if (!data?.chat?.users || !data.reaction) return;

    const { chat, messageId, reaction } = data;

    chat.users.forEach((user) => {
      if (!user?._id) return;

      if (String(user._id) === String(reaction.user?._id)) {
        return;
      }

      socket
        .in(String(user._id))
        .emit("message reaction", {
          messageId,
          reaction,
        });
    });
  });

  // Message reply
  socket.on("message reply", (newReply) => {
    if (!newReply?.chat?.users) return;

    const chat = newReply.chat;

    chat.users.forEach((user) => {
      if (!user?._id) return;

      if (
        String(user._id) ===
        String(newReply.sender?._id)
      ) {
        return;
      }

      socket
        .in(String(user._id))
        .emit("message reply", newReply);
    });
  });

  // Message delete
  socket.on("message delete", (data) => {
    if (!data?.chat?.users || !data.deletedBy?._id) return;

    const { chat, messageId } = data;

    chat.users.forEach((user) => {
      if (!user?._id) return;

      if (
        String(user._id) ===
        String(data.deletedBy._id)
      ) {
        return;
      }

      socket
        .in(String(user._id))
        .emit("message deleted", { messageId });
    });
  });

  // Disconnect
  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
});

// Export HTTP server for Vercel WebSocket support
module.exports = server;

// Start server only during local development
if (require.main === module) {
  const PORT = process.env.PORT || 5000;

  initializeDatabase()
    .then(() => {
      server.listen(PORT, () => {
        console.log(
          `Server running at http://localhost:${PORT}`
        );
      });
    })
    .catch((error) => {
      console.error("Failed to start server:", error);
      process.exit(1);
    });
}
