'use client';

import {
  signInWithPopup,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  fetchSignInMethodsForEmail,
  updateProfile,
} from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Leaf, Loader2, AlertCircle, User, Mail, Lock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

export default function SignUpPage() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [isGoogleSigningUp, setIsGoogleSigningUp] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Linking state
  const [needsLinking, setNeedsLinking] = useState(false);

  const signupImage = PlaceHolderImages.find(p => p.id === '7');

  useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/dashboard');
    }
  }, [user, isUserLoading, router]);

  const handleGoogleSignUp = async () => {
    if (!auth || !db) {
      const msg = 'Firebase is not configured. Please add NEXT_PUBLIC_FIREBASE_* keys to your .env file.';
      setAuthError(msg);
      toast({ title: 'Configuration Required', description: msg, variant: 'destructive' });
      return;
    }
    setIsGoogleSigningUp(true);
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
      await setDoc(userRef, {
        id: newUser.uid,
        name: newUser.displayName || name || 'Farmer',
        email: newUser.email,
        language: 'en-IN',
        voiceEnabled: true,
        voiceSpeed: 1.0,
      });

      router.push('/dashboard');
    } catch (error: any) {
      console.error("Sign-up error:", error);
      let errorMessage = "Could not sign up with Google. Please try again.";

      if (error.code === 'auth/unauthorized-domain') {
        const domain = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        errorMessage = `This domain (${domain}) is not authorized for Firebase Auth. Please add "${domain}" to 'Authorized domains' in the Firebase Console (Authentication > Settings).`;
        setAuthError(errorMessage);
      } else if (error.code === 'auth/popup-blocked') {
        errorMessage = "Sign-up popup was blocked by your browser. Please enable popups for this site.";
      }

      toast({
        title: 'Sign Up Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsGoogleSigningUp(false);
    }
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !db) {
      const msg = 'Firebase is not configured. Please add NEXT_PUBLIC_FIREBASE_* keys to your .env file.';
      setAuthError(msg);
      toast({ title: 'Configuration Required', description: msg, variant: 'destructive' });
      return;
    }
    if (!name.trim() || !email.trim() || !password.trim()) {
      toast({ title: 'Validation Error', description: 'Please fill in all details.', variant: 'destructive' });
      return;
    }
    if (password.length < 6) {
      toast({ title: 'Validation Error', description: 'Password must be at least 6 characters.', variant: 'destructive' });
      return;
    }

    setIsSigningUp(true);
    setAuthError(null);

    try {
      // Create user
      const result = await createUserWithEmailAndPassword(auth, email, password);
      const { user: newUser } = result;

      // Update name profile
      await updateProfile(newUser, { displayName: name });

      // Save user document
      const userRef = doc(db, 'users', newUser.uid);
      await setDoc(userRef, {
        id: newUser.uid,
        name: name,
        email: email,
        language: 'en-IN',
        voiceEnabled: true,
        voiceSpeed: 1.0,
      });

      toast({ title: 'Sign Up Complete', description: 'Welcome to AgroVision AI!' });
      router.push('/dashboard');
    } catch (error: any) {
      console.warn("Sign up failed, check reason:", error.code);
      
      if (error.code === 'auth/email-already-in-use') {
        try {
          const methods = await fetchSignInMethodsForEmail(auth, email);
          if (methods.includes('google.com')) {
            setNeedsLinking(true);
            setAuthError("This email already has a Google account. Please click 'Link with Google' to sign in and link this password to your existing account.");
          } else {
            setAuthError("This email is already registered. Please sign in instead.");
          }
        } catch (checkErr) {
          setAuthError("Email already in use. Please try logging in.");
        }
      } else {
        setAuthError(error.message || "Sign up failed. Please try again.");
      }

      toast({
        title: 'Sign Up Failed',
        description: 'Failed to create account.',
        variant: 'destructive',
      });
      setIsSigningUp(false);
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
                  Create Account
                </CardTitle>
              </div>
              <CardDescription>
                Sign up to start monitoring crop health.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={handleEmailSignUp} className="space-y-4">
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
                  <Label htmlFor="name">Full Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="name"
                      type="text"
                      placeholder="John Doe"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="pl-10 rounded-xl border-emerald-500/10 focus-visible:ring-emerald-500/35"
                      required
                      disabled={isSigningUp || isGoogleSigningUp}
                    />
                  </div>
                </div>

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
                      disabled={isSigningUp || isGoogleSigningUp}
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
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
                      disabled={isSigningUp || isGoogleSigningUp}
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-600/10 py-5"
                  disabled={isSigningUp || isGoogleSigningUp}
                >
                  {isSigningUp ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : 'Register Account'}
                </Button>
              </form>

              <div className="relative flex items-center gap-2 py-2">
                <div className="flex-grow border-t border-emerald-500/10"></div>
                <span className="text-xs uppercase text-muted-foreground font-semibold">Or continue with</span>
                <div className="flex-grow border-t border-emerald-500/10"></div>
              </div>

              <Button
                onClick={handleGoogleSignUp}
                variant="outline"
                className={cn(
                  "w-full rounded-xl border-emerald-500/15 py-5 text-foreground hover:bg-emerald-500/10 transition-colors",
                  needsLinking && "border-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20"
                )}
                disabled={isSigningUp || isGoogleSigningUp}
              >
                {isGoogleSigningUp ? (
                  <Loader2 className="mr-2 h-5 w-5 animate-spin text-emerald-500" />
                ) : (
                  needsLinking ? 'Link with Google Account' : 'Sign Up with Google'
                )}
              </Button>

              <div className="mt-4 text-center text-sm text-muted-foreground">
                Already have an account?{' '}
                <Link href="/login" className="underline font-bold text-emerald-600 hover:text-emerald-500">
                  Sign in
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      <div className="hidden bg-muted lg:block">
        {signupImage && (
          <Image
            src={signupImage.imageUrl}
            alt={signupImage.description}
            data-ai-hint={signupImage.imageHint}
            width="1920"
            height="1080"
            className="h-full w-full object-cover dark:brightness-[0.3]"
          />
        )}
      </div>
    </div>
  );
}
