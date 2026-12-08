-- Faculty who signed up themselves wait in this role until a super admin approves them.
ALTER TYPE "Role" ADD VALUE 'PENDING_FACULTY';
