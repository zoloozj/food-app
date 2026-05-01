import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-orange-50 px-4 py-12">
      <section className="w-full max-w-xl rounded-lg bg-white p-8 shadow-sm ring-1 ring-orange-100">
        <p className="text-sm font-medium text-orange-700">Food App</p>
        <h1 className="mt-3 text-3xl font-semibold text-zinc-950">Монгол хоолны ухаалаг зөвлөмж</h1>
        <p className="mt-4 text-zinc-600">
          Жор, хэрэглэгч болон AI зөвлөмжийн удирдлагын хэсэг рүү нэвтрэнэ үү.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            className="rounded-md bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700"
            href="/login"
          >
            Нэвтрэх
          </Link>
          <Link
            className="rounded-md border border-zinc-300 px-4 py-2.5 text-sm font-semibold text-zinc-800 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700"
            href="/admin"
          >
            Админ хэсэг
          </Link>
        </div>
      </section>
    </main>
  );
}
