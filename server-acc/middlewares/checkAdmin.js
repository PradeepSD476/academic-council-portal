export const checkAdmin = async (req, res, next) => {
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
        const allowedRoles = ['RESOURCE_ADMIN', 'ANNOUNCEMENT_ADMIN', 'SUPER_ADMIN', 'FACULTY']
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