import { team } from '../../data';

export default function Team() {
  return (
    <section className="wrap pb-16 pt-36 md:pt-48">
      <h1 className="max-w-[14ch] text-display">You talk to the people who build it</h1>
      <p className="mt-7 max-w-[50ch] text-lead text-soft">Four engineers, no account managers in between. Each of us works across design, frontend and backend, so nothing gets lost on the way.</p>
      <ul className="mt-16 grid gap-px bg-rule outline outline-rule sm:grid-cols-2 md:mt-24 lg:grid-cols-4">
        {team.map((m) => (
          <li key={m.id} className="group flex flex-col bg-white">
            {/* Portraits print in blue and develop to full colour under the pointer. */}
            <div className="relative aspect-[4/5] overflow-hidden bg-ink">
              <img src={m.image} alt={m.name} loading="lazy" className="size-full object-cover opacity-90 mix-blend-screen contrast-110 grayscale" />
              <img src={m.image} alt="" aria-hidden loading="lazy" className="absolute inset-0 size-full object-cover transition-[clip-path] duration-700 ease-(--ease-in-out) [clip-path:inset(0_100%_0_0)] group-focus-within:[clip-path:inset(0)] group-hover:[clip-path:inset(0)]" />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <h2 className="text-head">{m.name}</h2>
              <p className="mt-1 text-soft">{m.role}</p>
              <p className="mt-6 flex gap-6 text-ink">
                <a href={m.github} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on GitHub`} className="link py-2">GitHub</a>
                <a href={m.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on LinkedIn`} className="link py-2">LinkedIn</a>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
