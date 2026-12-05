-- Give every existing user an all-off settings row. Rows users already saved are left alone.
INSERT INTO "UserNotificationSettings"
    ("userId", "resourcesEnabled", "careerVaultExperiencesEnabled", "jobsInternshipsEnabled", "announcementsEnabled", "updatedAt")
SELECT u."id", false, false, false, false, CURRENT_TIMESTAMP
FROM "User" u
ON CONFLICT ("userId") DO NOTHING;
