const express = require("express");
const app = express();
const path = require("path");
const cors = require("cors");
const bodyParser = require("body-parser");
const { AppError, errorHandler } = require("./utils/errorHandling");
const http = require("http");
const server = http.createServer(app);
const io = require("socket.io")(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST","PUT","DELETE","OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
    optionsSuccessStatus: 200,
    preflightContinue: true,
    maxAge: 600,
    origin: "*",
    methods: ["GET", "POST","PUT","DELETE","OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
    optionsSuccessStatus: 200,
    preflightContinue: true,
  },
});

/************** Import DB Connection ****************/
const connectDB = require("./db"); // Import the DB connection function
const Fields = require("./models/FieldsSchema");

/************** Middlewares ****************/
app.use(express.static(path.resolve("./public")));
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");
app.use(express.json({ limit: "10kb" }));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));


const allowedOrigins = [
  "https://staging-zolara-crm-frontend.vercel.app",
  "https://zolaratechnology.com",
  "http://localhost:3000",
  "http://localhost:3005",
  "https://zolara-crm-frontend-git-master-zolara.vercel.app/",

  process.env.BASE_URL,
];

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
  methods: "GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS",
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

/************** Routes ****************/
const routes = require("./routes/routes");
app.use("/", routes); /*** Application Routes ***/

// Handle undefined routes
app.use((req, res, next) => {
  const err = new AppError(
    `Can't find ${req.originalUrl} on this server.`,
    404
  );
  next(err);
});

// Custom error handling middleware
app.use(errorHandler);

// Socket.IO connection handling
io.on("connection", (socket) => {
  console.log("Connected to socket.io");

  socket.on("setup", (userData) => {
    socket.join(userData._id);
    socket.emit("connected");
  });

  socket.on("join chat", (room) => {
    socket.join(room);
  });

  socket.on("typing", (room) => socket.in(room).emit("typing"));
  socket.on("stop typing", (room) => socket.in(room).emit("stop typing"));

  socket.on("new message", (newMessageReceived) => {
    let chat = newMessageReceived.chat;
    if (!chat.users) return console.log("chat.users not defined");

    chat.users.forEach((user) => {
      if (user._id === newMessageReceived.sender._id) return;
      socket.in(user._id).emit("message received", newMessageReceived);
    });
  });

  // New socket events for reactions, replies, and deletions
  socket.on("message reaction", (data) => {
    const { chat, messageId, reaction } = data;

    chat.users.forEach((user) => {
      if (user._id === reaction.user._id) return;
      socket.in(user._id).emit("message reaction", { messageId, reaction });
    });
  });

  socket.on("message reply", (newReply) => {
    let chat = newReply.chat;

    chat.users.forEach((user) => {
      if (user._id === newReply.sender._id) return;
      socket.in(user._id).emit("message reply", newReply);
    });
  });

  socket.on("message delete", (data) => {
    const { chat, messageId } = data;

    chat.users.forEach((user) => {
      if (user._id === data.deletedBy._id) return;
      socket.in(user._id).emit("message deleted", { messageId });
    });
  });

  socket.off("setup", () => {
    console.log("USER DISCONNECTED");
    socket.leave(userData._id);
  });
});

/*** Connect to DB and start server ***/
async function ensureDefaultCallTypeFields() {
  try {
    const defaults = [
      { type: 'CallType', name: 'Inbound' },
      { type: 'CallType', name: 'Outbound' },
    ];
    await Promise.all(
      defaults.map((f) =>
        Fields.updateOne({ type: f.type, name: f.name }, { $setOnInsert: f }, { upsert: true })
      )
    );
  } catch (err) {
    console.error('Failed to seed CallType fields:', err.message);
  }
}

connectDB()
  .then(async () => {
    await ensureDefaultCallTypeFields();
    server.listen(process.env.PORT || 5000, () => {
      console.log(
        `Server Running on Port: http://localhost:${process.env.PORT || 5000
        } at ${new Date().toLocaleString()}`
      );
    });
  })
  .catch((err) => {
    console.log("Error starting server:", err);
  });

module.exports = app;
