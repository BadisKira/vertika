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
import { PiedDePage } from "~/components/pied-de-page";
import { Toaster } from "~/components/ui/sonner";
import "./app.css";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <Toaster />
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
