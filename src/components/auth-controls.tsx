"use client";

import {
  SignInButton,
  SignOutButton,
  UserButton,
  useAuth,
} from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

export function AuthControls() {
  const { isSignedIn } = useAuth();

  if (!isSignedIn) {
    return (
      <SignInButton mode="redirect" fallbackRedirectUrl="/">
        <Button variant="secondary" className="w-full">
          Sign In
        </Button>
      </SignInButton>
    );
  }

  return (
    <div className="flex w-full items-center justify-between gap-2">
      <span className="text-sm text-zinc-500">Signed in</span>
      <div className="flex items-center gap-2">
        <UserButton />
        <SignOutButton signOutOptions={{ redirectUrl: "/sign-in" }}>
          <Button variant="outline" size="sm">
            Sign Out
          </Button>
        </SignOutButton>
      </div>
    </div>
  );
}
