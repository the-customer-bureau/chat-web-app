import { Header } from "@/components/layout/header";
import { ThreadList } from "@/components/history/thread-list";

export default function HistoryPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1 p-6">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-bold">Chat History</h1>
            <p className="text-muted-foreground">
              View and manage your past conversations
            </p>
          </div>

          <ThreadList />
        </div>
      </main>
    </div>
  );
}
