import { parseRollNumber } from './extractDetails.js';

export const checkEmailValidity = (email) => {
  if (!email || typeof email !== 'string') {
    const error = new Error("Email is required.");
    error.code = "MISSING_EMAIL";
    throw error;
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail.endsWith('@iitp.ac.in')) {
    const error = new Error('Only @iitp.ac.in email addresses are allowed.');
    error.code = 'NOT_IITP_EMAIL';
    throw error;
  }

  // Format: <name>_<rollNumber>@iitp.ac.in
  // Roll Number format: 2-digit year + 2-digit program + 2-letter branch + 2-digit sequence
  const studentEmailRegex = /^[a-z0-9._%+-]+_([0-9]{4}[a-z]{2}[0-9]{2})@iitp\.ac\.in$/i;
  const match = normalizedEmail.match(studentEmailRegex);

  if (!match) {
    const error = new Error('Invalid email format. Must be like name_rollnumber@iitp.ac.in (e.g. name_2401ai36@iitp.ac.in).');
    error.code = 'INVALID_EMAIL_FORMAT';
    throw error;
  }

  const rollNumber = match[1].toUpperCase();

  // Validate the roll number program codes
  const rollDetails = parseRollNumber(rollNumber);
  if (!rollDetails.valid) {
    const error = new Error(`Invalid roll number: ${rollDetails.error}`);
    error.code = 'INVALID_ROLL_NUMBER';
    throw error;
  }

  return {
    valid: true,
    email: normalizedEmail,
    rollNumber
  };
};
// Roll-number addresses (name_2401ai36@iitp.ac.in) belong to students, whatever their programme.
const ROLL_EMAIL_REGEX = /_[0-9]{4}[a-z]{2}[0-9]{2}@iitp\.ac\.in$/i;
// Faculty and staff addresses: name@, first_last@, first.last@ — letters, digits, ".", "_" and "-".
const FACULTY_EMAIL_REGEX = /^[a-z0-9](?:[a-z0-9._-]{0,62}[a-z0-9])?@iitp\.ac\.in$/;

// Validates an address for faculty sign-up: any @iitp.ac.in address that is not a student's roll address.
export const checkFacultyEmail = (email) => {
  const fail = (code, message) => {
    const error = new Error(message);
    error.code = code;
    throw error;
  };

  if (!email || typeof email !== 'string') fail('MISSING_EMAIL', 'Email is required.');

  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail.endsWith('@iitp.ac.in')) {
    fail('NOT_IITP_EMAIL', 'Only @iitp.ac.in email addresses are allowed.');
  }
  if (ROLL_EMAIL_REGEX.test(normalizedEmail)) {
    fail('STUDENT_EMAIL', 'This looks like a student email. Please sign up as a student instead.');
  }
  if (!FACULTY_EMAIL_REGEX.test(normalizedEmail)) {
    fail('INVALID_EMAIL_FORMAT', 'Enter your institute email, e.g. name@iitp.ac.in.');
  }

  return { valid: true, email: normalizedEmail };
};
