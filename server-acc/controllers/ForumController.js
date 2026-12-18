import dotenv from 'dotenv';
dotenv.config();
import prisma from '../config/db.js';
import notifyOnNewPost from '../utils/mail/sendExperiencePost.js';
import sendCommentNotification from '../utils/mail/sendCommentNotification.js';
import sendReplyNotification from '../utils/mail/sendReplyNotification.js';

import { getPublicUrl } from '../utils/signedUrl.js';
import { storage } from '../config/minio.js';
import { withOpenRoles } from '../services/careers/companies/openRoles.js';
import { experienceCompanyId } from '../services/careers/companies/experienceCompany.js';
import { reportData } from '../services/careers/companies/seniorReports.js';
import { sendError } from '../services/careers/errors.js';
import { isCareerAdmin } from '../middlewares/careers/requireCareerAdmin.js';
import { resolveUserPhotos } from '../services/profile/photos.js';

// Public endpoint: returns posts by status (default: PUBLISHED) with server-side pagination
export const getAllPosts = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const requestedStatus = req.query.status;
    const domain = req.query.domain;
    const search = (req.query.search || "").trim();
    const userId = req.user?.id;
    const canViewAll = isCareerAdmin(req.user);

    if (!canViewAll && requestedStatus && requestedStatus !== 'PUBLISHED') {
        return res.status(403).json({
            success: false,
            error: "FORBIDDEN",
            message: "Access Denied: Only career admins can view unpublished posts."
        });
    }

    const status = canViewAll ? (requestedStatus || 'PUBLISHED') : 'PUBLISHED';
    const whereClause = status === 'ALL' ? {} : { status: status };
    if (domain && domain !== 'All') {
        if (domain === 'Uncategorized') {
            whereClause.OR = [
                { domain: null },
                { domain: '' }
            ];
        } else if (domain === 'Other') {
            whereClause.domain = 'Other';
        } else {
            whereClause.domain = domain;
        }
    }

    if (search) {
        whereClause.AND = [
            ...(whereClause.AND || []),
            {
                OR: [
                    { title: { contains: search, mode: 'insensitive' } },
                    { uploadedBy: { is: { displayName: { contains: search, mode: 'insensitive' } } } },
                ],
            },
        ];
    }

    try {
        const [result, total] = await Promise.all([
            prisma.experience.findMany({
                skip: (page - 1) * limit,
                take: limit,
                where: whereClause,
                orderBy: {
                    updatedAt: 'desc'
                },
                include: {
                    uploadedBy: {
                        select: { id: true, displayName: true, photoURL: true }
                    },
                    company: { select: { id: true, name: true, slug: true } },
                    likes: {
                        select: { userId: true }
                    },
                    bookmarks: userId ? {
                        where: { userId },
                        select: { userId: true }
                    } : false,
                    _count: {
                        select: { likes: true, comments: true },
                    }
                }
            }),
            prisma.experience.count({
                where: whereClause
            })
        ]);

        const resultWithUrls = await Promise.all(
            result.map(async (post) => {
                let resolvedResumeUrl = null;
                if (post.resumeUrl) {
                    try {
                        resolvedResumeUrl = await getPublicUrl({
                            bucketName: process.env.MINIO_BUCKET_NAME,
                            filePath: post.resumeUrl,
                        });
                    } catch(err) {
                        console.error("Failed to resolve presigned URL for resume", err);
                    }
                }
                return {
                    ...post,
                    resumeUrl: resolvedResumeUrl || post.resumeUrl,
                    resumeFilePath: post.resumeUrl
                };
            })
        );

        return res.status(200).json({
            success: true,
            message: "Data fetched Successfully",
            // Authors' stored photo keys become viewable URLs (null when there is none).
            data: await resolveUserPhotos(await withOpenRoles(resultWithUrls, { user: req.user })),
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        })
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            error: "Internal Server Error",
            message: "Something went wrong. Please try again later."
        })
    }
}



// export const getMyPosts = async (req, res) => {
//     const userId = req.user.id;

//     try {
//         const result = await prisma.experience.findMany({
//             where: {
//                 uploadedById: userId,
//             }
//         })

//         return res.status(200).json({
//             success: true,
//             message: "Data Fetched Successfully",
//             data: result,
//         })
//     } catch (error) {
//         console.log(error);
//         return res.status(500).json({
//             success: false,
//             error: "Internal Server Error",
//             message: "Something went wrong. Please try again later."
//         })
//     }
// }


export const addpost = async (req, res) => {
    const { title, description, status, experienceType, domain, resumeUrl } = req.body;
    const user = req.user;
    const admin = isCareerAdmin(user);
    if (!title || !description) {
        return res.status(400).json({
            success: false,
            error: "BadRequest",
            message: "Validation failed. Required fields are missing."
        })
    }
    if (!admin && status && status !== 'DRAFT') {
        return res.status(403).json({
            success: false,
            error: "FORBIDDEN",
            message: "Only career admins can publish posts directly."
        });
    }
    const resolvedStatus = admin ? (status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT') : 'DRAFT';
    let companyId;
    try { companyId = await experienceCompanyId(req.body.companyId); } catch (err) { return sendError(res, err, 'addpost companyId'); }
    let report;
    try { report = reportData(req.body); } catch (err) { return sendError(res, err, 'addpost report'); }
    try {
        const experience = await prisma.experience.create({
            data: {
                title: title,
                description: description,
                status: resolvedStatus,
                experienceType: experienceType,
                domain: domain,
                resumeUrl: resumeUrl || null,
                companyId,
                ...report,
                uploadedById: user.id
            }
        })

        

        return res.status(201).json({
            success: true,
            message: "Successfully Created Post.",
            data: experience
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success: false,
            error: "ServerError",
            message: "Unable to create post due to a server error. Please try again."
        })
    }
}

export const deletePost = async (req, res) => {
    const postId = parseInt(req.params.id);
    const user = req.user;

    if (!postId) {
        return res.status(400).json({
            success: false,
            error: "BadRequest",
            message: "Post ID is required."
        })
    }

    try {
        const post = await prisma.experience.findUnique({
            where: {
                id: postId,
            }
        })

        if (!post) {
            return res.status(404).json({
                success: false,
                error: "NotFound",
                message: "Post not found."
            })
        }

        await prisma.experience.delete({
            where: {
                id: postId,
            }
        })

        return res.status(200).json({
            success: true,
            message: "Post deleted successfully."
        })
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            error: "ServerError",
            message: "Unable to delete post due to a server error. Please try again."
        })
    }
}

export const editPost = async (req, res) => {
    const postId = parseInt(req.params.id, 10);
    const user = req.user;
    const admin = isCareerAdmin(user);
    const { title, description, experienceType, status, domain, resumeUrl } = req.body;
    if (!postId || Number.isNaN(postId)) {
        return res.status(400).json({
            success: false,
            error: "BadRequest",
            message: "Post ID is required."
        })
    }
    let companyId;
    try { companyId = await experienceCompanyId(req.body.companyId); } catch (err) { return sendError(res, err, 'editPost companyId'); }
    let report;
    try { report = reportData(req.body); } catch (err) { return sendError(res, err, 'editPost report'); }
    try {
        const post = await prisma.experience.findUnique({
            where: {
                id: postId,
            },
            include: {
                    uploadedBy: {
                        select: { id: true, displayName: true }
                    },
            },
        })
        if (!post) {
            return res.status(404).json({
                success: false,
                error: "NotFound",
                message: "post not found."
            })
        }
        if (!admin && status !== undefined && status !== post.status) {
            return res.status(403).json({
                success: false,
                error: "FORBIDDEN",
                message: "Only career admins can change post publication status."
            });
        }
        const resolvedStatus = admin && status !== undefined ? status : post.status;
        const dataToUpdate = {
            title,
            description,
            experienceType,
            status: resolvedStatus,
            domain,
            companyId,
            ...report
        };
        if (resumeUrl !== undefined) {
            // Delete old resume from MinIO if it's replaced
            if (post.resumeUrl && post.resumeUrl !== resumeUrl) {
                try {
                    await storage.removeObject(process.env.MINIO_BUCKET_NAME, post.resumeUrl);
                } catch (err) {
                    console.error("Failed to delete old resume from MinIO during update:", err);
                }
            }
            dataToUpdate.resumeUrl = resumeUrl;
        }

        const updatedPost = await prisma.experience.update({
            where: {
                id: postId,
            },
            data: dataToUpdate
        })

        // Careers B-49: only when it goes live, so editing a published experience doesn't email everyone again.
        if(resolvedStatus === "PUBLISHED" && post.status !== "PUBLISHED"){
            notifyOnNewPost({ experienceId: postId, displayName: post.uploadedBy?.displayName || 'Anonymous', experienceTitle: title, experienceType: experienceType, company: domain || 'N/A' })
        }

        return res.status(201).json({
            success: true,
            message: "post updated successfully.",
            data: updatedPost
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            success: false,
            error: "ServerError",
            message: "Unable to update post due to a server error. Please try again."
        })
    }
}

export const addComment = async (req, res) => {
    const user = req.user;
    const { content, postId, parentId } = req.body;

    if (!postId || !content) {
        return res.status(400).json({
            success: false,
            error: "BadRequest",
            message: "Miising required fields."
        })
    }

    try {
        const post = await prisma.experience.findUnique({
            where: {
                id: postId
            },
            include:{
                uploadedBy:true
            }
        })
        if (!post) {
            return res.status(404).json({
                success: false,
                error: "NotFound",
                message: "post not found."
            })
        }
        if (post.status !== 'PUBLISHED' && !isCareerAdmin(user) && post.uploadedById !== user.id) {
            return res.status(403).json({
                success: false,
                error: "FORBIDDEN",
                message: "Not authorized to comment on an unpublished post."
            });
        }
        if (!parentId) {
            await prisma.$transaction(async (tx) => {
                const comment = await tx.comment.create({
                    data: {
                        content: content,
                        postId: postId,
                        userId: user.id
                    }
                })
                await tx.comment.update({
                    where: {
                        id: comment.id,
                    },
                    data: { rootId: comment.id }
                })
            });
            try {
                await sendCommentNotification({
                    to: post.uploadedBy.email,
                    postAuthorName: post.uploadedBy.displayName,
                    commenterName: user.displayName,
                    postTitle: post.title,
                });
            } catch (notifyErr) {
                console.error("Failed to send comment notification:", notifyErr);
            }
        } else {
            const comment = await prisma.comment.findUnique({
                where: {
                    id: parentId
                },
                include:{
                    user:true
                }
            })
            if (!comment) {
                return res.status(404).json({
                    success: false,
                    error: "NotFound",
                    message: "comment not found."
                })
            }
            if (parentId !== comment.rootId) {
                return res.status(400).json({
                    success: false,
                    message: "You can't reply to this comment."
                })
            }
            await prisma.comment.create({
                data: {
                    content: content,
                    postId: postId,
                    userId: user.id,
                    parentId: parentId,
                    rootId: parentId,
                }
            })
            try {
                await sendReplyNotification({
                    to: comment.user.email,
                    commentAuthorName: comment.user.displayName,
                    replierName: user.displayName,
                    postTitle: post.title,
                });
            } catch (notifyErr) {
                console.error("Failed to send reply notification:", notifyErr);
            }
        }

        return res.status(201).json({
            success: true,
            message: "comment added successfully."
        })
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            error: "ServerError",
            message: "Unable to comment due to a server error. Please try again."
        })
    }
}

export const getComments = async (req, res) => {
    const postId = parseInt(req.params.id);
    const page = parseInt(req.query.page);
    const limit = parseInt(req.query.limit);
    const parentId = parseInt(req.query.parentId);

    if (!postId) {
        return res.status(400).json({
            success: false,
            message: "Bad Request, Missing Required Fields."
        })
    }

    try {
        const post = await prisma.experience.findUnique({
            where: {
                id: postId,
            }
        });

        if (!post) {
            return res.status(404).json({
                success: false,
                message: "Post not Found."
            })
        }
        if (post.status !== 'PUBLISHED' && !isCareerAdmin(req.user) && post.uploadedById !== req.user?.id) {
            return res.status(403).json({
                success: false,
                error: "FORBIDDEN",
                message: "Not authorized to view comments on an unpublished post."
            });
        }

        if (parentId) {
            const replies = await prisma.comment.findMany({
                where: {
                    parentId: parentId,
                },
                orderBy: {
                    updatedAt: "asc"
                },
                include: {
                    user: {
                        select: { id: true, displayName: true, photoURL: true }
                    }
                }
            })
            
            return res.status(200).json({
                success: true,
                message: "Replies fetched successfully",
                data: await resolveUserPhotos(replies),
            })

        }

        const comments = await prisma.comment.findMany({
            skip: (page - 1) * limit,
            take: limit,
            where: {
                postId: postId,
                parentId: null,
            },
            orderBy: {
                updatedAt: "desc"
            },
            include: {
                user: {
                    select: { id: true, displayName: true, photoURL: true }
                },
                _count: {
                    select: { replies: true }
                }
            }
        })

        return res.status(200).json({
            success: true,
            message: "Comments fetched successfully.",
            data: await resolveUserPhotos(comments),
        })
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error."
        })
    }
}

export const deleteComment = async (req, res) => {
    const commentId = parseInt(req.params.id);
    const userId = req.user.id;

    if (!commentId) {
        return res.status(400).json({
            success: false,
            error: "BadRequest",
            message: "Comment ID is required."
        })
    }

    try {
        const comment = await prisma.comment.findUnique({
            where: { id: commentId }
        });

        if (!comment) {
            return res.status(404).json({
                success: false,
                error: "NotFound",
                message: "Comment not found."
            })
        }

        if (comment.userId !== userId && !isCareerAdmin(req.user)) {
            return res.status(403).json({
                success: false,
                error: "Forbidden",
                message: "You can only delete your own comments."
            })
        }

        await prisma.comment.delete({
            where: { id: commentId }
        })

        return res.status(200).json({
            success: true,
            message: "Comment Deleted Successfully."
        })
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            error: "ServerError",
            message: "Unable to delete comment due to a server error. Please try again."
        })
    }
}

export const togglePostLike = async (req, res) => {
    const postId = parseInt(req.params.id);
    const userId = req.user.id;
    if (!postId) {
        return res.status(400).json({
            success: false,
            error: "BadRequest",
            message: "Missing required fields."
        })
    }

    try {
        const post = await prisma.experience.findUnique({
            where: {
                id: postId,
            }
        })
        if (!post) {
            return res.status(404).json({
                success: false,
                error: "NotFound",
                message: "post not found."
            })
        }
        const count = await prisma.$transaction(async (tx) => {
            const isLiked = await tx.like.findUnique({
                where: {
                    userId_postId: {
                        postId: postId,
                        userId: userId,
                    }
                }
            });

            if (isLiked) {
                await tx.like.delete({
                    where: { id: isLiked.id }
                });
            } else {
                await tx.like.create({
                    data: {
                        postId: postId,
                        userId: userId,
                    }
                });
            }

            // Return the updated like count
            return tx.like.count({ where: { postId: postId } });
        });

        return res.status(200).json({
            success: true,
            message: "Like toggled.",
            likesCount: count
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            error: "ServerError",
            message: "Unable to toggle like due to a server error. Please try again."
        });
    }
}

export const togglePostBookmark = async (req, res) => {
    const postId = parseInt(req.params.id);
    const userId = req.user.id;

    if (!postId) {
        return res.status(400).json({
            success: false,
            error: "BadRequest",
            message: "Missing required fields."
        });
    }

    try {
        const post = await prisma.experience.findUnique({
            where: { id: postId },
        });

        if (!post) {
            return res.status(404).json({
                success: false,
                error: "NotFound",
                message: "post not found."
            });
        }

        const isBookmarked = await prisma.bookmark.findUnique({
            where: {
                userId_postId: {
                    postId,
                    userId,
                },
            },
        });

        if (isBookmarked) {
            await prisma.bookmark.delete({
                where: { id: isBookmarked.id },
            });
        } else {
            await prisma.bookmark.create({
                data: {
                    postId,
                    userId,
                },
            });
        }

        const bookmarked = await prisma.bookmark.findUnique({
            where: {
                userId_postId: {
                    postId,
                    userId,
                },
            },
            select: { id: true },
        });

        return res.status(200).json({
            success: true,
            message: "Bookmark toggled.",
            bookmarked: !!bookmarked,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            error: "ServerError",
            message: "Unable to toggle bookmark due to a server error. Please try again."
        });
    }
}

export const addOrUpdateResume = async (req, res) => {
    const postId = parseInt(req.params.id);
    const { resumeUrl } = req.body;
    
    if (!postId || !resumeUrl) {
        return res.status(400).json({ success: false, message: "Missing postId or resumeUrl." });
    }

    try {
        const post = await prisma.experience.findUnique({ where: { id: postId } });
        if (!post) {
            return res.status(404).json({ success: false, message: "Post not found." });
        }
        
        if (post.resumeUrl && post.resumeUrl !== resumeUrl) {
            try {
                await storage.removeObject(process.env.MINIO_BUCKET_NAME, post.resumeUrl);
            } catch (err) {
                console.error("Failed to delete old resume from MinIO:", err);
            }
        }
        
        const updatedPost = await prisma.experience.update({
            where: { id: postId },
            data: { resumeUrl: resumeUrl }
        });

        return res.status(200).json({ success: true, message: "Resume updated successfully.", data: updatedPost });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error." });
    }
};

export const deleteResume = async (req, res) => {
    const postId = parseInt(req.params.id);
    
    if (!postId) {
        return res.status(400).json({ success: false, message: "Missing postId." });
    }

    try {
        const post = await prisma.experience.findUnique({ where: { id: postId } });
        if (!post) {
            return res.status(404).json({ success: false, message: "Post not found." });
        }
        
        if (post.resumeUrl) {
            try {
                await storage.removeObject(process.env.MINIO_BUCKET_NAME, post.resumeUrl);
            } catch (err) {
                console.error("Failed to delete resume from MinIO:", err);
            }
        }
        
        const updatedPost = await prisma.experience.update({
            where: { id: postId },
            data: { resumeUrl: null }
        });

        return res.status(200).json({ success: true, message: "Resume deleted successfully.", data: updatedPost });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error." });
    }
};