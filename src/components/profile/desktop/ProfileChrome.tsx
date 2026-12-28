"use client";

import type { ReactNode } from "react";
import { useIsMobile } from "@/components/calls/use-is-mobile";
import {
  CreatePostDialog,
  type CreatePostViewer,
} from "@/components/navigation/CreatePostDialog";

/**
 * Chooses the mobile app shell or the desktop three-column profile shell.
 * Both slots are passed from the server layout so the page content is never
 * rendered inside the wrong chrome on desktop.
 */
export function ProfileChrome({
  desktop,
  mobile,
  createPostViewer,
}: {
  desktop: ReactNode;
  mobile: ReactNode;
  createPostViewer: CreatePostViewer;
}) {
  const isMobile = useIsMobile();
  return (
    <>
      {isMobile ? mobile : desktop}
      <CreatePostDialog viewer={createPostViewer} />
    </>
  );
}

export default ProfileChrome;