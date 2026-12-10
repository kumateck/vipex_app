import { Navigate } from 'react-router-dom';

/** Check-in/out details are the Daily Attendance register's rows; this route opens that report. */
export default function AttendanceCheckinCheckoutRedirectPage() {
  return <Navigate to="/reports/attendance/daily" replace />;
}
