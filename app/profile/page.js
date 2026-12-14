import UserInfo from "@/components/UserInfo";
import ProjectList from "@/components/ProjectList";

export default function ProfilePage() {
  return (
    <main className="flex-1 px-4 py-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <UserInfo />
        <ProjectList />
      </div>
    </main>
  );
}
