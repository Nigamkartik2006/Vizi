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
    <nav className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#060a17]/75 px-6 py-3 backdrop-blur-xl">
      <Link href="/" className="flex items-center gap-2.5">
        <Image
          src="/Images/ViziLogo.jpeg"
          alt="Vizi Logo"
          width={120}
          height={36}
          preload
          className="h-auto w-[120px] rounded-lg bg-white/95 p-1 shadow-sm"
        />
      </Link>

      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push("/create-project")}
          type="button"
          className="flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-cyan-500 to-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 transition-all hover:opacity-90"
        >
          <HiOutlinePlusCircle className="text-lg" />
          <span>CREATE POST</span>
        </button>

        <button
          type="button"
          onClick={() => (session ? signOut() : signIn())}
          className="flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-100 transition-colors hover:bg-white/10"
        >
          {session ? <FiLogOut /> : <FiLogIn />}
          <span>{session ? "SIGN OUT" : "SIGN IN"}</span>
        </button>

        {session ? (
          <button
            type="button"
            onClick={() => router.push("/profile")}
            aria-label="Open profile"
            className="cursor-pointer rounded-full ring-2 ring-cyan-400/40 transition-all hover:ring-cyan-400 focus:outline-none focus:ring-cyan-400"
          >
            <Image
              src={session?.user?.image || USER_IMAGE}
              alt="Profile"
              width={40}
              height={40}
              className="h-10 w-10 rounded-full object-cover"
            />
          </button>
        ) : null}
      </div>
    </nav>
  );
};

export default Navbar;
