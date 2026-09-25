const { default: mongoose } = require("mongoose");
const { Chat, Message } = require("../models/Chat");
const { AppError } = require("../utils/errorHandling");
const cloudinary = require("../utils/cloudinary");
const ApiFeatures = require("../utils/ApiFeatures");

exports.accessChat = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      throw new AppError("UserId param not sent with request", 400);
    }

    let isChat = await Chat.find({
      isGroupChat: false,
      $and: [
        { users: { $elemMatch: { $eq: req.user._id } } },
        { users: { $elemMatch: { $eq: userId } } },
      ],
    })
      .populate("users", "-password")
      .populate("latestMessage");

    isChat = await Message.populate(isChat, {
      path: "latestMessage.sender",
      select: "firstName lastName email image",
    });

    if (isChat.length > 0) {
      return res.status(200).json({ status: 'success', data: isChat[0] });
    }

    const chatData = {
      chatName: "sender",
      isGroupChat: false,
      users: [req.user._id, userId],
    };

    const createdChat = await Chat.create(chatData);
    if (!createdChat) {
      throw new AppError("Failed to create chat", 500);
    }

    const fullChat = await Chat.findOne({ _id: createdChat._id }).populate(
      "users",
      "-password"
    );

    return res.status(200).json({ status: 'success', data: fullChat });
  } catch (error) {
    console.error("Error in accessChat: ", error);
    return res.status(error.statusCode || 500).json({
      status: 'error',
      message: error.message || "Failed to create chat"
    });
  }
};

exports.fetchChats = async (req, res) => {
  try {
    const userId = req.user._id;
    const isAdmin = req.user.role === 'admin';

    const baseQuery = isAdmin
      ? {} // Admins see all chats
      : {
        $or: [
          { deletedFor: { $exists: false } }, // Chats without deletedFor field
          { deletedFor: { $ne: userId } },   // Chats where the user is not in deletedFor
        ],
        users: userId, // Ensure the user is part of the chat
      };

    // Set up the query with ApiFeatures
    const features = new ApiFeatures(Chat.find(baseQuery), req.query)
      .filter()
      .sort({ updatedAt: -1 })
      .LimitFields()
      .Paginate();

    // Execute the query with necessary population
    const chats = await features.query
      .populate("users", "-password")
      .populate("groupAdmins", "-password")
      .populate("latestMessage")
      .populate("department");

    const results = await Message.populate(chats, {
      path: "latestMessage.sender",
      select: "firstName lastName email image",
    });

    res.status(200).json({ status: "success", data: results });
  } catch (error) {
    console.error("Error in fetchChats:", error);
    res.status(500).json({
      status: "error",
      message: error.message || "Failed to fetch chats",
    });
  }
};



exports.createGroupChat = async (req, res) => {
  try {
    if (!req.body.users || !req.body.name) {
      return res.status(400).json({
        status: "failed",
        message: "Please provide all required fields",
      });
    }

    let users = JSON.parse(req.body.users);

    // Add the creator to the users list if not already included
    if (!users.includes(req.user._id.toString())) {
      users.push(req.user._id.toString());
    }

    if (users.length < 2) {
      return res.status(400).json({
        status: "failed",
        message: "At least 2 users are required to create a group chat",
      });
    }

    const groupChat = await Chat.create({
      chatName: req.body.name,
      users: users,
      isGroupChat: true,
      groupAdmins: [req.user._id], // Make creator the admin
      createdBy: req.user._id,
      department: req.body.department || null,
    });

    const fullGroupChat = await Chat.findOne({ _id: groupChat._id })
      .populate("users", "-password")
      .populate("groupAdmins", "-password")
      .populate("department");

    res.status(200).json({
      status: "success",
      data: fullGroupChat,
    });
  } catch (error) {
    res.status(400).json({
      status: "failed",
      message: error.message,
    });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const { content, chatId } = req.body;
    const file = req.file;

    if (!chatId || (!content && !file)) {
      throw new AppError("Invalid data passed into request", 400);
    }

    // Check if chat exists
    const chat = await Chat.findById(chatId);

    if (!chat) {
      return res.status(404).json({
        status: 'error',
        message: 'Chat not found',
      });
    }

    if (!chat.isGroupChat && chat.deletedFor.length > 0) {
      chat.deletedFor = [];
      await chat.save();
    }

    let fileUrl = "";
    if (file) {
      try {
        const result = await cloudinary.v2.uploader.upload(file.path, {
          resource_type: "auto",
          folder: "chat_files",
          max_bytes: 5 * 1024 * 1024,
        });
        fileUrl = result.secure_url;
      } catch (uploadError) {
        console.error("Cloudinary upload error:", uploadError);
        throw new AppError("Failed to upload file", 500);
      }
    }

    // Determine message type and handle file metadata
    let messageType = file ? (
      file.mimetype.startsWith('image/') ? 'image' : 'document'
    ) : 'text';

    let newMessage = {
      sender: req.user._id,
      content: content || fileUrl,
      chat: chatId,
      messageType,
      fileUrl,
      fileName: file ? file.originalname : '',
      fileSize: file ? file.size : 0,
      fileType: file ? file.mimetype : '',
    };

    let message = await Message.create(newMessage);

    message = await Message.findById(message._id)
      .populate("sender", "firstName lastName email image")
      .populate({
        path: "reactions.user", // Explicitly populate user in reactions
        select: "firstName lastName email image",
      })
      .populate({
        path: "chat",
        populate: {
          path: "users",
          select: "firstName lastName email image"
        }
      });

    await Chat.findByIdAndUpdate(chatId, {
      latestMessage: message._id
    });

    res.status(200).json(message);
  } catch (error) {
    console.error("Error in sendMessage: ", error);
    res.status(error.statusCode || 500).json({
      status: 'error',
      message: error.message || "Failed to send message"
    });
  }
};

exports.allMessages = async (req, res) => {
  try {
    const { chatId } = req.params;

    if (!chatId || chatId === 'undefined') {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid chat ID',
      });
    }

    const isAdmin = req.user.role === 'admin'; // Check if the user is an admin

    const baseQuery = isAdmin
      ? { chat: chatId } // Admins see all messages
      : { chat: chatId, isDeleted: false }; // Non-admins see only non-deleted messages

    // Apply API features: filter, sort, limit fields, paginate
    const features = new ApiFeatures(Message.find(baseQuery), req.query)
      .filter()
      .sort()
      .LimitFields()
      .Paginate();

    // Execute the query with necessary populations
    const messages = await features.query
      .populate("sender", "firstName lastName email image")
      .populate({
        path: "reactions.user", // Explicitly populate user in reactions
        select: "firstName lastName email image",
      })
      .populate("chat");

    res.status(200).json({
      status: "success",
      data: messages,
    });
  } catch (error) {
    console.error("Error in allMessages:", error);
    res.status(500).json({
      status: "error",
      message: error.message || "Failed to fetch messages",
    });
  }
};


// Delete a chat
exports.deleteChat = async (req, res) => {
  try {
    const { chatId } = req.params;
    const userId = req.user._id;
    const isAdmin = req.user.role === 'admin'; // Check if the user is an admin

    // Check if chat exists
    const chat = await Chat.findById(chatId);

    if (!chat) {
      return res.status(404).json({
        status: 'error',
        message: 'Chat not found',
      });
    }

    // If the user is not an admin, allow only soft delete
    if (!isAdmin) {
      // Not a grpup chat, soft delete
      if (!chat.isGroupChat) {
        chat.deletedFor = chat.deletedFor || [];
        if (!chat.deletedFor.includes(userId.toString())) {
          chat.deletedFor.push(userId.toString()); // Mark the chat as deleted for the user
          await chat.save();
        }
        return res.status(200).json({
          status: 'success',
          message: 'Chat marked as deleted for you',
        });
      }

      // For group chat remove user
      chat.users.splice(chat.users.indexOf(mongoose.Types.ObjectId(userId)), 1);
      await chat.save();
      return res.status(200).json({
        status: 'success',
        message: 'Leave the chat group',
      });
    }

    // Delete all messages in the chat
    await Message.deleteMany({ chat: chatId });

    // Permanently delete the chat
    await Chat.findByIdAndDelete(chatId);

    res.status(200).json({
      status: 'success',
      message: 'Chat deleted successfully',
    });
  } catch (error) {
    console.error('Error in deleteChat:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || 'Failed to delete chat',
    });
  }
};

exports.reactToMessage = async (req, res) => {
  try {
    const { messageId, emoji } = req.body;
    const userId = req.user._id;

    const message = await Message.findById(messageId);
    if (!message) {
      throw new AppError("Message not found", 404);
    }

    // Remove existing reaction from the same user if exists
    const existingReactionIndex = message.reactions.findIndex(
      reaction => reaction.user.toString() === userId.toString()
    );

    if (existingReactionIndex !== -1) {
      message.reactions.splice(existingReactionIndex, 1);
    }

    // Add new reaction
    message.reactions.push({ emoji, user: new mongoose.Types.ObjectId(userId) });
    await message.save();

    // Populate user details for the response
    const updatedMessage = await Message.findById(messageId)
      .populate({
        path: "reactions.user", // Populate the user field inside reactions
        select: "firstName lastName email image", // Select specific fields from User
      })
      .populate({
        path: "reactions.user", // Explicitly populate user in reactions
        select: "firstName lastName email image",
      })
      .populate("sender", "firstName lastName email image"); // Populate sender

    res.status(200).json({
      status: "success rate123",
      data: updatedMessage,
    });
  } catch (error) {
    console.error("Error in reactToMessage: ", error);
    res.status(error.statusCode || 500).json({
      status: 'error',
      message: error.message || "Failed to react to message"
    });
  }
};

exports.deleteMessage = async (req, res) => {
  try {
    const messageId = req.params.messageId;
    if (!messageId) {
      throw new AppError("Message ID not provided", 400);
    }

    const message = await Message.findById(messageId);
    if (!message) {
      throw new AppError("Message not found", 404);
    }

    // If message has an image file, delete from Cloudinary
    if (message.messageType === 'image' && message.content) {
      try {
        // Extract public_id from the Cloudinary URL
        const urlParts = message.content.split('/');
        const filenameWithExtension = urlParts[urlParts.length - 1];
        const publicId = `chat_files/${filenameWithExtension.split('.')[0]}`;

        // Delete from Cloudinary
        await cloudinary.uploader.destroy(publicId);
      } catch (cloudinaryError) {
        console.error('Error deleting from Cloudinary:', cloudinaryError);
        // Continue with message deletion even if Cloudinary delete fails
      }
    }

    // Delete the message from database
    await Message.findByIdAndDelete(messageId);

    res.status(200).json({
      status: 'success',
      message: "Message deleted successfully"
    });
  } catch (error) {
    console.error('Error in deleteMessage:', error);
    res.status(error.statusCode || 500).json({
      status: 'error',
      message: error.message || "Failed to delete message"
    });
  }
};

exports.addToGroup = async (req, res, next) => {
  try {
    const { chatId, users } = req.body;

    if (!chatId || !users || !Array.isArray(users)) {
      return res.status(400).json({
        status: 'error',
        message: 'Chat ID and users array are required'
      });
    }

    // Check if the chat exists and is a group chat
    const chat = await Chat.findById(chatId);
    if (!chat || !chat.isGroupChat) {
      return res.status(404).json({
        status: 'error',
        message: 'Group chat not found'
      });
    }

    // Check if the requester is an admin
    if (chat.groupAdmins && !chat.groupAdmins.includes(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'Only admins can add members'
      });
    }

    // Add new users to the group
    const updatedChat = await Chat.findByIdAndUpdate(
      chatId,
      {
        $addToSet: { users: { $each: users } }
      },
      { new: true }
    )
      .populate("users", "-password")
      .populate("groupAdmins", "-password");

    if (!updatedChat) {
      return res.status(404).json({
        status: 'error',
        message: 'Failed to update chat'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Members added successfully',
      data: updatedChat
    });
  } catch (error) {
    console.error('Error in addToGroup:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || 'Failed to add members'
    });
  }
};

exports.makeAdmin = async (req, res, next) => {
  try {
    const { chatId, userId } = req.body;

    if (!chatId || !userId) {
      return res.status(400).json({
        status: 'error',
        message: 'Chat ID and User ID are required'
      });
    }

    // Check if the chat exists and is a group chat
    const chat = await Chat.findById(chatId);
    if (!chat || !chat.isGroupChat) {
      return res.status(404).json({
        status: 'error',
        message: 'Group chat not found'
      });
    }

    // Check if the requester is an admin
    if (chat.groupAdmins && !chat.groupAdmins.includes(req.user._id)) {
      return res.status(403).json({
        status: 'error',
        message: 'Only admins can add new admins'
      });
    }

    // Check if the user is in the group
    if (chat.users && !chat.users.includes(userId)) {
      return res.status(400).json({
        status: 'error',
        message: 'User is not in the group'
      });
    }

    // Add user to admins if not already an admin
    const updatedChat = await Chat.findByIdAndUpdate(
      chatId,
      {
        $addToSet: { groupAdmins: userId } // Use addToSet to prevent duplicates
      },
      { new: true }
    )
      .populate("users", "-password")
      .populate("groupAdmins", "-password")
      .populate("createdBy", "-password");

    if (!updatedChat) {
      return res.status(404).json({
        status: 'error',
        message: 'Failed to update chat'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Admin added successfully',
      data: updatedChat
    });
  } catch (error) {
    console.error('Error in makeAdmin:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || 'Failed to add admin'
    });
  }
};

// Helper function to check if user is admin
const isUserAdmin = (chat, userId) => {
  if (!chat || !chat.groupAdmins || !Array.isArray(chat.groupAdmins)) return false;
  return chat.groupAdmins.some(adminId =>
    adminId && adminId.toString() === userId.toString()
  );
};

exports.removeFromGroup = async (req, res) => {
  try {
    const { chatId, userId } = req.body;
    const currentUserId = req.user._id;

    // Check if chat exists
    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({
        status: 'error',
        message: 'Chat not found'
      });
    }
    console.log(req.user.role, userId);
    // Check if the current user is a group admin or has an admin role
    if (!chat.groupAdmins.includes(currentUserId) && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'Only group admins can remove members'
      });
    }

    // Check if user to be removed exists in the group
    if (!chat.users.includes(userId)) {
      return res.status(400).json({
        status: 'error',
        message: 'User is not in the group'
      });
    }

    // Remove user from the group
    const updatedChat = await Chat.findByIdAndUpdate(
      chatId,
      {
        $pull: {
          users: userId,
          groupAdmins: userId, // Pull from both `users` and `groupAdmins`
        },
      },
      { new: true } // Return the updated chat document
    )
      .populate("users", "-password")
      .populate("groupAdmins", "-password")
      .populate({
        path: "latestMessage",
        populate: {
          path: "sender",
          select: "firstName lastName email profilePicture"
        }
      });
    console.log('chatId:', chatId, 'userId:', userId);
    if (!updatedChat) {
      return res.status(404).json({
        status: 'error',
        message: 'Chat not found'
      });
    }

    res.status(200).json({
      status: 'success',
      data: updatedChat
    });
  } catch (error) {
    console.error('Error in removeFromGroup:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || 'Failed to remove member from group'
    });
  }
};
