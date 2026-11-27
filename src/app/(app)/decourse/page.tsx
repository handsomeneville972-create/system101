import type { Metadata } from "next";
import Link from "next/link";
import { CourseCard } from "@/components/courses/CourseCard";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { listCourses } from "@/lib/data/courses";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: "De-Course catalogue",
  description: `Watch free courses taught by ${SITE.name} members, played from YouTube or Vimeo with optional notes. Teach free, learn free, no subscription.`,
  path: "/decourse",
});

export default async function DeCourse() {
  const courses = await listCourses();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Breadcrumbs
        path="/decourse"
        items={[
          { name: "Home", href: "/" },
          { name: "De-Course", href: "/decourse" },
        ]}
      />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">De-Course</h1>
          <p className="text-sm text-zinc-400">Courses from members. Watch free, teach free.</p>
        </div>
        <Link href="/decourse/upload" className="btn-pill bg-white px-5 py-2.5 text-sm text-black">
          Upload
        </Link>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {courses.length === 0 && (
          <div className="card p-6 text-sm text-zinc-400">
            No courses yet. Upload the first.
          </div>
        )}
        {courses.map((c) => (
          <CourseCard key={c.id} course={c} />
        ))}
      </div>
    </div>
  );
}
