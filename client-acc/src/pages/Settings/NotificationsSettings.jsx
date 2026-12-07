import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { profileApi } from "../../api/profileApi";
import { LoadError, Loading, SettingsCard, SettingsPage, SettingsRow, SettingsSection, Toggle } from "./components";

const OPTIONS = [
  { key: "resourcesEnabled", label: "Resources", description: "New resources shared for your courses." },
  { key: "careerVaultExperiencesEnabled", label: "Career Vault experiences", description: "New internship, placement, and startup experiences." },
  { key: "jobsInternshipsEnabled", label: "Jobs and internships", description: "New openings and any saved-search email digests you subscribe to." },
  { key: "announcementsEnabled", label: "Announcements", description: "Saved for future announcement emails. These emails are not available yet." },
];

export default function NotificationsSettings() {
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    profileApi.notificationSettings(controller.signal)
      .then((data) => { if (!controller.signal.aborted) setSettings(data); })
      .catch(() => { if (!controller.signal.aborted) setError("Unable to load notification settings."); });
    return () => controller.abort();
  }, [retry]);

  // Optimistic: flip the switch immediately, roll back if the save fails.
  async function toggle(key) {
    if (saving) return;
    const previous = settings;
    setSettings({ ...settings, [key]: !settings[key] });
    setSaving(key);
    try {
      setSettings(await profileApi.updateNotificationSettings({ [key]: !previous[key] }));
    } catch (err) {
      setSettings(previous);
      toast.error(err.response?.data?.message || "Unable to save this preference. Please try again.");
    } finally {
      setSaving(null);
    }
  }

  return (
    <SettingsPage title="Notifications">
      <SettingsSection
        title="Email notifications"
        description="Choose which portal updates arrive in your inbox. All are off until you turn them on, and changes save automatically."
      >
        {error ? (
          <LoadError message={error} onRetry={() => { setError(""); setRetry((value) => value + 1); }} />
        ) : !settings ? (
          <Loading label="Loading settings…" />
        ) : (
          <SettingsCard>
            {OPTIONS.map(({ key, label, description }) => (
              <SettingsRow key={key} label={label} description={description} labelId={`${key}-label`} descriptionId={`${key}-description`}>
                <Toggle
                  checked={settings[key]}
                  onChange={() => toggle(key)}
                  disabled={Boolean(saving)}
                  busy={saving === key}
                  labelledBy={`${key}-label`}
                  describedBy={`${key}-description`}
                />
              </SettingsRow>
            ))}
          </SettingsCard>
        )}
        <p role="status" aria-live="polite" className="mt-2 min-h-4 px-1 text-xs text-slate-500">{saving ? "Saving preference…" : ""}</p>
      </SettingsSection>

      <SettingsSection title="Always sent" description="Account security emails (such as sign-in codes) and exam reminders are not affected by these settings." />
    </SettingsPage>
  );
}
