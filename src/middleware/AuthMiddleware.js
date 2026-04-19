const jwt = require("jsonwebtoken");
require("dotenv").config();
const secret = process.env.JWT_SECRET;

// 1. Authentication (Who are you?)
const validateToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization;
    
    if (!token) {
      return res.status(401).json({ message: "Access denied. No token provided." });
    }

    if (!token.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Invalid token format." });
    }

    const tokenValue = token.split(" ")[1];
    const decodedData = jwt.verify(tokenValue, secret);
    
    // Attach user data (id, role) to the request
    req.user = decodedData; 
    next();
  } catch (err) {
    // Graceful error handling for expired tokens
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: "Session expired. Please log in again." });
    }
    return res.status(401).json({ message: "Invalid token.", err: err.message });
  }
};

// 2. Authorization (What are you allowed to do?)
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    // Ensure the token actually contained a role
    if (!req.user || !req.user.role) {
      return res.status(403).json({ message: "Forbidden: User role not found in token." });
    }
    
    // Check if the user's role is in the allowed list
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: `Forbidden: You do not have permission. Required roles: ${allowedRoles.join(', ')}` 
      });
    }
    
    next();
  };
};

module.exports = { validateToken, authorizeRoles };