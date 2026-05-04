// middleware/authUser.js
import jwt from 'jsonwebtoken'

const authUser = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization

    // console.log(authHeader);
    

    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: "Not Authorized, please login again"
      })
    }

    const tokenParts = authHeader.split(" ")
    if (tokenParts[0] !== "Bearer" || !tokenParts[1]) {
      return res.status(401).json({
        success: false,
        message: "Invalid token format"
      })
    }

    const token = tokenParts[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    req.userId = decoded.id // attach userId from token
    next()
  } catch (error) {
    // console.error("Auth Middleware Error:", error.message)
    return res.status(401).json({
      success: false,
      message: "Token is invalid or expired"
    })
  }
}

export default authUser