import { useEffect, useState } from "react";
import { researchVaultApi } from "../../../api/researchVaultApi";

// Optimistic view/download counters: bump on click, then settle on the server's number. They
// only ever move up, so a refetch mid-flight can't make them flicker down.
export function useResourceCounters(resource) {
  const [views, setViews] = useState(resource.viewCount ?? 0);
  const [downloads, setDownloads] = useState(resource.downloadCount ?? 0);
  useEffect(() => setViews((v) => Math.max(v, resource.viewCount ?? 0)), [resource.viewCount]);
  useEffect(() => setDownloads((v) => Math.max(v, resource.downloadCount ?? 0)), [resource.downloadCount]);

  const onView = () => {
    setViews((v) => v + 1);
    researchVaultApi.recordResourceView(resource.id)
      .then((res) => {
        if (res.data?.data?.ignored) setViews((v) => Math.max(0, v - 1));
        else if (Number.isFinite(res.data?.data?.viewCount)) setViews(res.data.data.viewCount);
      })
      .catch(() => setViews((v) => Math.max(0, v - 1)));
  };
  // The download endpoint counts the download itself before sending the file.
  const onDownload = () => setDownloads((v) => v + 1);
  return { views, downloads, onView, onDownload };
}
