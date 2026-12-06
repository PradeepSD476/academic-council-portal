import prisma from "../../config/db.js";

export const checkPostOwnership = async (req, res, next) => {
    try {
        const postId = parseInt(req.params.id, 10);
        if (Number.isNaN(postId) || postId < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid post ID."
            });
        }

        const post = await prisma.experience.findUnique({
            where: {
                id: postId
            }
        });

        if (!post) {
            return res.status(404).json({
                success: false,
                message: "Post not found..."
            });
        }

        if (post.uploadedById === req.user.id) {
            return next();
        }

        return next(new Error("FORBIDDEN"));

    } catch (error) {
        return next(error);
    }
};