import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { PortalShell } from "@/components/layout/PortalShell";
import {
  LivePollsBoard,
  type LivePollItem,
} from "@/components/student/LivePollsBoard";

export default async function LivePollsPage() {
  const profile = await requireActiveProfile([
    "student",
    "teacher",
    "admin",
    "super_admin",
  ]);
  const supabase = await createServerSupabase();
  const canManage = ["super_admin", "admin", "teacher"].includes(profile.role);

  const [{ data: polls }, { data: courses }, { data: cohorts }] =
    await Promise.all([
      supabase
        .from("portal_polls")
        .select(
          "id, question, description, options, created_at, courses(title), cohorts(name)"
        )
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(40),
      canManage
        ? supabase
            .from("courses")
            .select("id, title")
            .is("deleted_at", null)
            .order("title", { ascending: true })
        : Promise.resolve({ data: [] as Array<{ id: string; title: string }> }),
      canManage
        ? supabase
            .from("cohorts")
            .select("id, name")
            .is("deleted_at", null)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] as Array<{ id: string; name: string }> }),
    ]);

  const pollIds = (polls ?? []).map((p) => p.id);
  const { data: votes } = pollIds.length
    ? await supabase
        .from("portal_poll_votes")
        .select("poll_id, user_id, option_id")
        .in("poll_id", pollIds)
    : {
        data: [] as Array<{
          poll_id: string;
          user_id: string;
          option_id: string;
        }>,
      };

  const items: LivePollItem[] = (polls ?? []).map((poll) => {
    const pollVotes = (votes ?? []).filter((v) => v.poll_id === poll.id);
    const myVote =
      pollVotes.find((v) => v.user_id === profile.id)?.option_id ?? null;
    const rawOpts = Array.isArray(poll.options)
      ? (poll.options as Array<{ id: string; label: string }>)
      : [];
    const course = Array.isArray(poll.courses) ? poll.courses[0] : poll.courses;
    const cohort = Array.isArray(poll.cohorts) ? poll.cohorts[0] : poll.cohorts;

    return {
      id: poll.id,
      question: poll.question,
      description: poll.description,
      course_title: course?.title ?? null,
      cohort_name: cohort?.name ?? null,
      created_at: poll.created_at,
      options: rawOpts.map((opt) => ({
        id: opt.id,
        label: opt.label,
        votes: pollVotes.filter(
          (v) => v.option_id === opt.id && v.user_id !== profile.id
        ).length,
      })),
      my_vote: myVote,
    };
  });

  return (
    <PortalShell
      profile={profile}
      area="student"
      activePath="/app/polls"
      title="Live Polls"
      subtitle="Interactive cohort polls with real-time persisted voting."
    >
      <LivePollsBoard
        initialPolls={items}
        canManage={canManage}
        courses={courses ?? []}
        cohorts={cohorts ?? []}
      />
    </PortalShell>
  );
}
