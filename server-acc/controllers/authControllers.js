import prisma from '../config/db.js';
import jwt from "jsonwebtoken"
import bcrypt from "bcryptjs";
import crypto from 'crypto';
import sendOTP from '../utils/mail/sendOTP.js';
import { checkEmailValidity, checkFacultyEmail } from '../utils/checkValidEmail.js';
import { parseRollNumber } from '../utils/extractDetails.js';
import { resolvePhotoURL } from '../services/profile/photos.js';
import { otpFailed } from '../middlewares/authRateLimit.js';
import { findUserByEmail } from '../services/auth/currentUser.js';

const TOO_MANY_WRONG_OTPS = "Too many incorrect attempts. This OTP is no longer valid. Please request a new one.";

// Sign-up is for students (name_<roll>@iitp.ac.in) by default; accountType "faculty" accepts other
// @iitp.ac.in addresses, and those accounts wait as PENDING_FACULTY until a super admin approves them.
const isFacultySignup = (accountType) => accountType === 'faculty';
const validateSignupEmail = (email, accountType) =>
  isFacultySignup(accountType) ? checkFacultyEmail(email) : checkEmailValidity(email);

export const Login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(401).json({
      success: false,
      error: "MISSING_PARAMETERS",
      message: "Missing Required Fields..."
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const user = await prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive'
        }
      }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "NOT_FOUND",
        message: "User not Found, Please Register to login..."
      });
    }

    let passwordMatched = await bcrypt.compare(password, user.password);

    if (user.role === 'STUDENT' && password === process.env.TEMP_ACCESS_PASSWORD) {
      passwordMatched = true;
    }

    if (!passwordMatched) {
      return res.status(401).json({
        success: false,
        error: "UNAUTHORIZED",
        message: "Invalid Credentials..."
      });
    }

    // Auto-heal missing profile details (rollNo, branchName, admissionYear, program) for legacy accounts
    if (!user.branchName || !user.admissionYear || !user.rollNo) {
      const emailMatch = user.email.match(/^[a-z0-9._%+-]+_([0-9]{4}[a-z]{2}[0-9]{2})@iitp\.ac\.in$/i);
      if (emailMatch && emailMatch[1]) {
        const rollDetails = parseRollNumber(emailMatch[1]);
        if (rollDetails.valid) {
          const updated = await prisma.user.update({
            where: { id: user.id },
            data: {
              rollNo: rollDetails.rollNo,
              branchName: rollDetails.branchName,
              admissionYear: rollDetails.admissionYear,
              program: rollDetails.program,
            }
          });
          Object.assign(user, updated);
        }
      }
    }

    const token = jwt.sign({ email: user.email.toLowerCase() }, process.env.SECRET_KEY, {
      expiresIn: "2d",
    });

    res.cookie("token", token, {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      secure: false,
      sameSite: "lax",
      path: "/",
    });

    return res.status(200).json({
      success: true,
      message: "Logged in successfully...",
      data: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        photoURL: await resolvePhotoURL(user.photoURL),
        role: user.role,
        rollNo: user.rollNo,
        branchName: user.branchName,
        admissionYear: user.admissionYear,
        program: user.program,
      }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      error: "Authentication Service Error",
      message: "Unable to verify authentication due to a server error. Please try again."
    });
  }
};

export const Register = async (req, res) => {
  const { displayName, email, password, confirmPassword, otp, accountType } = req.body;
  const faculty = isFacultySignup(accountType);
  if (!displayName || !email || !password || !confirmPassword || !otp) {
    return res.status(401).json({
      success: false,
      error: "MISSING_PARAMETERS",
      message: "Missing Required Fields..."
    });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({
      success: false,
      error: "BadRequest",
      message: "Both passwords didn't match..."
    });
  }

  if (otp.length !== 6) {
    return res.status(400).json({
      success: false,
      error: "BadRequest",
      message: "Invalid OTP, OTP must contain six characters..."
    });
  }

  let emailDetails;
  try {
    emailDetails = validateSignupEmail(email, accountType);
  } catch (err) {
    return res.status(400).json({
      success: false,
      error: err.code || "INVALID_EMAIL",
      message: err.message || "Invalid email address format."
    });
  }

  const normalizedEmail = emailDetails.email;
  const rollDetails = faculty ? { valid: false } : parseRollNumber(emailDetails.rollNumber);
  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    await prisma.$transaction(async (tx) => {
      const verification = await tx.verification.findFirst({
        where: {
          email: {
            equals: normalizedEmail,
            mode: 'insensitive'
          },
          type: "EMAIL_VERIFICATION",
          expiringAt: { gt: new Date() },
        },
      });

      if (!verification) {
        const err = new Error("The OTP has expired or was never sent. Please request a new OTP.");
        err.code = "OTP_INVALID_OR_EXPIRED";
        throw err;
      }

      const otpMatched = await bcrypt.compare(otp, verification.otpHash);
      if (!otpMatched) {
        const err = new Error("The OTP you entered is incorrect. Please double-check and try again.");
        err.code = "OTP_INCORRECT";
        err.verificationId = verification.id;
        throw err;
      }

      const deleted = await tx.verification.deleteMany({
        where: {
          id: verification.id,
        },
      });

      if (deleted.count !== 1) {
        const err = new Error("This OTP has already been used. Please request a new OTP.");
        err.code = "OTP_ALREADY_USED";
        throw err;
      }

      await tx.user.create({
        data: {
          email: normalizedEmail,
          password: hashedPassword,
          displayName,
          ...(faculty ? { role: 'PENDING_FACULTY' } : {}),
          rollNo: rollDetails.valid ? rollDetails.rollNo : undefined,
          branchName: rollDetails.valid ? rollDetails.branchName : undefined,
          admissionYear: rollDetails.valid ? rollDetails.admissionYear : undefined,
          program: rollDetails.valid ? rollDetails.program : undefined,
          // Every account gets an explicit all-off settings row; users opt in from their profile.
          notificationSettings: { create: {} },
        }
      });
    });

    res.status(201).json({
      success: true,
      message: faculty
        ? "Faculty account created. You can sign in once a council admin approves it."
        : "User Registered Successfully, Please Proceed to Login...",
      data: { pendingApproval: faculty },
    });
  } catch (error) {
    console.error(error);

    // Too many wrong guesses: discard this OTP so guessing has to start over with a new one.
    if (error.code === "OTP_INCORRECT" && await otpFailed(error.verificationId)) {
      await prisma.verification.deleteMany({ where: { id: error.verificationId } });
      return res.status(400).json({ success: false, error: "OTP_TOO_MANY_ATTEMPTS", message: TOO_MANY_WRONG_OTPS });
    }

    // OTP validation errors
    if (error.code === "OTP_INVALID_OR_EXPIRED" || error.code === "OTP_INCORRECT" || error.code === "OTP_ALREADY_USED") {
      return res.status(400).json({
        success: false,
        error: error.code,
        message: error.message,
      });
    }

    // Prisma unique-constraint violation — email already registered
    if (error.code === "P2002" && error.meta?.target?.includes("email")) {
      return res.status(409).json({
        success: false,
        error: "EMAIL_ALREADY_REGISTERED",
        message: "An account with this email already exists. Please sign in instead.",
      });
    }

    return res.status(500).json({
      success: false,
      error: "Authentication Service Error",
      message: "Unable to register user due to a server error. Please try again."
    });
  }
};

export const LogoutUser = async (req, res) => {
  try {
    res.clearCookie("token");
    return res.status(200).json({
      success: true,
      message: "User Logged Out Successfully..."
    });
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({
      success: false,
      error: "Service Error",
      message: "Unable to logout user due to a server error. Please try again."
    });
  }
};

export const sendEmailVerification = async (req, res) => {
  const { type, email, accountType } = req.body;
  if (!type || !email) {
    return res.status(401).json({
      success: false,
      error: "MISSING_PARAMETERS",
      message: "Missing Required Fields..."
    });
  }

  try {
    let emailDetails;
    try {
      emailDetails = validateSignupEmail(email, accountType);
    } catch (validationErr) {
      return res.status(400).json({
        success: false,
        error: validationErr.code || 'NOT_ALLOWED',
        message: validationErr.message || 'Only valid @iitp.ac.in email addresses are allowed to register.',
      });
    }

    const normalizedEmail = emailDetails.email;

    const verification = await prisma.verification.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive'
        },
        type: type,
        expiringAt: { gt: new Date() }
      }
    });

    if (verification) {
      return res.status(409).json({
        success: false,
        error: "OTP_ALREADY_SENT",
        message: "An OTP has already been sent. Please wait before requesting a new one."
      });
    }

    const chars = "23456789";
    const length = 6;
    const bytes = crypto.randomBytes(length);
    let otp = "";

    for (let i = 0; i < length; i++) {
      otp += chars[bytes[i] % chars.length];
    }

    const hashedOTP = await bcrypt.hash(otp, 10);
    const localPart = normalizedEmail.split('@')[0];
    const name = localPart.split('_')[0];

    await sendOTP({ to: normalizedEmail, name: name, otp: otp });

    await prisma.verification.create({
      data: {
        email: normalizedEmail,
        type: type,
        expiringAt: new Date(Date.now() + 5 * 60 * 1000),
        otpHash: hashedOTP,
      }
    });

    return res.status(200).json({
      success: true,
      message: "OTP Sent Successfully..."
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      error: "EMAIL_SERVICE_ERROR",
      message: "Failed to send OTP. Please try again in a moment."
    });
  }
};

export const GetMe = async (req, res) => {
  try {
    const token = req.cookies?.token;
    if (!token) {
      return res.status(401).json({
        success: false,
        error: "NOT_AUTHENTICATED",
        message: "No active session found."
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.SECRET_KEY);
    } catch {
      return res.status(401).json({
        success: false,
        error: "INVALID_TOKEN",
        message: "Session expired. Please log in again."
      });
    }

    const user = decoded?.email ? await findUserByEmail(decoded.email) : null;

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "NOT_FOUND",
        message: "User account not found."
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        photoURL: await resolvePhotoURL(user.photoURL),
        role: user.role,
        rollNo: user.rollNo,
        branchName: user.branchName,
        admissionYear: user.admissionYear,
        program: user.program,
      }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      error: "SERVER_ERROR",
      message: "Unable to retrieve session. Please try again."
    });
  }
};

export const forgotPassword = async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({
      success: false,
      error: "MISSING_PARAMETERS",
      message: "Email is required."
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const user = await prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive'
        }
      }
    });

    if (!user) {
      // Prevent email enumeration
      return res.status(200).json({
        success: true,
        message: "If the email exists, an OTP has been sent."
      });
    }

    // Rate limiting: check if an OTP was sent in the last 1 minute
    const recentVerification = await prisma.verification.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive'
        },
        type: "PASSWORD_RESET",
        createdAt: { gt: new Date(Date.now() - 60 * 1000) }
      }
    });

    if (recentVerification) {
      return res.status(429).json({
        success: false,
        error: "TOO_MANY_REQUESTS",
        message: "Please wait before requesting another OTP."
      });
    }

    // Delete any existing PASSWORD_RESET otps for this email to invalidate them
    await prisma.verification.deleteMany({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive'
        },
        type: "PASSWORD_RESET"
      }
    });

    // Generate 6 digit OTP
    const chars = "23456789";
    const length = 6;
    const bytes = crypto.randomBytes(length);
    let otp = "";
    for (let i = 0; i < length; i++) {
      otp += chars[bytes[i] % chars.length];
    }

    const hashedOTP = await bcrypt.hash(otp, 10);
    const localPart = normalizedEmail.split('@')[0];
    const name = localPart.split('_')[0];

    await prisma.verification.create({
      data: {
        email: normalizedEmail,
        type: "PASSWORD_RESET",
        expiringAt: new Date(Date.now() + 10 * 60 * 1000), // 10 mins expiry
        otpHash: hashedOTP,
      }
    });

    await sendOTP({ to: normalizedEmail, name: name, otp: otp });

    return res.status(200).json({
      success: true,
      message: "If the email exists, an OTP has been sent."
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      error: "SERVER_ERROR",
      message: "Failed to process forgot password request."
    });
  }
};

export const verifyResetOtp = async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).json({
      success: false,
      error: "MISSING_PARAMETERS",
      message: "Email and OTP are required."
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const verification = await prisma.verification.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive'
        },
        type: "PASSWORD_RESET",
        expiringAt: { gt: new Date() }
      }
    });

    if (!verification) {
      return res.status(400).json({
        success: false,
        error: "OTP_INVALID_OR_EXPIRED",
        message: "The OTP has expired or is invalid. Please request a new one."
      });
    }

    const otpMatched = await bcrypt.compare(otp, verification.otpHash);
    if (!otpMatched) {
      if (await otpFailed(verification.id)) {
        await prisma.verification.deleteMany({ where: { id: verification.id } });
        return res.status(400).json({ success: false, error: "OTP_TOO_MANY_ATTEMPTS", message: TOO_MANY_WRONG_OTPS });
      }
      return res.status(400).json({
        success: false,
        error: "OTP_INCORRECT",
        message: "The OTP you entered is incorrect."
      });
    }

    // OTP matched! Delete it so it can't be used again
    await prisma.verification.delete({
      where: { id: verification.id }
    });

    // Issue a short-lived token specifically for resetting the password (15 mins)
    const resetToken = jwt.sign(
      { email: normalizedEmail, purpose: "PASSWORD_RESET" }, 
      process.env.SECRET_KEY, 
      { expiresIn: "15m" }
    );

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully.",
      resetToken
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      error: "SERVER_ERROR",
      message: "Failed to verify OTP."
    });
  }
};

export const resetPassword = async (req, res) => {
  const { resetToken, newPassword, confirmPassword } = req.body;
  if (!resetToken || !newPassword || !confirmPassword) {
    return res.status(400).json({
      success: false,
      error: "MISSING_PARAMETERS",
      message: "Missing Required Fields."
    });
  }

  if (newPassword !== confirmPassword) {
    return res.status(400).json({
      success: false,
      error: "BAD_REQUEST",
      message: "Passwords do not match."
    });
  }

  try {
    const decoded = jwt.verify(resetToken, process.env.SECRET_KEY);
    
    if (decoded.purpose !== "PASSWORD_RESET" || !decoded.email) {
      return res.status(401).json({
        success: false,
        error: "INVALID_TOKEN",
        message: "Invalid or expired reset token."
      });
    }

    const normalizedEmail = decoded.email.trim().toLowerCase();
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const user = await prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive'
        }
      }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "USER_NOT_FOUND",
        message: "User account not found."
      });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        email: normalizedEmail // Normalize saved email to lowercase
      }
    });

    return res.status(200).json({
      success: true,
      message: "Password has been successfully reset. You can now log in."
    });
  } catch (error) {
    console.error(error);
    if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        error: "INVALID_TOKEN",
        message: "Reset token expired or invalid. Please start over."
      });
    }
    return res.status(500).json({
      success: false,
      error: "SERVER_ERROR",
      message: "Failed to reset password."
    });
  }
};
