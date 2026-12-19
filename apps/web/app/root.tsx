import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
//@ts-ignore
import type { Route } from "./+types/root";
import { useThemeChoisi } from "~/components/bascule-theme";
import { PiedDePage } from "~/components/pied-de-page";
import { Toaster } from "~/components/ui/sonner";
import { lireTheme } from "~/lib/theme";
import "./app.css";

export function loader({ request }: Route.LoaderArgs) {
  return { theme: lireTheme(request.headers.get("Cookie")) };
}

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
  { rel: "manifest", href: "/site.webmanifest" },
];

const THEME_TOASTER = { clair: "light", sombre: "dark" } as const;

export function Layout({ children }: { children: React.ReactNode }) {
  // Sans choix, pas de classe : app.css suit alors le réglage du système.
  const theme = useThemeChoisi();
  return (
    <html lang="fr" className={theme ?? undefined}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#1f4a3f" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <Toaster theme={theme ? THEME_TOASTER[theme] : "system"} />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <>
      <Outlet />
      <PiedDePage />
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Erreur";
  let details = "Une erreur inattendue s'est produite.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Erreur";
    details =
      error.status === 404
        ? "Cette page n'existe pas."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <>
      <main className="mx-auto min-h-[60vh] max-w-6xl px-5 py-20 sm:px-8">
        <h1 className="font-etroit text-6xl font-extrabold leading-[0.9] sm:text-8xl">{message}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{details}</p>
        {stack && (
          <pre className="mt-8 w-full overflow-x-auto rounded-md bg-muted p-4 text-sm">
            <code>{stack}</code>
          </pre>
        )}
      </main>
      <PiedDePage />
    </>
  );
}
