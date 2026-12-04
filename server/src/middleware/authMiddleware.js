const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  try {
    // Step 1: Read Authorization header
    const authHeader = req.headers.authorization;

    // Step 2: Check whether token exists
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Not authorized. Token missing."
      });
    }

    // Step 3: Extract token
    const token = authHeader.split(" ")[1];

    // Step 4: Verify JWT
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // Step 5: Find user in database
    const user = await User.findById(decoded.userId);

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "User not found or inactive."
      });
    }

    // Step 6: Attach user to request
    req.user = user;

    // Step 7: Continue to next middleware/controller
    next();

  } catch (error) {
    console.error("Authentication error:", error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token."
    });
  }
};
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    // Check whether authenticated user has an allowed role
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this resource"
      });
    }

    // User has permission
    next();
  };
};
module.exports = { protect,  authorizeRoles
 };