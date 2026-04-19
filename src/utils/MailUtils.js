const mailer = require("nodemailer");
require("dotenv").config();

const mailSend = async ({ to, subject, html }) => {

  const transporter = mailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD
    }
  });

  const mailOptions = {
    from: `"E-Auction Team" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html
  };

  const response = await transporter.sendMail(mailOptions);

  console.log("Mail sent:", response);

  return response;
};

module.exports = mailSend;