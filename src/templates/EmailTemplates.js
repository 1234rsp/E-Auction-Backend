/**
 * REUSABLE PREMIUM WRAPPER
 * Keeps the branding consistent (Logo, Font, Footer)
 */
const emailWrapper = (content) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { background-color: #f1f5f9; margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; }
    .container { max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1); }
    .header { background-color: #0f172a; padding: 32px; text-align: center; }
    .logo { color: #ffffff; font-size: 24px; font-weight: 800; letter-spacing: -1px; text-decoration: none; }
    .content { padding: 40px 32px; color: #334155; line-height: 1.6; }
    .footer { background-color: #f8fafc; padding: 32px; text-align: center; border-top: 1px solid #e2e8f0; }
    .footer-text { color: #94a3b8; font-size: 12px; line-height: 1.5; margin: 0; }
    .button { display: inline-block; padding: 14px 28px; background-color: #4f46e5; color: #ffffff !important; text-decoration: none; border-radius: 10px; font-weight: 700; margin: 20px 0; }
    .details-box { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-top: 24px; }
    .details-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14px; }
    .details-label { color: #64748b; font-weight: 600; }
    .details-value { color: #0f172a; font-weight: 500; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <a href="#" class="logo">E-AUCTION</a>
    </div>
    <div class="content">
      ${content}
    </div>
    <div class="footer">
      <p class="footer-text">© 2026 E-Auction Inc. All rights reserved.</p>
      <p class="footer-text">123 Auction Way, Tech District, Surat, Gujarat</p>
      <div style="margin-top: 10px;">
        <a href="http://localhost:5173/support" style="color: #4f46e5; text-decoration: none; font-size: 12px;">Support Center</a>
      </div>
    </div>
  </div>
</body>
</html>
`;

// 1. PREMIUM SIGNUP TEMPLATE
const signupTemplate = (username, role, email) => {
  const content = `
    <h1 style="color: #0f172a; font-size: 26px; font-weight: 800; margin-top: 0;">Welcome aboard, ${username.split(' ')[0]}!</h1>
    <p>Thank you for choosing E-Auction. Your account has been successfully verified and is ready for use.</p>
    
    <div class="details-box">
      <h4 style="margin: 0 0 12px 0; font-size: 13px; color: #4f46e5; text-transform: uppercase;">Account Credentials</h4>
      <div style="font-size: 14px;">
        <div style="margin-bottom: 5px;"><span style="color: #64748b;">Login Email:</span> <span style="color: #0f172a; font-weight: 600;">${email}</span></div>
        <div style="margin-bottom: 5px;"><span style="color: #64748b;">Member Tier:</span> <span style="color: #0f172a; font-weight: 600; text-transform: capitalize;">${role}</span></div>
      </div>
    </div>

    <p style="margin-top: 24px;">Click the button below to access your new dashboard and complete your profile setup.</p>
    
    <div style="text-align: center;">
      <a href="http://localhost:5173/login" class="button">Access My Dashboard</a>
    </div>

    <p style="font-size: 13px; color: #94a3b8;">Need help getting started? Visit our <a href="#" style="color: #4f46e5;">Quick Start Guide</a>.</p>
  `;
  return emailWrapper(content);
};

// 2. PREMIUM LOGIN ALERT TEMPLATE
const loginTemplate = (username, metadata = {}) => {
  const date = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const content = `
    <h2 style="color: #0f172a; font-size: 22px; font-weight: 800; margin-top: 0;">New Login Detected 🚀</h2>
    <p>Hello ${username}, we noticed a successful login to your account. Security is our priority, so we wanted to make sure this was you.</p>
    
    <div class="details-box">
      <h4 style="margin: 0 0 12px 0; font-size: 13px; color: #e11d48; text-transform: uppercase;">Login Details</h4>
      <div style="font-size: 14px;">
        <div style="margin-bottom: 5px;"><span style="color: #64748b;">Timestamp:</span> <span style="color: #0f172a; font-weight: 600;">${date} (IST)</span></div>
        <div style="margin-bottom: 5px;"><span style="color: #64748b;">Platform:</span> <span style="color: #0f172a; font-weight: 600;">${metadata.browser || 'Web Browser'}</span></div>
        <div style="margin-bottom: 5px;"><span style="color: #64748b;">IP Address:</span> <span style="color: #0f172a; font-weight: 600;">${metadata.ip || 'Unknown'}</span></div>
      </div>
    </div>

    <div style="margin-top: 24px; padding: 16px; border-radius: 10px; background-color: #fff1f2; border: 1px solid #ffe4e6;">
      <p style="color: #be123c; font-size: 13px; font-weight: 600; margin: 0;">Wasn't you?</p>
      <p style="color: #e11d48; font-size: 12px; margin: 4px 0 0 0;">If you don't recognize this activity, please secure your account immediately by resetting your password.</p>
    </div>

    <div style="text-align: center; margin-top: 24px;">
      <a href="http://localhost:5173/forgot-password" style="color: #e11d48; font-weight: 700; text-decoration: underline; font-size: 14px;">Secure My Account →</a>
    </div>
  `;
  return emailWrapper(content);
};

// 3. PASSWORD RESET TEMPLATE
const resetTemplate = (username, otp) => {
  const content = `
    <h2 style="color: #0f172a; font-size: 22px; font-weight: 800; margin-top: 0;">Password Reset Request 🔐</h2>
    <p>Hello ${username}, use the verification code below to reset your E-Auction password. This code will expire in 10 minutes.</p>
    
    <div style="background-color: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 16px; padding: 32px; text-align: center; margin: 24px 0;">
      <span style="color: #0f172a; font-size: 48px; font-weight: 900; letter-spacing: 12px; font-family: monospace;">${otp}</span>
    </div>

    <p style="font-size: 14px; color: #64748b; text-align: center;">If you didn't request this, you can safely ignore this email.</p>
  `;
  return emailWrapper(content);
};

module.exports = {
  signupTemplate,
  loginTemplate,
  resetTemplate
};