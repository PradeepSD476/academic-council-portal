import prisma from '../config/db.js';
import { safeUser, safeUserSelect } from '../services/profile/photos.js';
import { ALL_ROLES, ROLE_MANAGEMENT_ROLES, hasRole } from '../constants/roles.js';

const activityWindows = new Map([
    ['online', 60 * 1000],
    ['1h', 60 * 60 * 1000],
    ['24h', 24 * 60 * 60 * 1000],
    ['7d', 7 * 24 * 60 * 60 * 1000],
    ['30d', 30 * 24 * 60 * 60 * 1000],
]);

// Roles the users list can be filtered by, including faculty accounts waiting for approval.
const FILTERABLE_ROLES = [...ALL_ROLES, 'PENDING_FACULTY'];

export const getUsers = async (req, res) => {
    const page = parseInt(req.query.page);
    const limit = parseInt(req.query.limit);
    const search = req.query.search?.trim() || "";
    const activity = req.query.activity ?? (req.query.online === 'true' ? 'online' : 'all');
    const role = req.query.role?.trim() || "";
    if (role && !FILTERABLE_ROLES.includes(role)) {
        return res.status(400).json({
            success: false,
            error: "Bad Request",
            message: "Unknown role filter."
        });
    }
    if (activity !== 'all' && !activityWindows.has(activity)) {
        return res.status(400).json({
            success: false,
            error: "Bad Request",
            message: "Activity must be one of: all, online, 1h, 24h, 7d, 30d."
        });
    }
    if (!page || !limit) {
        return res.status(400).json({
            success: false,
            error: "Bad Request",
            message: "Pagination parameters 'page' and 'limit' are required."
        })
    }
    if (page < 1 || limit < 1) {
        return res.status(422).json({
            success: false,
            error: "Unprocessable Entity",
            message: "Pagination parameters must be positive integers. 'page' and 'limit' must be 1 or greater."
        })
    }
    try {
    const whereClause = {};

    if (search) {
        whereClause.OR = [
            { displayName: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { branchName: { contains: search, mode: 'insensitive' } },
            { rollNo: { contains: search, mode: 'insensitive' } },
        ];
    }

    if (role) {
        whereClause.role = role;
    }

    if (activity !== 'all') {
        whereClause.lastseen = { gt: new Date(Date.now() - activityWindows.get(activity)) };
    }

    const total = await prisma.user.count({ where: whereClause });
    const results = await prisma.user.findMany({
    select: safeUserSelect,
    where: whereClause,
    skip: (page - 1) * limit,
    take: limit,
    orderBy: [
        {
            branchName: 'asc'
        },
        {
            id: 'asc'
        }
    ]
});
        return res.status(200).json({
            success: true,
            message: "Data fetched Successfully",
            data: await Promise.all(results.map(safeUser)),
            pagination: { total },
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            error: "Internal Server Error",
            message: "Something went wrong. Please try again later."
        })
    }
}

export const changeRole = async (req, res) => {
    const rawUserId = req.params.id;
    const rawNewRole = req.query.newRole ?? req.body?.newRole;
    const parsedUserId = Number(rawUserId);

    if (!rawUserId || !Number.isInteger(parsedUserId) || parsedUserId < 1 || typeof rawNewRole !== 'string' || !rawNewRole.trim()) {
        return res.status(400).json({
            success: false,
            error: "BadRequest",
            message: "Validation failed. Valid user ID and newRole are required."
        });
    }

    const newRole = rawNewRole.trim();
    if (!ALL_ROLES.includes(newRole)) {
        return res.status(400).json({
            success: false,
            error: "BadRequest",
            message: "Invalid role specified."
        });
    }

    if (!req.user || !req.user.role) {
        return res.status(401).json({
            success: false,
            error: "UNAUTHORISED",
            message: "Authentication required."
        });
    }

    if (!hasRole(req.user, ROLE_MANAGEMENT_ROLES)) {
        return res.status(403).json({
            success: false,
            error: "FORBIDDEN",
            message: "Access Denied: Only SUPER_ADMIN can assign or modify user roles."
        });
    }

    if (parsedUserId === req.user.id) {
        return res.status(403).json({
            success: false,
            error: "FORBIDDEN",
            message: "Users cannot change their own role."
        });
    }

    try {
        const person = await prisma.user.findUnique({
            where: {
                id: parsedUserId,
            }
        });
        if (!person) {
            return res.status(404).json({
                success: false,
                error: "NotFound",
                message: "User not found."
            });
        }
        await prisma.user.update({
            where: {
                id: parsedUserId,
            },
            data: {
                role: newRole
            }
        });
        return res.status(200).json({
            success: true,
            message: "User updated successfully."
        });
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            error: "ServerError",
            message: "Unable to change role due to a server error. Please try again."
        });
    }
}

export const getMe = async (req, res) => {
    const user = req.user;
    try {
        return res.status(200).json({
            success: true,
            message: "My Details Fetched Successfully...",
            data: await safeUser(user)
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success: false,
            error: "ServerError",
            message: "Unable to fetch user details due to a server error. Please try again."
        })
    }
}
