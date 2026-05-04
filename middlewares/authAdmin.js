import jwt from "jsonwebtoken";

const authAdmin = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization; // ✅ must be Authorization
    if (!authHeader)
      return res
        .status(401)
        .json({ success: false, message: "Not Authorized, login again" });

    const tokenParts = authHeader.split(" ");
    if (tokenParts[0] !== "Bearer" || !tokenParts[1]) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid token format" });
    }

    const token = tokenParts[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // console.log(decoded);
    
    // console.log(decoded.email);
    // console.log(process.env.ADMIN_EMAIL);
    
    

    if (decoded.email !== process.env.ADMIN_EMAIL) {
      return res
        .status(401)
        .json({ success: false, message: "Not Authorized, login again" });
    }

    req.adminEmail = decoded.email;
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res
        .status(401)
        .json({ success: false, message: "Token expired, login again" });
    }
    return res
      .status(401)
      .json({ success: false, message: "Token is invalid or expired" });
  }
};

export default authAdmin;
