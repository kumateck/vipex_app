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
import { useSetPassword } from '../hooks/use-set-password';
import { withEmail } from '../utils/password-recovery';
import { OtpPasswordFields } from './otp-password-fields';

/** `/set-password`: first password for an invited user. */
export function SetPasswordPage() {
  const { form, isLoading } = useSetPassword();
  return (
    <div className="max-w-full p-6">
      <div className="pb-6">
        <div className="min-h-screen grid place-items-center">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>
                <h1>Set Password</h1>
              </CardTitle>
              <CardDescription>
                For first-time invited users only. If your account is already active, use Forgot
                Password.
              </CardDescription>
            </CardHeader>
            <form onSubmit={form.onSubmit}>
              <CardContent className="space-y-4">
                <OtpPasswordFields form={form} emailId="set-email" passwordLabel="Password" />
              </CardContent>
              <CardFooter>
                <div className="w-full space-y-2 py-5">
                  <Button
                    type="submit"
                    className="w-full flex gap-2"
                    disabled={isLoading || !form.canSubmit}
                  >
                    {isLoading && <Spinner />}
                    {isLoading ? 'Setting password...' : 'Set Password'}
                  </Button>
                  <Button asChild type="button" variant="outline" className="w-full">
                    <Link to="/login">Return to login</Link>
                  </Button>
                  <Button asChild type="button" variant="secondary" className="w-full">
                    <Link to={withEmail('/forgot', form.email)}>Forgot Password Instead</Link>
                  </Button>
                </div>
              </CardFooter>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
