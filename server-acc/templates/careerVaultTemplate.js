const PORTAL_URL = 'https://acc.iitp.ac.in';

// Links straight to the experience; login sends a logged-out reader back to it afterwards.
export function experienceUrl(experienceId) {
  const id = Number(experienceId);
  return Number.isInteger(id) && id > 0 ? `${PORTAL_URL}/dashboard/career-vault/experiences/${id}` : PORTAL_URL;
}

export default function careerVaultTemplate({
  name,
  experienceId,
  experienceType,
  experienceTitle,
  company,
}) {
  const safeName = name || 'Student';
  const safeTitle = experienceTitle || 'Experience';
  const subject = `${safeName} | ${safeTitle}`;
  const url = experienceUrl(experienceId);

  return {
    subject: subject,

    text: `
Hello,

${name} has shared their ${experienceType} experience on the Academic & Career Council portal.

Title: "${experienceTitle}"

Read the full experience here:
${url}

Learn from peers, explore preparation strategies, and stay informed.

Regards,
Academic & Career Council
Indian Institute of Technology Patna
    `.trim(),

    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2 style="color: #0b5ed7;">New Career Vault Experience</h2>

        <p>Hello,</p>

        <p>
          <strong>${name}</strong> has shared their 
          <strong>${experienceType}</strong> experience.
        </p>

        <div
          style="
            margin: 20px 0;
            padding: 16px;
            background-color: #f4f6f8;
            border-left: 4px solid #0b5ed7;
          "
        >
          <p style="margin: 0; font-size: 15px;">
            <strong>Title:</strong> "${experienceTitle}"
          </p>
        </div>

        <div
          style="
            margin: 24px 0;
            text-align: center;
          "
        >
          <a
            href="${url}"
            style="
              display: inline-block;
              padding: 12px 20px;
              background-color: #0b5ed7;
              color: white;
              text-decoration: none;
              border-radius: 6px;
              font-weight: bold;
              font-size: 15px;
            "
          >
            Read Experience
          </a>
        </div>

        <p>
          Explore insights, preparation strategies, interview processes, and real experiences shared by fellow students.
        </p>

        <hr style="margin: 24px 0;" />

        <p style="font-size: 12px; color: #777;">
          This is an automated message. Please do not reply.
        </p>

        <p style="font-size: 12px; color: #777;">
          © Academic & Career Council, Indian Institute of Technology Patna
        </p>
      </div>
    `,
  };
}
