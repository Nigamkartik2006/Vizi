"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession, signIn, signOut } from "next-auth/react";
import { HiOutlinePlusCircle } from "react-icons/hi2";
import { FiLogIn, FiLogOut } from "react-icons/fi";
import { useRouter } from "next/navigation";

const USER_IMAGE = "/Images/profile-logo.jpg";

const Navbar = () => {
  const { data: session } = useSession();
  const router = useRouter();

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060a17]/80 backdrop-blur-xl">
      <nav className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
        <Link href="/" className="shrink-0">
          <Image
            src="/Images/ViziLogo.jpeg"
            alt="Vizi Logo"
            width={116}
            height={36}
            preload
            className="h-auto w-[88px] rounded-lg bg-white/95 p-1 shadow-sm sm:w-[116px]"
          />
        </Link>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            onClick={() => router.push("/create-project")}
            type="button"
            aria-label="Create project post"
            className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-cyan-500 to-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-lg shadow-cyan-500/20 transition-all hover:opacity-90 sm:px-4 sm:py-2 sm:text-sm"
          >
            <HiOutlinePlusCircle className="text-base sm:text-lg" />
            <span className="sm:hidden">Post</span>
            <span className="hidden sm:inline">CREATE POST</span>
          </button>

          <button
            type="button"
            onClick={() => (session ? signOut() : signIn())}
            aria-label={session ? "Sign out" : "Sign in"}
            className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-white/10 sm:px-4 sm:py-2 sm:text-sm"
          >
            {session ? <FiLogOut /> : <FiLogIn />}
            <span className="sm:hidden">{session ? "Out" : "Sign In"}</span>
            <span className="hidden sm:inline">
              {session ? "SIGN OUT" : "SIGN IN"}
            </span>
          </button>

          {session ? (
            <button
              type="button"
              onClick={() => router.push("/profile")}
              aria-label="Open profile"
              className="shrink-0 cursor-pointer rounded-full ring-2 ring-cyan-400/40 transition-all hover:ring-cyan-400 focus:outline-none focus:ring-cyan-400"
            >
              <Image
                src={session?.user?.image || USER_IMAGE}
                alt="Profile"
                width={40}
                height={40}
                className="h-8 w-8 rounded-full object-cover sm:h-10 sm:w-10"
              />
            </button>
          ) : null}
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
