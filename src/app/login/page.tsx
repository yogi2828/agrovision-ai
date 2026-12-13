'use client';

import {
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  fetchSignInMethodsForEmail,
} from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Leaf, Loader2, AlertCircle, Mail, Lock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

export default function LoginPage() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  
  // Account linking state
  const [needsLinking, setNeedsLinking] = useState(false);

  const loginImage = PlaceHolderImages.find(p => p.id === '6');

  useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/dashboard');
    }
  }, [user, isUserLoading, router]);

  const handleGoogleSignIn = async () => {
    if (!auth || !db) {
      const msg = 'Firebase is not configured. Please add NEXT_PUBLIC_FIREBASE_* keys to your .env file.';
      setAuthError(msg);
      toast({ title: 'Configuration Required', description: msg, variant: 'destructive' });
      return;
    }
    setIsGoogleSigningIn(true);
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const { user: newUser } = result;

      // Handle account linking if requested
      if (needsLinking && email && password) {
        try {
          const credential = EmailAuthProvider.credential(email, password);
          await linkWithCredential(newUser, credential);
          toast({
            title: 'Account Linked Successfully',
            description: 'Your email/password login is now linked to your Google account.',
          });
        } catch (linkErr: any) {
          console.error("Linking error:", linkErr);
          toast({
            title: 'Linking Warning',
            description: 'Google login succeeded, but failed to link the password: ' + linkErr.message,
            variant: 'destructive',
          });
        }
      }

      const userRef = doc(db, 'users', newUser.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        await setDoc(userRef, {
          id: newUser.uid,
          name: newUser.displayName || 'Farmer',
          email: newUser.email,
          language: 'en-IN',
          voiceEnabled: true,
          voiceSpeed: 1,
        });
      }
      
      router.push('/dashboard');
    } catch (error: any) {
      console.error("Sign-in error:", error);
      let errorMessage = "Could not sign in with Google. Please try again.";
      
      if (error.code === 'auth/unauthorized-domain') {
        const domain = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        errorMessage = `This domain (${domain}) is not authorized for Firebase Auth. Please add "${domain}" to 'Authorized domains' in the Firebase Console (Authentication > Settings).`;
        setAuthError(errorMessage);
      } else if (error.code === 'auth/popup-blocked') {
        errorMessage = "Sign-in popup was blocked by your browser. Please enable popups for this site.";
      }

      toast({
        title: 'Sign In Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !db) {
      const msg = 'Firebase is not configured. Please add NEXT_PUBLIC_FIREBASE_* keys to your .env file.';
      setAuthError(msg);
      toast({ title: 'Configuration Required', description: msg, variant: 'destructive' });
      return;
    }
    if (!email.trim() || !password.trim()) {
      toast({ title: 'Validation Error', description: 'Please enter both email and password.', variant: 'destructive' });
      return;
    }

    setIsSigningIn(true);
    setAuthError(null);

    try {
      // Attempt login
      await signInWithEmailAndPassword(auth, email, password);
      router.push('/dashboard');
    } catch (error: any) {
      console.warn("Sign in attempt failed, checking methods...", error.code);
      
      // If error suggests wrong password or user not found, let's see if this email exists as a Google account
      try {
        const methods = await fetchSignInMethodsForEmail(auth, email);
        if (methods.includes('google.com')) {
          setNeedsLinking(true);
          setAuthError("This email is registered with Google, but doesn't have a password. Please sign in with Google now to set/link this password.");
        } else {
          setAuthError("Invalid email or password. Please check your credentials and try again.");
        }
      } catch (checkErr) {
        setAuthError("Invalid email or password. Please try again.");
      }
      
      toast({
        title: 'Sign In Failed',
        description: 'Please check your email and password.',
        variant: 'destructive',
      });
      setIsSigningIn(false);
    }
  };

  if (isUserLoading || user) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-16 w-16 animate-spin text-emerald-500" />
      </div>
    );
  }

  return (
    <div className="w-full lg:grid lg:min-h-screen lg:grid-cols-2 xl:min-h-screen">
      <div className="flex items-center justify-center py-12 px-4">
        <div className="mx-auto max-w-md w-full px-4">
          <Card className="shadow-2xl border border-emerald-500/10 rounded-2xl bg-card/50 backdrop-blur-sm">
            <CardHeader className="text-center space-y-2">
              <div className="flex justify-center items-center gap-2">
                <Image src="/logo.png" alt="AgroVision" width={38} height={38} className="rounded-xl border border-emerald-500/20 shadow-md" />
                <CardTitle className="text-3xl font-extrabold font-headline bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">
                  Welcome Back
                </CardTitle>
              </div>
              <CardDescription>
                Sign in to continue to your AgroVision dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={handleEmailSignIn} className="space-y-4">
                {authError && (
                  <Alert variant="destructive" className="border-red-500/20 bg-red-500/5 text-red-500 rounded-xl">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Authentication Notice</AlertTitle>
                    <AlertDescription className="text-xs">
                      {authError}
                    </AlertDescription>
                  </Alert>
                )}
                
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="farmer@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10 rounded-xl border-emerald-500/10 focus-visible:ring-emerald-500/35"
                      required
                      disabled={isSigningIn || isGoogleSigningIn}
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="password">Password</Label>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10 rounded-xl border-emerald-500/10 focus-visible:ring-emerald-500/35"
                      required
                      disabled={isSigningIn || isGoogleSigningIn}
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-600/10 py-5"
                  disabled={isSigningIn || isGoogleSigningIn}
                >
                  {isSigningIn ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : 'Sign In with Email'}
                </Button>
              </form>

              <div className="relative flex items-center gap-2 py-2">
                <div className="flex-grow border-t border-emerald-500/10"></div>
                <span className="text-xs uppercase text-muted-foreground font-semibold">Or continue with</span>
                <div className="flex-grow border-t border-emerald-500/10"></div>
              </div>

              <Button
                onClick={handleGoogleSignIn}
                variant="outline"
                className={cn(
                  "w-full rounded-xl border-emerald-500/15 py-5 text-foreground hover:bg-emerald-500/10 transition-colors",
                  needsLinking && "border-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20"
                )}
                disabled={isSigningIn || isGoogleSigningIn}
              >
                {isGoogleSigningIn ? (
                  <Loader2 className="mr-2 h-5 w-5 animate-spin text-emerald-500" />
                ) : (
                  needsLinking ? 'Link current Google Account' : 'Continue with Google'
                )}
              </Button>

              <div className="text-center text-sm text-muted-foreground">
                Don&apos;t have an account yet?{' '}
                <Link href="/signup" className="underline font-bold text-emerald-600 hover:text-emerald-500">
                  Register here
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      <div className="hidden bg-muted lg:block">
        {loginImage && (
          <Image
            src={loginImage.imageUrl}
            alt={loginImage.description}
            data-ai-hint={loginImage.imageHint}
            width="1920"
            height="1080"
            className="h-full w-full object-cover dark:brightness-[0.3]"
          />
        )}
      </div>
    </div>
  );
}
