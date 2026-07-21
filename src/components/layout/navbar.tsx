'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  Bot,
  CircleUser,
  History,
  Home,
  Info,
  Languages,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  Thermometer,
  Sparkles,
} from 'lucide-react';
import { signOut as firebaseSignOut } from 'firebase/auth';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet';
import { supportedLanguages } from '@/lib/languages';
import { doc, updateDoc } from 'firebase/firestore';
import { useFirestore, useAuth } from '@/firebase';
import { useAppUser } from '@/hooks/use-app-user';
import { useState } from 'react';
import { cn } from '@/lib/utils';

const navLinks = [
  { href: '/dashboard', label: 'Home', icon: <Home className="h-4 w-4" /> },
  {
    href: '/detector',
    label: 'Disease Detector',
    icon: <Thermometer className="h-4 w-4" />,
  },
  { href: '/chatbot', label: 'AI Chatbot', icon: <Bot className="h-4 w-4" /> },
  { href: '/history', label: 'History', icon: <History className="h-4 w-4" /> },
];

const publicNavLinks = [
  { href: '/about', label: 'About Us', icon: <Info className="h-4 w-4" /> },
  { href: '/#features', label: 'Features', icon: <Sparkles className="h-4 w-4" /> },
];

export default function Navbar() {
  const { user: appUser } = useAppUser();
  const auth = useAuth();
  const db = useFirestore();
  const pathname = usePathname();
  const { setTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLanguageChange = async (langCode: string) => {
    if (appUser && db) {
      try {
        const userRef = doc(db, 'users', appUser.uid);
        await updateDoc(userRef, { language: langCode });
      } catch (error) {
        console.error('Error updating language:', error);
      }
    }
  };

  const handleSignOut = async () => {
    if (auth) {
      await firebaseSignOut(auth);
    }
  };

  const AuthedNavContent = () => (
    <>
      {navLinks.map((link) => {
        const isActive = pathname === link.href;
        return (
          <Button
            key={link.href}
            variant="ghost"
            asChild
            className={cn(
              "justify-start transition-all duration-200 rounded-xl px-3.5 py-2 font-semibold text-xs md:text-sm",
              isActive 
                ? "bg-emerald-500/15 text-emerald-400 font-bold border border-emerald-500/25" 
                : "hover:bg-emerald-500/10 hover:text-emerald-400 text-muted-foreground"
            )}
            onClick={() => setMobileMenuOpen(false)}
          >
            <Link href={link.href} className="flex items-center gap-2">
              {link.icon} {link.label}
            </Link>
          </Button>
        );
      })}
    </>
  );

  const PublicNavContent = () => (
    <>
      {publicNavLinks.map((link) => {
        const isActive = pathname === link.href;
        return (
          <Button
            key={link.href}
            variant="ghost"
            asChild
            className={cn(
              "justify-start transition-all duration-200 rounded-xl px-3.5 py-2 font-semibold text-xs md:text-sm",
              isActive 
                ? "bg-emerald-500/15 text-emerald-400 font-bold border border-emerald-500/25" 
                : "hover:bg-emerald-500/10 hover:text-emerald-400 text-muted-foreground"
            )}
            onClick={() => setMobileMenuOpen(false)}
          >
            <Link href={link.href} className="flex items-center gap-2">
              {link.icon} {link.label}
            </Link>
          </Button>
        );
      })}
    </>
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-emerald-500/15 bg-background/85 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60 shadow-sm">
      <div className="container flex h-16 items-center justify-between px-4 md:px-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-6">
          <div className="hidden md:flex">
            <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight hover:opacity-90 transition-opacity">
              <Image
                src="/logo.png"
                alt="AgroVision AI"
                width={36}
                height={36}
                className="rounded-xl shadow-md border border-emerald-500/30"
              />
              <span className="text-xl bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 bg-clip-text text-transparent font-extrabold font-headline">
                AgroVision AI
              </span>
            </Link>
          </div>

          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="md:hidden border-emerald-500/20 hover:bg-emerald-500/10 rounded-xl">
                <Menu className="h-5 w-5 text-emerald-500" />
                <span className="sr-only">Toggle Menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[280px] border-r border-emerald-500/15 bg-background/95 backdrop-blur-xl">
              <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
              <div className="flex flex-col gap-6 py-6">
                <Link
                  href="/"
                  className="flex items-center gap-2.5 font-bold px-4"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Image
                    src="/logo.png"
                    alt="AgroVision AI"
                    width={32}
                    height={32}
                    className="rounded-lg shadow-md border border-emerald-500/30"
                  />
                  <span className="text-lg bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent font-extrabold font-headline">
                    AgroVision AI
                  </span>
                </Link>
                <div className="flex flex-col gap-2 px-2">
                  {appUser ? <AuthedNavContent /> : <PublicNavContent />}
                </div>
              </div>
            </SheetContent>
          </Sheet>

          <div className="md:hidden flex items-center">
            <Link href="/" className="flex items-center gap-2 font-bold">
              <Image
                src="/logo.png"
                alt="AgroVision AI"
                width={32}
                height={32}
                className="rounded-lg border border-emerald-500/30"
              />
              <span className="text-base bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent font-extrabold font-headline">
                AgroVision AI
              </span>
            </Link>
          </div>

          <nav className="hidden md:flex items-center space-x-1.5 text-sm font-medium">
            {appUser ? <AuthedNavContent /> : <PublicNavContent />}
          </nav>
        </div>

        <div className="flex items-center space-x-2 md:space-x-3">
          {appUser && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="hover:bg-emerald-500/10 text-muted-foreground hover:text-emerald-400 rounded-xl">
                  <Languages className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="border-emerald-500/20 rounded-2xl">
                <DropdownMenuLabel className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Select Language</DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-emerald-500/10" />
                {supportedLanguages.map((lang) => (
                  <DropdownMenuItem
                    key={lang.code}
                    onSelect={() => handleLanguageChange(lang.code)}
                    disabled={appUser?.language === lang.code}
                    className="cursor-pointer hover:bg-emerald-500/10 rounded-xl text-xs"
                  >
                    {lang.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="hover:bg-emerald-500/10 text-muted-foreground hover:text-emerald-400 rounded-xl">
                <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                <span className="sr-only">Toggle theme</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="border-emerald-500/20 rounded-2xl">
              <DropdownMenuItem onSelect={() => setTheme('light')} className="cursor-pointer rounded-xl text-xs">
                Light
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setTheme('dark')} className="cursor-pointer rounded-xl text-xs">
                Dark
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setTheme('system')} className="cursor-pointer rounded-xl text-xs">
                System
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {appUser ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="icon" className="rounded-full border border-emerald-500/30 hover:border-emerald-500/50">
                  <CircleUser className="h-5 w-5 text-emerald-400" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="border-emerald-500/20 rounded-2xl w-56">
                <DropdownMenuLabel>
                  <p className="font-extrabold text-foreground truncate text-sm">{appUser.displayName || 'Farmer'}</p>
                  <p className="font-normal text-xs text-muted-foreground truncate">
                    {appUser.email}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-emerald-500/10" />
                <DropdownMenuItem asChild className="cursor-pointer rounded-xl text-xs">
                  <Link href="/profile" className="flex items-center">
                    <CircleUser className="mr-2 h-4 w-4 text-emerald-500" />
                    <span>Profile</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="cursor-pointer rounded-xl text-xs">
                  <Link href="/settings" className="flex items-center">
                    <Settings className="mr-2 h-4 w-4 text-emerald-500" />
                    <span>Settings</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-emerald-500/10" />
                <DropdownMenuItem onSelect={handleSignOut} className="cursor-pointer text-red-500 focus:text-red-500 rounded-xl text-xs font-semibold">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-md rounded-xl text-xs transition-all duration-300">
              <Link href="/login">
                <LogIn className="mr-2 h-4 w-4" /> Login
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
