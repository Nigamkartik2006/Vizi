"use client";

import Image from "next/image";
import Link from "next/link";
import { signIn, useSession } from "next-auth/react";
import { FiLogIn, FiMail, FiPlusCircle, FiUser } from "react-icons/fi";

const DEFAULT_AVATAR = "/Images/profile-logo.jpg";

export default function UserInfo() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return (
      <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6 backdrop-blur-xl">
        <div className="flex animate-pulse items-center gap-4">
          <div className="h-20 w-20 rounded-full bg-white/10" />
          <div className="space-y-2">
            <div className="h-5 w-40 rounded bg-white/10" />
            <div className="h-4 w-56 rounded bg-white/10" />
          </div>
        </div>
      </section>
    );
  }

  if (!session?.user) {
    return (
      <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900/70 p-6 backdrop-blur-xl sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-400">
            <FiUser className="text-2xl" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Your Profile</h1>
            <p className="mt-0.5 text-sm text-slate-400">
              Sign in to view your account details and submitted projects.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => signIn()}
          className="flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-cyan-500 to-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 hover:opacity-90"
        >
          <FiLogIn />
          <span>Sign In</span>
        </button>
      </section>
    );
  }

  return (
    <section className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-white/10 bg-slate-900/70 p-6 shadow-xl shadow-black/30 backdrop-blur-xl sm:flex-row sm:items-center">
      <div className="flex items-center gap-4">
        <Image
          src={session.user.image || DEFAULT_AVATAR}
          alt={session.user.name || "User profile picture"}
          width={80}
          height={80}
          className="h-20 w-20 rounded-full object-cover ring-2 ring-cyan-400/50"
        />
        <div>
          <h1 className="text-xl font-bold text-white">
            {session.user.name || "User"}
          </h1>
          {session.user.email && (
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-300">
              <FiMail className="text-cyan-400" />
              <span>{session.user.email}</span>
            </p>
          )}
        </div>
      </div>

      <Link
        href="/create-project"
        className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-cyan-500 to-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 hover:opacity-90"
      >
        <FiPlusCircle className="text-base" />
        <span>Submit New Project</span>
      </Link>
    </section>
  );
}
