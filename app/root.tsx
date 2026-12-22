import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/favicon.ico", sizes: "any" },
  { rel: "icon", href: "/markdown-mark.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Nunito:wght@500;700;900&display=swap",
  },
];

export function meta() {
  return [{ title: "Alacrity" }];
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Something unexpected occurred";
  let details =
    "Please return home and try again. If this continues, sign out and sign in once more.";

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "That page could not be found." : "The request could not be completed.";
    details =
      typeof error.data === "string" && error.data
        ? error.data
        : "Please check the address, then return home or open Stacks.";
  } else if (error instanceof Error) {
    details = error.message;
  }

  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-3xl font-black">{message}</h1>
      <p className="mt-3">{details}</p>
      <p className="mt-4">
        <a href="/">Return home</a>
      </p>
    </main>
  );
}
