import { Link } from 'react-router-dom';
import { Spinner } from '@/components/ui';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useResetPassword } from '../hooks/use-reset-password';
import { withEmail } from '../utils/password-recovery';
import { OtpPasswordFields } from './otp-password-fields';

/** `/reset` and `/reset-password`: new password for an active account using the emailed OTP. */
export function ResetPasswordPage() {
  const { form, isLoading } = useResetPassword();
  return (
    <div className="min-h-screen grid place-items-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>
            <h1>Reset Password</h1>
          </CardTitle>
          <CardDescription>Enter your email, 6-digit OTP, and new password</CardDescription>
        </CardHeader>
        <form onSubmit={form.onSubmit}>
          <CardContent className="space-y-5">
            <OtpPasswordFields form={form} emailId="reset-email" passwordLabel="New Password" />
          </CardContent>
          <CardFooter className="py-5">
            <div className="w-full space-y-2">
              <Button
                type="submit"
                className="w-full flex gap-2"
                disabled={isLoading || !form.canSubmit}
              >
                {isLoading && <Spinner />}
                {isLoading ? 'Resetting...' : 'Reset Password'}
              </Button>
              <Button asChild type="button" variant="secondary" className="w-full">
                <Link to={withEmail('/set-password', form.email)}>
                  Invite OTP? Set password instead
                </Link>
              </Button>
              <Button asChild type="button" variant="outline" className="w-full">
                <Link to="/login">Return to login</Link>
              </Button>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
