// Shared data helpers for Career Vault experiences (the seniors' interview/internship posts).
import { useRef } from "react";
import toast from "react-hot-toast";
import { forumApi } from "../../api/forumApi";

export const EXPERIENCE_TYPES = [
  { value: "INTERNSHIP", label: "Internship" },
  { value: "PLACEMENT", label: "Placement" },
  { value: "STARTUP", label: "Startup" },
];

export const DOMAINS = ["CS", "ME", "ECE", "EE", "Quant", "Civil", "Chemical", "Consulting", "Product", "Other"];

export const typeLabel = (value) => EXPERIENCE_TYPES.find((t) => t.value === value)?.label;

export const experiencePath = (id) => `/dashboard/career-vault/experiences/${id}`;

// The API returns likes as a list of user ids and bookmarks filtered to the current user.
export function normalizeExperience(post) {
  return {
    ...post,
    authorName: post.uploadedBy?.displayName || post.authorName || "Unknown",
    authorPhoto: post.uploadedBy?.photoURL || null,
    uploadedById: post.uploadedById ?? post.uploadedBy?.id ?? null,
    likes: post._count?.likes ?? 0,
    likedBy: post.likes?.map((like) => like.userId) || [],
    commentCount: post._count?.comments ?? 0,
    isBookmarked: (post.bookmarks?.length || 0) > 0,
  };
}

// All published experiences. The list filters and pages them on the client, and the API has no
// single-post endpoint, so the post page reads from the same list.
export async function fetchExperiences() {
  const response = await forumApi.getPosts(1, 1000, "PUBLISHED");
  return (response.data.data || []).map(normalizeExperience);
}

// Plain text from the stored rich-text HTML, for list previews.
export function plainText(html = "") {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
}

// True when rich-text HTML has no visible text (an empty editor still holds tags like <br>).
export const isBlank = (html = "") => !plainText(html);

// The photo to show for an author. Until the server sends author photos, the signed-in user's
// own posts and comments can still use the photo from their session.
export const authorPhoto = (photoURL, authorId, me) => photoURL || (me && authorId === me.id ? me.photoURL : null);

// "Feb 16, 2026"
export const shortDate = (date) =>
  date ? new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";

// Upvote and bookmark toggles. Both flip the post right away and flip it back if the request
// fails; flipping twice restores the original, so no snapshot is needed.
const flipLike = (post, userId) => {
  const liked = post.likedBy.includes(userId);
  return {
    ...post,
    likes: post.likes + (liked ? -1 : 1),
    likedBy: liked ? post.likedBy.filter((id) => id !== userId) : [...post.likedBy, userId],
  };
};
const flipBookmark = (post) => ({ ...post, isBookmarked: !post.isBookmarked });

// `update(id, fn)` replaces one post with fn(post) wherever the caller keeps it.
export function useExperienceActions(update, userId) {
  const pending = useRef(new Set());

  const run = async (kind, id, flip, request, failure) => {
    const key = `${kind}:${id}`;
    if (pending.current.has(key)) return;
    pending.current.add(key);
    update(id, flip);
    try {
      const confirmed = await request();
      update(id, (post) => ({ ...post, ...confirmed }));
    } catch {
      update(id, flip);
      toast.error(failure);
    } finally {
      pending.current.delete(key);
    }
  };

  return {
    like: (id) => run("like", id, (post) => flipLike(post, userId),
      async () => ({ likes: (await forumApi.toggleLike(id)).data.likesCount }),
      "Couldn't update your upvote. Please try again."),
    bookmark: (id) => run("bookmark", id, flipBookmark,
      async () => ({ isBookmarked: Boolean((await forumApi.toggleBookmark(id)).data.bookmarked) }),
      "Couldn't update the bookmark. Please try again."),
  };
}
