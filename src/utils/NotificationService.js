const Notification = require("../models/NotificationModel");
const User = require("../models/UserModel"); // Adjust path if needed
const mailSend = require("./MailUtils"); // 👉 Importing YOUR mailer
const { notificationTemplate } = require("../templates/EmailTemplates"); // 👉 Importing YOUR templates

// 1. Send to a specific single user (e.g., Notifying a Seller of a new bid)
const sendDirectNotification = async (userId, title, message, type = "info", link = "") => {
  try {
    // A. Save to Database (for the in-app Inbox UI)
    await Notification.create({ recipient: userId, title, message, type, link });

    // B. Send the Real Email
    const user = await User.findById(userId);
    if (user && user.email) {
      await mailSend({
        to: user.email,
        subject: title,
        html: notificationTemplate(title, message, link)
      });
    }
  } catch (error) {
    console.error("Failed to send direct notification:", error);
  }
};

// 2. Broadcast to an entire role (e.g., Notifying ALL Admins of a new product)
const sendRoleBasedNotification = async (role, title, message, type = "info", link = "") => {
  try {
    const users = await User.find({ role: role });
    
    // A. Save to Database for all users in that role
    const notifications = users.map(user => ({
      recipient: user._id,
      title,
      message,
      type,
      link
    }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }

    // B. Send Real Emails individually (so they don't see each other's emails in the 'To' field)
    const emailPromises = users.map(user => {
      if (user.email) {
        return mailSend({
          to: user.email,
          subject: `[Admin Alert] ${title}`,
          html: notificationTemplate(title, message, link)
        });
      }
      return Promise.resolve();
    });

    await Promise.all(emailPromises);

  } catch (error) {
    console.error(`Failed to broadcast to ${role}s:`, error);
  }
};

module.exports = { sendDirectNotification, sendRoleBasedNotification };