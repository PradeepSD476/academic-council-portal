import { userFromToken, touchLastSeen } from '../services/auth/currentUser.js';

export const checkAuth = async (req, res, next) => {
    const token = req.cookies.token;

    if(!token){
        return res.status(401).json({
            success: false,
            error: "UNAUTHORISED",
            message: "Not Authenticated, Login Required..."
        })
    }
    try {
        const { email, user } = await userFromToken(token);
        if (!email) {
            return res.status(400).json({
                success: false,
                error: "Bad Request",
                message: "Token does not contain a valid email address."
            })
        }
        if (!user) {
            return res.status(404).json({
                success: false,
                error: "User Not Found",
                message: "No user account found for the provided token."
            })
        }

        touchLastSeen(user.id);
        req.user = user;
        next();
    } catch (error) {
        if (
            error?.name === 'TokenExpiredError' ||
            error?.name === 'JsonWebTokenError' ||
            error?.name === 'NotBeforeError'
        ) {
            return res.status(401).json({
                success: false,
                error: "UNAUTHORISED",
                message: "Invalid or expired authentication token. Please login again."
            });
        }
        console.error(error);
        return res.status(500).json({
            success: false,
            error: "AuthenticationServiceError",
            message: "Unable to verify authentication token due to a server error. Please try again."
        });
    }

}
