import { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import AuthContext from "../../context/auth/authContext";
import { profileApi } from "../../api/profileApi";
import UserAvatar from "../../components/profile/UserAvatar";
import { LoadError, Loading, SettingsCard, SettingsPage, SettingsRow, SettingsSection } from "./components";

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export default function ProfileSettings() {
  const { user, updateUser } = useContext(AuthContext);
  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState("");
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState("");
  const [revision, setRevision] = useState(0);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    profileApi.me(controller.signal)
      .then((data) => { setProfile(data); updateUser(data); })
      .catch((err) => {
        if (!controller.signal.aborted) setProfileError(err.response?.data?.message || "Unable to load your profile. Please try again.");
      });
    profileApi.courses(controller.signal)
      .then(setCourses)
      .catch(() => { if (!controller.signal.aborted) setCoursesError("Unable to load your courses."); })
      .finally(() => { if (!controller.signal.aborted) setCoursesLoading(false); });
    return () => controller.abort();
  }, [user.id, updateUser, retry]);

  const retryLoad = () => {
    setProfileError(""); setCoursesError(""); setCoursesLoading(true); setRetry((value) => value + 1);
  };
  const saved = (updated) => {
    setProfile(updated); updateUser(updated); setRevision((value) => value + 1);
  };

  return (
    <SettingsPage title="Profile">
      {profileError ? (
        <LoadError message={profileError} onRetry={retryLoad} />
      ) : profile ? (
        <ProfileForm key={revision} profile={profile} onSaved={saved} />
      ) : (
        <Loading label="Loading profile…" />
      )}

      <SettingsSection title="Current courses" description="Courses shown in My Courses for your branch, programme, and academic year.">
        {coursesLoading ? (
          <Loading label="Loading courses…" />
        ) : coursesError ? (
          <LoadError message={coursesError} onRetry={retryLoad} />
        ) : courses.length ? (
          <SettingsCard>
            {courses.map((course) => (
              <Link
                key={course.id}
                to={`/dashboard/courses/${course.id}`}
                className="group -mx-4 flex items-center justify-between gap-3 px-4 py-3 first:rounded-t-xl last:rounded-b-xl hover:bg-slate-50"
              >
                <span className="min-w-0">
                  <span className="block text-[13px] font-medium text-slate-900">{course.name}</span>
                  <span className="block text-xs text-slate-500">{course.courseCode}</span>
                </span>
                <ChevronRight size={16} className="shrink-0 text-slate-400 group-hover:text-slate-700" aria-hidden="true" />
              </Link>
            ))}
          </SettingsCard>
        ) : (
          <SettingsCard><p className="py-4 text-[13px] text-slate-500">No current courses are available for your profile.</p></SettingsCard>
        )}
      </SettingsSection>
    </SettingsPage>
  );
}

// Name and photo are editable; academic details are read-only. Changes are saved together.
function ProfileForm({ profile, onSaved }) {
  const [name, setName] = useState(profile.displayName || "");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const input = useRef(null);
  const hasChanges = name.trim() !== (profile.displayName || "") || Boolean(file) || removePhoto;
  const displayedPhoto = removePhoto ? null : file ? preview : profile.photoURL;

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const clearFileInput = () => { if (input.current) input.current.value = ""; };

  function choosePhoto(event) {
    const selected = event.target.files?.[0];
    if (!selected) return;
    if (!PHOTO_TYPES.includes(selected.type)) {
      toast.error("Choose a JPEG, PNG, or WebP photo."); clearFileInput(); return;
    }
    if (selected.size === 0 || selected.size > MAX_PHOTO_BYTES) {
      toast.error("Choose a nonempty photo up to 5 MB."); clearFileInput(); return;
    }
    setFile(selected); setPreview(URL.createObjectURL(selected)); setRemovePhoto(false);
  }

  function dropPhoto() {
    setFile(null); setPreview(null); setRemovePhoto(Boolean(profile.photoURL)); clearFileInput();
  }

  function cancel() {
    setName(profile.displayName || ""); setFile(null); setPreview(null); setRemovePhoto(false); clearFileInput();
  }

  async function save(event) {
    event.preventDefault();
    if (!name.trim()) { toast.error("Please enter your name."); return; }
    setSaving(true);
    try {
      const updates = { displayName: name.trim() };
      if (file) updates.photoURL = await profileApi.upload(file);
      else if (removePhoto) updates.photoURL = null;
      onSaved(await profileApi.update(updates));
      toast.success("Profile updated successfully.");
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save}>
      <fieldset disabled={saving} className="min-w-0 disabled:opacity-75">
        <SettingsCard>
          <SettingsRow label="Profile picture" description="JPEG, PNG, or WebP · up to 5 MB">
            <div className="flex items-center gap-3 sm:justify-end">
              <input ref={input} type="file" accept={PHOTO_TYPES.join(",")} onChange={choosePhoto} className="sr-only" aria-label="Choose profile photo" />
              <button type="button" onClick={() => input.current?.click()} className="text-xs font-medium text-slate-600 hover:text-slate-950 cursor-pointer">
                {displayedPhoto ? "Change" : "Upload"}
              </button>
              {displayedPhoto && (
                <button type="button" onClick={dropPhoto} className="text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer">Remove</button>
              )}
              <UserAvatar user={profile} src={displayedPhoto} className="h-9 w-9 rounded-full text-sm" />
            </div>
          </SettingsRow>
          <SettingsRow label="Email">
            <span className="break-all text-[13px] font-medium text-slate-900">{profile.email}</span>
          </SettingsRow>
          <SettingsRow label="Full name" htmlFor="profile-name">
            <input
              id="profile-name"
              type="text"
              autoComplete="name"
              value={name}
              maxLength={100}
              required
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[13px] text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-56"
            />
          </SettingsRow>
          <SettingsRow label="Roll number" description="From your institute records">
            <ReadOnlyValue value={profile.rollNo} />
          </SettingsRow>
          <SettingsRow label="Branch" description="From your institute records">
            <ReadOnlyValue value={profile.branchName} />
          </SettingsRow>
        </SettingsCard>

        {hasChanges && (
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={cancel} className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">Cancel</button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-3 py-1.5 text-[13px] font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              {saving && <Loader2 size={14} className="animate-spin" />}
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        )}
      </fieldset>
    </form>
  );
}

function ReadOnlyValue({ value }) {
  return <span className="text-[13px] font-medium text-slate-900">{value || <span className="font-normal text-slate-400">Not available</span>}</span>;
}
