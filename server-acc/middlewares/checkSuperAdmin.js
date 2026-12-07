export const checkSuperAdmin = async (req, res, next) => {
    const user = req.user;
    try {
        if (!user || !user.role) {
            return res.status(401).json({
                success: false,
                error: "UNAUTHORISED",
                message: "Not Authenticated, Login Required..."
            });
        }
        const role = user.role;
        const allowedRoles = ['SUPER_ADMIN', 'FACULTY']
        if(allowedRoles.includes(role)){
            next();
        }
        else{
            return res.status(403).json({
            success: false,
            message: "Access Denied: Insufficient Permissions..."
        })
        }
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            error: "AccessServiceError",
            message: "Unable to verify Access due to a server error. Please try again."
        });
    }
}

export const checkOnlySuperAdmin = async (req, res, next) => {
    if (!req.user || !req.user.role) {
        return res.status(401).json({
            success: false,
            error: "UNAUTHORISED",
            message: "Not Authenticated, Login Required..."
        });
    }
    if (req.user.role === 'SUPER_ADMIN') {
        return next();
    }
    return res.status(403).json({
        success: false,
        error: "FORBIDDEN",
        message: "Access Denied: Only SUPER_ADMIN can perform this action."
    });
};