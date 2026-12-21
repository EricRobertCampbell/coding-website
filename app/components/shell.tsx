import { Form, Link } from "react-router";

export function Shell({
  title,
  user,
  children,
}: {
  title: string;
  user?: { name: string; role: string } | null;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#fff7d6,_#ffe8f3_45%,_#e7f7ff)] text-slate-800">
      <header className="border-b border-white/70 bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <Link to={user ? "/home" : "/"} className="text-xl font-black tracking-tight text-fuchsia-700">
            Alacrity
          </Link>
          <nav aria-label="Main" className="flex flex-wrap items-center gap-3 text-sm font-semibold">
            {user ? (
              <>
                <Link to="/home">Home</Link>
                <Link to="/study">Study</Link>
                <Link to="/tomorrow">Tomorrow</Link>
                <Link to="/stacks">Stacks</Link>
                <Link to="/classes">Classes</Link>
                <Link to="/compare">Progress</Link>
                <Link to="/curriculum">Curriculum</Link>
                <Link to="/stages">Stages</Link>
                <Link to="/pay">Pay</Link>
                {user.role === "admin" ? <Link to="/admin">Administration</Link> : null}
                <Form method="post" action="/logout">
                  <button className="rounded-full bg-fuchsia-600 px-3 py-1 text-white" type="submit">
                    Sign out
                  </button>
                </Form>
              </>
            ) : (
              <>
                <Link to="/login">Sign in</Link>
                <Link to="/signup">Join us</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="mb-6 text-3xl font-black text-sky-800">{title}</h1>
        {children}
      </main>
    </div>
  );
}

export function Panel({ children }: { children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-white bg-white/80 p-6 shadow-lg shadow-fuchsia-100">
      {children}
    </section>
  );
}

export const stackCardClass =
  "rounded-2xl border-2 border-fuchsia-200 bg-white p-4 shadow-md shadow-fuchsia-100";

export const stackCardLinkClass =
  `${stackCardClass} block cursor-pointer transition duration-150 hover:border-fuchsia-500 hover:bg-amber-50 hover:shadow-lg hover:shadow-fuchsia-200 focus-visible:border-fuchsia-500 focus-visible:bg-amber-50 focus-visible:ring-4 focus-visible:ring-amber-300`;

export const stackCardInteractiveClass =
  `${stackCardClass} transition duration-150 hover:border-fuchsia-400 hover:bg-amber-50/70 focus-within:border-fuchsia-500 focus-within:bg-amber-50 focus-within:ring-4 focus-within:ring-amber-300`;

export const knowledgeCardClass =
  "rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-sm leading-snug";

export const studyCardClass =
  "mx-auto w-full max-w-xl rounded-3xl border-2 border-sky-300 bg-white p-8 text-left shadow-xl shadow-sky-100";

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`field mb-4 grid grid-rows-[auto_auto_minmax(0,1fr)] rounded-2xl p-2 text-sm font-semibold text-slate-700 transition duration-150 hover:bg-amber-50 focus-within:bg-amber-50 focus-within:ring-4 focus-within:ring-amber-300 ${className}`}>
      <span className="mb-1 block">{label}</span>
      {hint ? <span className="mb-1 block font-medium text-slate-600">{hint}</span> : <span className="mb-1 block" />}
      {children}
    </label>
  );
}

export const pairedFieldClass = "sm:row-span-3 sm:mb-4 sm:grid-rows-subgrid";

export const choiceRowClass =
  "flex flex-wrap items-center gap-x-4 gap-y-2";

export const choiceClass =
  "inline-flex items-center gap-2 font-semibold text-slate-700";

export const inputClass =
  "w-full rounded-2xl border border-sky-200 bg-white px-3 py-2 text-base outline-none transition duration-150 hover:border-sky-400 hover:bg-amber-50 focus:border-fuchsia-500 focus:bg-amber-50 focus-visible:ring-4 focus-visible:ring-amber-300";

export const checkboxClass =
  "size-4 accent-fuchsia-600 transition duration-150 hover:outline hover:outline-2 hover:outline-offset-2 hover:outline-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fuchsia-600";

export const buttonClass =
  "rounded-full bg-amber-400 px-4 py-2 font-bold text-slate-900 shadow hover:bg-amber-300 focus-visible:ring-4 focus-visible:ring-fuchsia-300";
