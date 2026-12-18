import type { Route } from "./+types/home";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Vertika — vos vidéos longues en clips verticaux" },
    {
      name: "description",
      content: "Vertika découpe vos vidéos en clips verticaux sous-titrés pour TikTok, Reels et Shorts.",
    },
  ];
}

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 px-6">
      <h1 className="text-4xl font-semibold tracking-tight">Vertika</h1>
      <p className="text-lg text-gray-600 dark:text-gray-300">
        Envoyez une vidéo longue, récupérez des clips verticaux sous-titrés, prêts pour TikTok,
        Reels et Shorts.
      </p>
      <p className="text-sm text-gray-500">Projet initialisé. L'application arrive.</p>
    </main>
  );
}
