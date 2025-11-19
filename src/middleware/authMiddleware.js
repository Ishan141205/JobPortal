import jwt from "jsonwebtoken";

export const authMiddleware = (req, res, next) => {
  try {
    // ✅ 1. Extract token from request headers
    const token = req.header("Authorization")?.replace("Bearer ", "");

    if (!token) {
      return res.status(401).json({ error: "Access denied. No token provided." });
    }

    // ✅ 2. Verify the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Best practice: use process.env.JWT_SECRET instead of hardcoding

    // ✅ 3. Attach user data to request object
    req.user = decoded;

    // ✅ 4. Allow request to move to the next handler (controller)
    next();
  } catch (err) {
    res.status(401).json({ error: "Invalid or expired token" });
  }
};
