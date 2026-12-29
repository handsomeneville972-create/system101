import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { searchHomePosts } from "@/lib/data/home-posts";
import { searchSocialApps, searchSocialPeople } from "@/lib/data/search";
import { SearchView } from "@/components/search/SearchView";

export const instant = false;

export const metadata: Metadata = {
  title: "Search",
};

type SearchTab = "posts" | "people" | "apps";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tab?: string }>;
}) {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/search");
  const params = await searchParams;
  const query = (params.q ?? "").trim().slice(0, 100);
  const tab = (["posts", "people", "apps"].includes(params.tab ?? "")
    ? params.tab
    : "posts") as SearchTab;

  if (!query) {
    return (
      <SearchView
        query=""
        tab={tab}
        posts={[]}
        people={[]}
        apps={[]}
        counts={{ posts: 0, people: 0, apps: 0 }}
      />
    );
  }

  const [posts, people, apps] = await Promise.all([
    searchHomePosts(query, 20),
    searchSocialPeople(query, 20),
    searchSocialApps(query, 12),
  ]);

  return (
    <SearchView
      query={query}
      tab={tab}
      posts={posts}
      people={people}
      apps={apps}
      counts={{ posts: posts.length, people: people.length, apps: apps.length }}
    />
  );
}
