import prisma from '../config/db.js';
import { resolveUserPhotos } from '../services/profile/photos.js';

// Read-only profile any logged-in user can open, plus that person's public contributions.
// Only the fields below are ever returned; private fields (password, CPI, notification settings…) never are.
const PUBLIC_PROFILE_SELECT = {
  id: true,
  displayName: true,
  photoURL: true,
  email: true,
  rollNo: true,
  branchName: true,
  admissionYear: true,
  program: true,
  role: true,
  createdAt: true,
};

export const ACTIVITY_LIMIT = 10;

const recent = { orderBy: { createdAt: 'desc' }, take: ACTIVITY_LIMIT };

export const getPublicProfile = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ success: false, error: 'BadRequest', message: 'Invalid user id.' });
  }

  try {
    const user = await prisma.user.findUnique({ where: { id }, select: PUBLIC_PROFILE_SELECT });
    if (!user) {
      return res.status(404).json({ success: false, error: 'NotFound', message: 'Profile not found.' });
    }

    // Only content that is already public elsewhere on the portal.
    const experienceWhere = { uploadedById: id, status: 'PUBLISHED' };
    const doubtWhere = { authorId: id, isHidden: false };
    const questionWhere = { authorId: id, parentId: null, resourceId: null };
    const researchExperienceWhere = { uploadedById: id, type: 'EXPERIENCE', status: 'APPROVED' };

    const [
      experiences, experienceCount,
      doubts, doubtCount,
      questions, questionCount,
      researchExperiences, researchExperienceCount,
    ] = await Promise.all([
      prisma.experience.findMany({
        where: experienceWhere,
        select: { id: true, title: true, experienceType: true, createdAt: true, company: { select: { name: true, slug: true } } },
        ...recent,
      }),
      prisma.experience.count({ where: experienceWhere }),
      prisma.doubt.findMany({ where: doubtWhere, select: { id: true, title: true, status: true, createdAt: true }, ...recent }),
      prisma.doubt.count({ where: doubtWhere }),
      prisma.researchDiscussion.findMany({ where: questionWhere, select: { id: true, title: true, content: true, createdAt: true }, ...recent }),
      prisma.researchDiscussion.count({ where: questionWhere }),
      prisma.researchResource.findMany({ where: researchExperienceWhere, select: { id: true, title: true, createdAt: true }, ...recent }),
      prisma.researchResource.count({ where: researchExperienceWhere }),
    ]);

    // Research questions may have no title; fall back to the start of the text.
    const questionItems = questions.map(({ content, ...q }) => ({
      ...q,
      title: q.title || (content || '').replace(/\s+/g, ' ').trim().slice(0, 120) || 'Untitled question',
    }));

    return res.status(200).json({
      success: true,
      data: {
        user: await resolveUserPhotos(user),
        activity: {
          experiences: { total: experienceCount, items: experiences },
          doubts: { total: doubtCount, items: doubts },
          researchQuestions: { total: questionCount, items: questionItems },
          researchExperiences: { total: researchExperienceCount, items: researchExperiences },
        },
      },
    });
  } catch (error) {
    console.error('getPublicProfile failed:', error);
    return res.status(500).json({ success: false, error: 'ServerError', message: "Couldn't load this profile. Please try again." });
  }
};
