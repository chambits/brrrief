import { avatarSvg } from '@/avatar';
import { loadDemo } from '@/recap/load';

// One static SVG per person in the invented demo team, shared by the step rail and the turn panel.
// A real team's brief is a single file with its avatars inline, so the website serves none of them.
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  const ids = new Set(loadDemo().days.flatMap((day) => day.people.map((person) => person.personId)));
  return Array.from(ids, (id) => ({ id }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return new Response(avatarSvg(id, { teamLook: false }), { headers: { 'Content-Type': 'image/svg+xml' } });
}
