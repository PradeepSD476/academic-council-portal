import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { researchVaultApi } from "../../api/researchVaultApi";
import { errorMessage } from "./researchVault";

const without = (set, id) => new Set([...set].filter((x) => String(x) !== String(id)));
const has = (set, id) => [...set].some((x) => String(x) === String(id));

// Followed faculty and research areas, and saved positions, for the signed-in student.
// Following is immediate; unfollowing asks first (see `pendingUnfollow`). Saving a position
// updates the UI straight away and rolls back if the server refuses.
export function useFollows(areas = []) {
  const [facultyIds, setFacultyIds] = useState(() => new Set());
  const [areaIds, setAreaIds] = useState(() => new Set());
  const [savedIds, setSavedIds] = useState(() => new Set());
  const [pendingUnfollow, setPendingUnfollow] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    researchVaultApi.getFollows()
      .then(({ data }) => {
        setFacultyIds(new Set(data.data?.facultyIds || []));
        setAreaIds(new Set(data.data?.areaIds || []));
      })
      .catch(() => {})
      .finally(() => setReady(true));
    researchVaultApi.getPositionBookmarks()
      .then(({ data }) => setSavedIds(new Set(data.data?.positionIds || [])))
      .catch(() => {});
  }, []);

  // Tags sometimes carry an area's name instead of its id; look the id up when we can.
  const resolveAreaId = useCallback((id, name) => {
    const numeric = Number(id);
    if (numeric) return numeric;
    const key = String(name || id).toLowerCase().trim();
    return areas.find((a) => a.name?.toLowerCase().trim() === key || a.slug?.toLowerCase().trim() === key)?.id ?? id;
  }, [areas]);

  const follow = async (kind, rawId, name = "") => {
    const isFaculty = kind === "faculty";
    const id = isFaculty ? rawId : resolveAreaId(rawId, name);
    if (has(isFaculty ? facultyIds : areaIds, id)) {
      setPendingUnfollow({ kind, id, name });
      return;
    }
    try {
      if (isFaculty) await researchVaultApi.followFaculty(id);
      else await researchVaultApi.followArea(id);
      (isFaculty ? setFacultyIds : setAreaIds)((current) => new Set(current).add(id));
      toast.success(`Following ${name || "it"}.`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const confirmUnfollow = async () => {
    if (!pendingUnfollow) return;
    const { kind, id, name } = pendingUnfollow;
    try {
      if (kind === "faculty") await researchVaultApi.unfollowFaculty(id);
      else await researchVaultApi.unfollowArea(id);
      (kind === "faculty" ? setFacultyIds : setAreaIds)((current) => without(current, id));
      toast.success(`Unfollowed ${name || "it"}.`);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPendingUnfollow(null);
    }
  };

  const toggleSaved = async (positionId) => {
    const wasSaved = savedIds.has(positionId);
    const flip = (current) => {
      const next = new Set(current);
      if (wasSaved) next.delete(positionId);
      else next.add(positionId);
      return next;
    };
    setSavedIds(flip);
    try {
      if (wasSaved) await researchVaultApi.unbookmarkPosition(positionId);
      else await researchVaultApi.bookmarkPosition(positionId);
      toast.success(wasSaved ? "Removed from saved positions." : "Position saved. Find it under Following.");
    } catch (error) {
      setSavedIds((current) => {
        const next = new Set(current);
        if (wasSaved) next.add(positionId);
        else next.delete(positionId);
        return next;
      });
      toast.error(errorMessage(error));
    }
  };

  return {
    ready,
    facultyIds,
    areaIds,
    savedIds,
    isFollowingFaculty: (id) => has(facultyIds, id),
    follow,
    toggleSaved,
    pendingUnfollow,
    confirmUnfollow,
    cancelUnfollow: () => setPendingUnfollow(null),
  };
}
