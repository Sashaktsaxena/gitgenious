"use client";

import { SignInButton, SignOutButton, UserButton, useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";

export function TopRightAuth() {
  const { isSignedIn } = useAuth();

  if (!isSignedIn) {
    return (
      <SignInButton mode="redirect" fallbackRedirectUrl="/">
        <Button variant="secondary" className="hover-rise text-sm">
          Sign In
        </Button>
      </SignInButton>
    );
  }

  return (
    <div className="flex items-center gap-2 animate-fade-in">
      <UserButton
        appearance={{
          elements: {
            avatarBox: "h-8 w-8 ring-2 ring-zinc-200 hover:ring-zinc-400 transition-all duration-200",
          },
        }}
      />
      <SignOutButton signOutOptions={{ redirectUrl: "/sign-in" }}>
        <Button
          variant="ghost"
          size="sm"
          className="text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 gap-1.5 text-xs transition-all duration-150"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </Button>
      </SignOutButton>
    </div>
  );
}
