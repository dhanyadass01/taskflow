import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LogIn, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useLocalApp } from '@/lib/localApp';

export function Auth() {
  const { signIn, signUp } = useLocalApp();
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [isSignUp, setIsSignUp] = React.useState(false);
  const [isSigningIn, setIsSigningIn] = React.useState(false);

  const getSignInErrorMessage = (error: unknown) => {
    const authError = error as { code?: string };
    switch (authError?.code) {
      case 'auth/email-already-in-use':
        return 'That username is already taken. Try signing in instead.';
      case 'auth/invalid-email':
        return 'Enter a valid username or email.';
      case 'auth/weak-password':
        return 'Password should be at least 6 characters.';
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
        return 'No account found. Create one first.';
      case 'auth/wrong-password':
        return 'Incorrect password.';
      default:
        return isSignUp ? 'Failed to create account. Please try again.' : 'Failed to sign in. Please try again.';
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const normalizedUsername = username.trim();
    const normalizedPassword = password;

    if (!normalizedUsername) {
      toast.error('Username is required.');
      return;
    }

    if (normalizedPassword.length < 6) {
      toast.error('Password should be at least 6 characters.');
      return;
    }

    setIsSigningIn(true);

    try {
      if (isSignUp) {
        await signUp(normalizedUsername, normalizedPassword);
        toast.success('Account created successfully.');
      } else {
        await signIn(normalizedUsername, normalizedPassword);
        toast.success(`Welcome back, ${normalizedUsername}!`);
      }
    } catch (error) {
      console.error('Auth error:', error);
      toast.error(getSignInErrorMessage(error));
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="max-w-md w-full shadow-xl border-primary/10">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto bg-primary/10 w-16 h-16 rounded-2xl flex items-center justify-center mb-2">
            {isSignUp ? <UserPlus className="text-primary w-8 h-8" /> : <LogIn className="text-primary w-8 h-8" />}
          </div>
          <CardTitle className="text-3xl font-bold tracking-tight">TaskFlow</CardTitle>
          <CardDescription className="text-base">
            {isSignUp ? 'Create your account to get started.' : 'Sign in with your username and password.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2 text-left">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                autoComplete="username"
                disabled={isSigningIn}
              />
            </div>
            <div className="space-y-2 text-left">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                disabled={isSigningIn}
              />
            </div>
            <Button
              type="submit"
              className="w-full h-12 text-base font-medium transition-all hover:scale-[1.02]"
              size="lg"
              disabled={isSigningIn}
            >
              {isSigningIn ? (isSignUp ? 'Creating account...' : 'Signing in...') : (isSignUp ? 'Create account' : 'Sign in')}
            </Button>
          </form>

          <button
            type="button"
            onClick={() => setIsSignUp((value) => !value)}
            className="mt-4 w-full text-sm font-medium text-primary hover:underline"
            disabled={isSigningIn}
          >
            {isSignUp ? 'Already have an account? Sign in' : 'New user? Create an account'}
          </button>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Your username is stored securely with your account.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
