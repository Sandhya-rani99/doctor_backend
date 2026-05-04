import jwt from 'jsonwebtoken'

// Doctor authentication middleware
const authDoctor = (req, res, next) => {
    try {
        // 1️⃣ Read the Authorization header
        const authHeader = req.headers.authorization
        if (!authHeader) {   // ✅ FIXED: check authHeader instead of dToken
            return res.status(401).json({
                success: false,
                message: "Not Authorized, login again"
            })
        }

        // 2️⃣ Split "Bearer <token>"
        const tokenParts = authHeader.split(" ")
        if (tokenParts[0] !== "Bearer" || !tokenParts[1]) {
            return res.status(401).json({
                success: false,
                message: "Invalid token format"
            })
        }

        const token = tokenParts[1]

        // 3️⃣ Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        // 4️⃣ Store doctor id in request object
        req.docId = decoded.id

        next()
    } catch (error) {
        console.log(error)
        res.status(401).json({
            success: false,
            message: error.message
        })
    }
}

export default authDoctor